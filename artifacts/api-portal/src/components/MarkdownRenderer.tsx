import { type ReactNode } from "react";
import { Check, Copy } from "lucide-react";
import { useCopy } from "../hooks/useCopy";

/* ------------------------------------------------------------------ */
/*  Block-level AST                                                    */
/* ------------------------------------------------------------------ */

type BlockNode =
  | { type: "paragraph"; text: string }
  | { type: "heading"; level: 1 | 2 | 3; text: string }
  | { type: "code"; language: string; code: string }
  | { type: "ul"; items: BlockNode[][] }
  | { type: "ol"; items: BlockNode[][] };

/* ------------------------------------------------------------------ */
/*  Block-level parser                                                 */
/* ------------------------------------------------------------------ */

const FENCE_OPEN = /^```(\w*)\s*$/;
const FENCE_CLOSE = /^```\s*$/;
const HEADING_RE = /^(#{1,3})\s+(.+)$/;
const UL_RE = /^[-+*]\s+(.*)$/;
const OL_RE = /^\d+\.\s+(.*)$/;

function parseBlocks(raw: string): BlockNode[] {
  const lines = raw.split("\n");
  const blocks: BlockNode[] = [];
  let i = 0;

  while (i < lines.length) {
    const line = lines[i];

    // --- fenced code block ---
    const fenceMatch = line.match(FENCE_OPEN);
    if (fenceMatch) {
      const lang = fenceMatch[1] || "";
      const codeLines: string[] = [];
      i += 1;
      while (i < lines.length && !FENCE_CLOSE.test(lines[i])) {
        codeLines.push(lines[i]);
        i += 1;
      }
      if (i < lines.length) i += 1; // skip closing ```
      blocks.push({ type: "code", language: lang, code: codeLines.join("\n") });
      continue;
    }

    // --- heading ---
    const headingMatch = line.match(HEADING_RE);
    if (headingMatch) {
      blocks.push({
        type: "heading",
        level: headingMatch[1].length as 1 | 2 | 3,
        text: headingMatch[2],
      });
      i += 1;
      continue;
    }

    // --- unordered list ---
    if (UL_RE.test(line)) {
      const items: BlockNode[][] = [];
      while (i < lines.length) {
        const m = lines[i].match(UL_RE);
        if (!m) break;
        items.push(parseBlocks(m[1]));
        i += 1;
      }
      blocks.push({ type: "ul", items });
      continue;
    }

    // --- ordered list ---
    if (OL_RE.test(line)) {
      const items: BlockNode[][] = [];
      while (i < lines.length) {
        const m = lines[i].match(OL_RE);
        if (!m) break;
        items.push(parseBlocks(m[1]));
        i += 1;
      }
      blocks.push({ type: "ol", items });
      continue;
    }

    // --- blank line ---
    if (line.trim() === "") {
      i += 1;
      continue;
    }

    // --- paragraph: collect consecutive non-special lines ---
    const paraLines: string[] = [];
    while (
      i < lines.length &&
      lines[i].trim() !== "" &&
      !FENCE_OPEN.test(lines[i]) &&
      !HEADING_RE.test(lines[i]) &&
      !UL_RE.test(lines[i]) &&
      !OL_RE.test(lines[i])
    ) {
      paraLines.push(lines[i]);
      i += 1;
    }
    if (paraLines.length > 0) {
      blocks.push({ type: "paragraph", text: paraLines.join("\n") });
    }
  }

  return blocks;
}

/* ------------------------------------------------------------------ */
/*  Inline parser (recursive, handles escapes & nesting)               */
/* ------------------------------------------------------------------ */

function findClosingDelimiter(text: string, start: number, delim: string): number {
  for (let i = start; i < text.length; i++) {
    if (text[i] === "\\" && i + 1 < text.length) { i += 1; continue; }
    if (text.startsWith(delim, i)) return i;
  }
  return -1;
}

function findClosingBracket(text: string, start: number): number {
  let depth = 0;
  for (let i = start; i < text.length; i++) {
    if (text[i] === "\\" && i + 1 < text.length) { i += 1; continue; }
    if (text[i] === "[") depth++;
    if (text[i] === "]") {
      depth--;
      if (depth === 0) return i;
    }
  }
  return -1;
}

/** Only allow safe URL protocols to prevent XSS via javascript: etc. */
function sanitizeHref(href: string): string | null {
  const trimmed = href.trim();
  if (
    /^https?:\/\//i.test(trimmed) ||
    /^mailto:/i.test(trimmed) ||
    /^tel:/i.test(trimmed) ||
    trimmed.startsWith("/") ||
    trimmed.startsWith("#") ||
    trimmed.startsWith("?")
  ) {
    return trimmed;
  }
  return null;
}

function renderInline(text: string, keyPrefix: string): ReactNode[] {
  const nodes: ReactNode[] = [];
  let buf = "";
  let i = 0;

  const flush = () => {
    if (buf) { nodes.push(buf); buf = ""; }
  };

  while (i < text.length) {
    const ch = text[i];

    // backslash escape
    if (ch === "\\" && i + 1 < text.length) {
      buf += text[i + 1];
      i += 2;
      continue;
    }

    // inline code
    if (ch === "`") {
      const end = findClosingDelimiter(text, i + 1, "`");
      if (end !== -1) {
        flush();
        nodes.push(
          <code className="md-code-inline" key={`${keyPrefix}-ic-${i}`}>
            {text.slice(i + 1, end)}
          </code>,
        );
        i = end + 1;
        continue;
      }
    }

    // link [text](url)
    if (ch === "[") {
      const labelEnd = findClosingBracket(text, i);
      if (labelEnd !== -1 && text[labelEnd + 1] === "(") {
        const hrefEnd = text.indexOf(")", labelEnd + 2);
        if (hrefEnd !== -1) {
          flush();
          const label = text.slice(i + 1, labelEnd);
          const rawHref = text.slice(labelEnd + 2, hrefEnd);
          const safeHref = sanitizeHref(rawHref);
          if (safeHref) {
            nodes.push(
              <a
                href={safeHref}
                key={`${keyPrefix}-a-${i}`}
                target="_blank"
                rel="noopener noreferrer"
              >
                {renderInline(label, `${keyPrefix}-al-${i}`)}
              </a>,
            );
          } else {
            // Unsafe protocol -- render as plain text
            nodes.push(
              <span key={`${keyPrefix}-a-${i}`}>
                {renderInline(label, `${keyPrefix}-al-${i}`)}
              </span>,
            );
          }
          i = hrefEnd + 1;
          continue;
        }
      }
    }

    // bold **text** or __text__
    if (
      (ch === "*" && text[i + 1] === "*") ||
      (ch === "_" && text[i + 1] === "_")
    ) {
      const delim = text.slice(i, i + 2);
      const end = findClosingDelimiter(text, i + 2, delim);
      if (end !== -1) {
        flush();
        nodes.push(
          <strong key={`${keyPrefix}-b-${i}`}>
            {renderInline(text.slice(i + 2, end), `${keyPrefix}-bi-${i}`)}
          </strong>,
        );
        i = end + 2;
        continue;
      }
    }

    // italic *text* or _text_ (single delimiter)
    if ((ch === "*" || ch === "_") && text[i + 1] !== ch) {
      const end = findClosingDelimiter(text, i + 1, ch);
      if (end !== -1) {
        flush();
        nodes.push(
          <em key={`${keyPrefix}-em-${i}`}>
            {renderInline(text.slice(i + 1, end), `${keyPrefix}-ei-${i}`)}
          </em>,
        );
        i = end + 1;
        continue;
      }
    }

    // line break (literal \n inside paragraph)
    if (ch === "\n") {
      flush();
      nodes.push(<br key={`${keyPrefix}-br-${i}`} />);
      i += 1;
      continue;
    }

    buf += ch;
    i += 1;
  }

  flush();
  return nodes;
}

/* ------------------------------------------------------------------ */
/*  Code block with copy button                                        */
/* ------------------------------------------------------------------ */

function CodeBlock({ code, language }: { code: string; language: string }) {
  const { copied, copy } = useCopy();

  return (
    <div className="md-code-block">
      <div className="md-code-block-header">
        {language && <span className="md-code-block-lang">{language}</span>}
        <button
          className="md-copy-btn"
          onClick={() => copy(code, code)}
          type="button"
        >
          {copied === code ? (
            <><Check size={12} /> Copied</>
          ) : (
            <><Copy size={12} /> Copy</>
          )}
        </button>
      </div>
      <pre>
        <code>{code}</code>
      </pre>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/*  Block renderer                                                     */
/* ------------------------------------------------------------------ */

function renderBlocks(blocks: BlockNode[], keyPrefix: string): ReactNode[] {
  return blocks.map((block, idx) => {
    const key = `${keyPrefix}-${idx}`;

    switch (block.type) {
      case "code":
        return <CodeBlock key={key} code={block.code} language={block.language} />;

      case "heading": {
        const children = renderInline(block.text, key);
        if (block.level === 1) return <h1 key={key}>{children}</h1>;
        if (block.level === 2) return <h2 key={key}>{children}</h2>;
        return <h3 key={key}>{children}</h3>;
      }

      case "ul":
        return (
          <ul key={key}>
            {block.items.map((item, li) => (
              <li key={`${key}-li-${li}`}>
                {renderBlocks(item, `${key}-li-${li}`)}
              </li>
            ))}
          </ul>
        );

      case "ol":
        return (
          <ol key={key}>
            {block.items.map((item, li) => (
              <li key={`${key}-li-${li}`}>
                {renderBlocks(item, `${key}-li-${li}`)}
              </li>
            ))}
          </ol>
        );

      case "paragraph":
        return <p key={key}>{renderInline(block.text, key)}</p>;
    }
  });
}

/* ------------------------------------------------------------------ */
/*  Public component                                                   */
/* ------------------------------------------------------------------ */

export function MarkdownRenderer({ content }: { content: string }) {
  if (!content) return null;
  const blocks = parseBlocks(content);
  return <div className="md-root">{renderBlocks(blocks, "md")}</div>;
}
