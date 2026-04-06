import { Router, type Request, type Response } from "express";

const router = Router();

interface SearchResult {
  title: string;
  url: string;
  snippet: string;
}

/**
 * POST /api/tools/search
 * Simple web search using DuckDuckGo HTML lite.
 * No API key required — uses public HTML endpoint.
 */
router.post("/tools/search", async (req: Request, res: Response) => {
  const { query } = req.body as { query?: string };

  if (!query || typeof query !== "string" || !query.trim()) {
    res.status(400).json({ error: "Missing or empty 'query' parameter" });
    return;
  }

  try {
    const encoded = encodeURIComponent(query.trim());
    const url = `https://html.duckduckgo.com/html/?q=${encoded}`;

    const response = await fetch(url, {
      headers: {
        "User-Agent":
          "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36",
        Accept: "text/html",
        "Accept-Language": "en-US,en;q=0.9",
      },
      signal: AbortSignal.timeout(10000),
    });

    if (!response.ok) {
      throw new Error(`DuckDuckGo returned ${response.status}`);
    }

    const html = await response.text();
    const results = parseDuckDuckGoHTML(html);

    res.json({ query: query.trim(), results });
  } catch (err) {
    const error = err as Error;
    res.status(500).json({
      error: `Search failed: ${error.message}`,
      query: query.trim(),
      results: [],
    });
  }
});

/**
 * Parse DuckDuckGo HTML lite response to extract search results.
 * This is a simple regex-based parser — no external dependencies needed.
 */
function parseDuckDuckGoHTML(html: string): SearchResult[] {
  const results: SearchResult[] = [];

  // DuckDuckGo HTML lite uses <a class="result__a" href="...">title</a>
  // and <a class="result__snippet" ...>snippet</a>
  const resultBlocks = html.split(/class="result\s/);

  for (const block of resultBlocks.slice(1)) {
    // Extract URL from result__a href
    const urlMatch = block.match(/class="result__a"[^>]*href="([^"]+)"/);
    // Extract title text from result__a
    const titleMatch = block.match(
      /class="result__a"[^>]*>([^<]*(?:<[^>]*>[^<]*)*)<\/a>/,
    );
    // Extract snippet
    const snippetMatch = block.match(
      /class="result__snippet"[^>]*>([^<]*(?:<[^>]*>[^<]*)*)<\/a>/,
    );

    if (urlMatch && titleMatch) {
      let href = urlMatch[1];
      // DuckDuckGo wraps URLs in a redirect — extract the actual URL
      const uddgMatch = href.match(/uddg=([^&]+)/);
      if (uddgMatch) {
        href = decodeURIComponent(uddgMatch[1]);
      }

      const title = stripHtml(titleMatch[1]).trim();
      const snippet = snippetMatch
        ? stripHtml(snippetMatch[1]).trim()
        : "";

      if (title && href.startsWith("http")) {
        results.push({ title, url: href, snippet });
      }
    }

    if (results.length >= 8) break;
  }

  return results;
}

function stripHtml(str: string): string {
  return str
    .replace(/<[^>]*>/g, "")
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#x27;/g, "'")
    .replace(/&nbsp;/g, " ")
    .replace(/\s+/g, " ");
}

export default router;
