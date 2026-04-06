import { useState, useRef, useEffect, useCallback } from "react";
import { Send, Square, ImagePlus, X, Brain, Search } from "lucide-react";
import { useApp } from "../contexts/AppContext";

interface ChatInputProps {
  onSend: (content: string, images?: string[]) => void;
  onStop: () => void;
  isStreaming: boolean;
  disabled: boolean;
  thinkingEnabled: boolean;
  toolsEnabled: boolean;
  onToggleThinking: () => void;
  onToggleTools: () => void;
}

const MAX_IMAGES = 5;
const MAX_IMAGE_SIZE = 4 * 1024 * 1024; // 4MB

function fileToBase64(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    if (file.size > MAX_IMAGE_SIZE) {
      reject(new Error("Image too large (max 4MB)"));
      return;
    }
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result as string);
    reader.onerror = () => reject(new Error("Failed to read file"));
    reader.readAsDataURL(file);
  });
}

export function ChatInput({
  onSend, onStop, isStreaming, disabled,
  thinkingEnabled, toolsEnabled, onToggleThinking, onToggleTools,
}: ChatInputProps) {
  const { t } = useApp();
  const [input, setInput] = useState("");
  const [images, setImages] = useState<string[]>([]);
  const [dragOver, setDragOver] = useState(false);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Auto-resize textarea to fit content, capped at 200px
  useEffect(() => {
    const el = textareaRef.current;
    if (el) {
      el.style.height = "auto";
      el.style.height = Math.min(el.scrollHeight, 200) + "px";
    }
  }, [input]);

  const addImages = useCallback(async (files: File[]) => {
    const imageFiles = files.filter((f) => f.type.startsWith("image/"));
    if (imageFiles.length === 0) return;

    const remaining = MAX_IMAGES - images.length;
    const toProcess = imageFiles.slice(0, remaining);

    const results: string[] = [];
    for (const file of toProcess) {
      try {
        const base64 = await fileToBase64(file);
        results.push(base64);
      } catch {
        // skip files that fail
      }
    }
    if (results.length > 0) {
      setImages((prev) => [...prev, ...results].slice(0, MAX_IMAGES));
    }
  }, [images.length]);

  const removeImage = useCallback((index: number) => {
    setImages((prev) => prev.filter((_, i) => i !== index));
  }, []);

  const handleSend = () => {
    const trimmed = input.trim();
    if ((!trimmed && images.length === 0) || disabled) return;
    onSend(trimmed, images.length > 0 ? images : undefined);
    setInput("");
    setImages([]);
    if (textareaRef.current) {
      textareaRef.current.style.height = "auto";
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      if (isStreaming) return;
      handleSend();
    }
  };

  const handlePaste = useCallback((e: React.ClipboardEvent) => {
    const items = e.clipboardData?.items;
    if (!items) return;
    const files: File[] = [];
    for (let i = 0; i < items.length; i++) {
      if (items[i].type.startsWith("image/")) {
        const file = items[i].getAsFile();
        if (file) files.push(file);
      }
    }
    if (files.length > 0) {
      e.preventDefault();
      addImages(files);
    }
  }, [addImages]);

  const handleDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setDragOver(false);
    const files = Array.from(e.dataTransfer.files);
    addImages(files);
  }, [addImages]);

  const handleDragOver = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setDragOver(true);
  }, []);

  const handleDragLeave = useCallback(() => {
    setDragOver(false);
  }, []);

  // Read i18n values with safe fallbacks for fields that may not exist yet
  const pg = t.playground as Record<string, unknown>;
  const placeholder = typeof pg.messagePlaceholder === "string"
    ? pg.messagePlaceholder
    : "Type your message...";
  const stopLabel = typeof pg.stopGeneration === "string"
    ? pg.stopGeneration
    : "Stop";
  const sendLabel = typeof pg.send === "string"
    ? pg.send
    : "Send";

  return (
    <div
      className={`chat-input-bar${dragOver ? " chat-input-bar--dragover" : ""}`}
      onDrop={handleDrop}
      onDragOver={handleDragOver}
      onDragLeave={handleDragLeave}
    >
      <div className="chat-input-box">
        {/* Image previews */}
        {images.length > 0 && (
          <div className="chat-image-previews">
            {images.map((img, i) => (
              <div key={i} className="chat-image-preview">
                <img src={img} alt={`Upload ${i + 1}`} />
                <button
                  className="chat-image-remove"
                  onClick={() => removeImage(i)}
                  type="button"
                  aria-label="Remove image"
                >
                  <X size={12} />
                </button>
              </div>
            ))}
          </div>
        )}

        {/* Textarea */}
        <textarea
          ref={textareaRef}
          className="chat-textarea"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={handleKeyDown}
          onPaste={handlePaste}
          placeholder={placeholder}
          rows={1}
          disabled={isStreaming}
        />

        {/* Bottom toolbar: tools left, send right */}
        <div className="chat-input-actions">
          <div className="chat-input-tools">
            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              multiple
              style={{ display: "none" }}
              onChange={(e) => {
                if (e.target.files) {
                  addImages(Array.from(e.target.files));
                  e.target.value = "";
                }
              }}
            />
            <button
              className="chat-tool-btn"
              onClick={() => fileInputRef.current?.click()}
              disabled={isStreaming || images.length >= MAX_IMAGES}
              type="button"
              title="Attach image"
            >
              <ImagePlus size={16} />
            </button>
            <button
              className={`chat-tool-btn${thinkingEnabled ? " chat-tool-btn--active" : ""}`}
              onClick={onToggleThinking}
              type="button"
              title="Thinking mode"
            >
              <Brain size={16} />
            </button>
            <button
              className={`chat-tool-btn${toolsEnabled ? " chat-tool-btn--active" : ""}`}
              onClick={onToggleTools}
              type="button"
              title="Web search"
            >
              <Search size={16} />
            </button>
          </div>
          {isStreaming ? (
            <button
              className="chat-send-btn chat-send-btn--stop"
              onClick={onStop}
              title={stopLabel}
              type="button"
            >
              <Square size={16} />
            </button>
          ) : (
            <button
              className="chat-send-btn"
              onClick={handleSend}
              disabled={(!input.trim() && images.length === 0) || disabled}
              title={sendLabel}
              type="button"
            >
              <Send size={16} />
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
