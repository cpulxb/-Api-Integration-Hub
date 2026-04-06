import { useState, useEffect, useRef } from "react";
import { MessageSquarePlus, Key, Eye, EyeOff, Sparkles } from "lucide-react";
import { useApp } from "../contexts/AppContext";
import { useChat } from "../hooks/useChat";
import { ChatMessage } from "../components/ChatMessage";
import { ChatInput } from "../components/ChatInput";
import { ModelSelect } from "../components/ModelSelect";
import {
  OPENAI_MODELS,
  ANTHROPIC_MODELS,
  GEMINI_MODELS,
  OPENROUTER_MODELS,
} from "../constants/models";

/* ------------------------------------------------------------------ */
/*  i18n helpers -- safely read playground fields with fallbacks       */
/* ------------------------------------------------------------------ */

function pgStr(playground: Record<string, unknown>, key: string, fallback: string): string {
  const val = playground[key];
  return typeof val === "string" && val.trim() ? val : fallback;
}

function pgArr(playground: Record<string, unknown>, key: string, fallback: string[]): string[] {
  const val = playground[key];
  if (Array.isArray(val) && val.length > 0 && val.every((v) => typeof v === "string")) {
    return val as string[];
  }
  return fallback;
}

/* ------------------------------------------------------------------ */
/*  Constants                                                          */
/* ------------------------------------------------------------------ */

const MODEL_GROUPS = [
  { label: "OpenAI", models: OPENAI_MODELS },
  { label: "Anthropic", models: ANTHROPIC_MODELS },
  { label: "Gemini", models: GEMINI_MODELS },
  { label: "OpenRouter", models: OPENROUTER_MODELS },
] as const;

const DEFAULT_EXAMPLES = [
  "Explain the difference between SSE and WebSocket.",
  "Write a short Python retry utility with exponential backoff.",
  "Summarize the tradeoffs of REST vs GraphQL.",
];

/* ------------------------------------------------------------------ */
/*  Component                                                          */
/* ------------------------------------------------------------------ */

export default function PlaygroundPage() {
  const { t, apiKey, setApiKey } = useApp();
  const { messages, isStreaming, sendMessage, stopGeneration, clearMessages } = useChat();
  const [model, setModel] = useState<string>("claude-sonnet-4-6");
  const [showKey, setShowKey] = useState(false);
  const [showKeyInput, setShowKeyInput] = useState(false);
  const [thinkingEnabled, setThinkingEnabled] = useState(false);
  const [toolsEnabled, setToolsEnabled] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  // i18n with safe fallbacks
  const playground = t.playground as typeof t.playground & Record<string, unknown>;
  const welcomeTitle = pgStr(playground, "welcome", "Start a conversation");
  const welcomeSub = pgStr(playground, "welcomeSub", "Select a model, enter your API Key, and start chatting.");
  const examplePrompts = pgArr(playground, "examplePrompts", DEFAULT_EXAMPLES);
  const newChatLabel = pgStr(playground, "newChat", "New Chat");

  // Auto-scroll to bottom on new messages
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  const handleSend = (content: string, images?: string[]) => {
    if (!apiKey) {
      setShowKeyInput(true);
      return;
    }
    sendMessage(content, apiKey, model, {
      images,
      thinking: thinkingEnabled,
      tools: toolsEnabled,
    });
  };

  const handleExampleClick = (prompt: string) => {
    if (!apiKey) {
      setShowKeyInput(true);
      return;
    }
    sendMessage(prompt, apiKey, model, {
      thinking: thinkingEnabled,
      tools: toolsEnabled,
    });
  };

  return (
    <div className="playground-container">
      {/* Toolbar */}
      <div className="playground-toolbar">
        <div className="playground-toolbar-left">
          <ModelSelect
            value={model}
            onChange={setModel}
            groups={MODEL_GROUPS}
            triggerClassName="model-select-trigger--compact"
            ariaLabel={t.playground.modelLabel}
          />
        </div>
        <div className="playground-toolbar-right">
          {showKeyInput ? (
            <div className="playground-key-input">
              <Key size={14} />
              <input
                type={showKey ? "text" : "password"}
                value={apiKey}
                onChange={(e) => setApiKey(e.target.value)}
                placeholder={t.playground.apiKeyPlaceholder}
                className="playground-key-field"
                spellCheck={false}
              />
              <button
                onClick={() => setShowKey(!showKey)}
                className="playground-key-toggle"
                type="button"
                aria-label={showKey ? t.playground.hideKey : t.playground.showKey}
              >
                {showKey ? <EyeOff size={14} /> : <Eye size={14} />}
              </button>
            </div>
          ) : (
            <button
              className="playground-btn"
              onClick={() => setShowKeyInput(true)}
              type="button"
            >
              <Key size={14} />
              <span>API Key</span>
            </button>
          )}
          <button
            className="playground-btn"
            onClick={clearMessages}
            title={newChatLabel}
            type="button"
          >
            <MessageSquarePlus size={16} />
          </button>
        </div>
      </div>

      {/* Messages area */}
      <div className="playground-messages">
        {messages.length === 0 ? (
          <div className="playground-welcome">
            <div className="playground-welcome-icon">
              <Sparkles size={32} />
            </div>
            <h2>{welcomeTitle}</h2>
            <p>{welcomeSub}</p>
            <div className="playground-examples">
              {examplePrompts.map((prompt, i) => (
                <button
                  key={i}
                  className="playground-example-btn"
                  onClick={() => handleExampleClick(prompt)}
                  type="button"
                >
                  {prompt}
                </button>
              ))}
            </div>
          </div>
        ) : (
          messages.map((msg) => <ChatMessage key={msg.id} message={msg} />)
        )}
        <div ref={messagesEndRef} />
      </div>

      {/* Input bar */}
      <ChatInput
        onSend={handleSend}
        onStop={stopGeneration}
        isStreaming={isStreaming}
        disabled={!apiKey}
        thinkingEnabled={thinkingEnabled}
        toolsEnabled={toolsEnabled}
        onToggleThinking={() => setThinkingEnabled(!thinkingEnabled)}
        onToggleTools={() => setToolsEnabled(!toolsEnabled)}
      />
    </div>
  );
}
