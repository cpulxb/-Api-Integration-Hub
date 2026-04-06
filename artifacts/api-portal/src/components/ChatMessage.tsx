import { useState } from "react";
import { MarkdownRenderer } from "./MarkdownRenderer";
import { User, Bot, Brain, ChevronDown, Search, Wrench, Loader2, CheckCircle2 } from "lucide-react";
import type { ChatMessage as ChatMessageType } from "../hooks/useChat";
import { useApp } from "../contexts/AppContext";

interface ChatMessageProps {
  message: ChatMessageType;
}

function ThinkingBlock({ reasoning, isStreaming }: { reasoning: string; isStreaming?: boolean }) {
  const [open, setOpen] = useState(false);

  if (!reasoning) return null;

  return (
    <div className={`chat-thinking${open ? " chat-thinking--open" : ""}`}>
      <button
        className="chat-thinking-toggle"
        onClick={() => setOpen(!open)}
        type="button"
      >
        <Brain size={14} />
        <span>{isStreaming ? "Thinking..." : "Thought process"}</span>
        <ChevronDown size={14} className={`chat-thinking-chevron${open ? " chat-thinking-chevron--open" : ""}`} />
      </button>
      {open && (
        <div className="chat-thinking-content">
          {reasoning}
          {isStreaming && <span className="chat-cursor" />}
        </div>
      )}
    </div>
  );
}

function ToolCallBlock({ name, args, isStreaming }: { name: string; args: string; isStreaming?: boolean }) {
  const [open, setOpen] = useState(false);
  let parsedArgs = "";
  try {
    const parsed = JSON.parse(args);
    parsedArgs = parsed.query ?? JSON.stringify(parsed, null, 2);
  } catch {
    parsedArgs = args;
  }

  return (
    <div className="chat-tool-call">
      <div className="chat-tool-call-header">
        {isStreaming ? <Loader2 size={14} className="chat-tool-spinner" /> : <Wrench size={14} />}
        <span className="chat-tool-call-name">{name}</span>
        {parsedArgs && (
          <span className="chat-tool-call-query">{parsedArgs}</span>
        )}
      </div>
    </div>
  );
}

function ToolResultBlock({ message }: { message: ChatMessageType }) {
  const [open, setOpen] = useState(false);

  let results: Array<{ title: string; url: string; snippet: string }> = [];
  try {
    if (message.toolResult?.result) {
      const parsed = JSON.parse(message.toolResult.result);
      if (Array.isArray(parsed)) results = parsed;
    }
  } catch { /* ignore */ }

  return (
    <div className="chat-tool-result">
      <div className="chat-tool-result-header" onClick={() => setOpen(!open)}>
        {message.isStreaming ? (
          <Loader2 size={14} className="chat-tool-spinner" />
        ) : (
          <CheckCircle2 size={14} className="chat-tool-result-ok" />
        )}
        <Search size={14} />
        <span>{message.content}</span>
        {results.length > 0 && (
          <ChevronDown size={14} className={`chat-thinking-chevron${open ? " chat-thinking-chevron--open" : ""}`} />
        )}
      </div>
      {open && results.length > 0 && (
        <div className="chat-tool-result-body">
          {results.map((r, i) => (
            <div key={i} className="chat-search-result">
              <a href={r.url} target="_blank" rel="noopener noreferrer" className="chat-search-result-title">
                {r.title}
              </a>
              <p className="chat-search-result-snippet">{r.snippet}</p>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

function ImageLightbox({ src, onClose }: { src: string; onClose: () => void }) {
  return (
    <div className="chat-lightbox" onClick={onClose}>
      <img src={src} alt="Full size" onClick={(e) => e.stopPropagation()} />
    </div>
  );
}

export function ChatMessage({ message }: ChatMessageProps) {
  const { t } = useApp();
  const [lightboxSrc, setLightboxSrc] = useState<string | null>(null);
  const isUser = message.role === "user";
  const isTool = message.role === "tool";

  if (isTool) {
    return <ToolResultBlock message={message} />;
  }

  return (
    <div className={`chat-msg ${isUser ? "chat-msg--user" : "chat-msg--assistant"}`}>
      <div className="chat-msg-avatar">
        {isUser ? <User size={18} /> : <Bot size={18} />}
      </div>
      <div className="chat-msg-body">
        {/* User images */}
        {isUser && message.images && message.images.length > 0 && (
          <div className="chat-msg-images">
            {message.images.map((img, i) => (
              <img
                key={i}
                src={img}
                alt={`Uploaded ${i + 1}`}
                className="chat-msg-image"
                onClick={() => setLightboxSrc(img)}
              />
            ))}
          </div>
        )}

        {/* Thinking/reasoning block */}
        {!isUser && message.reasoning && (
          <ThinkingBlock reasoning={message.reasoning} isStreaming={message.isStreaming} />
        )}

        {/* Tool calls */}
        {!isUser && message.toolCalls && message.toolCalls.length > 0 && (
          <div className="chat-tool-calls">
            {message.toolCalls.map((tc) => (
              <ToolCallBlock
                key={tc.id}
                name={tc.name}
                args={tc.arguments}
                isStreaming={message.isStreaming}
              />
            ))}
          </div>
        )}

        <div className="chat-msg-content">
          {isUser ? (
            <p>{message.content}</p>
          ) : (
            <>
              <MarkdownRenderer content={message.content} />
              {message.isStreaming && !message.content && !message.reasoning && <span className="chat-cursor" />}
              {message.isStreaming && message.content && <span className="chat-cursor" />}
            </>
          )}
        </div>
        {!isUser && !message.isStreaming && message.content && (
          <div className="chat-msg-meta">
            {message.usage && (
              <span>
                {message.usage.inputTokens + message.usage.outputTokens} {t.playground.tokens}
              </span>
            )}
            {message.durationMs && (
              <span>{(message.durationMs / 1000).toFixed(1)}s</span>
            )}
          </div>
        )}
      </div>

      {lightboxSrc && <ImageLightbox src={lightboxSrc} onClose={() => setLightboxSrc(null)} />}
    </div>
  );
}
