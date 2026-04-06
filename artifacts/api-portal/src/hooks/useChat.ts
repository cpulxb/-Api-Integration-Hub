import { useState, useRef, useCallback } from "react";

/* ------------------------------------------------------------------ */
/*  Types                                                              */
/* ------------------------------------------------------------------ */

export type ContentPart =
  | { type: "text"; text: string }
  | { type: "image_url"; image_url: { url: string } };

export interface ToolCall {
  id: string;
  name: string;
  arguments: string;
}

export interface ToolResult {
  toolCallId: string;
  name: string;
  result: string;
}

export interface ChatMessage {
  id: string;
  role: "user" | "assistant" | "tool";
  content: string;
  images?: string[];
  reasoning?: string;
  toolCalls?: ToolCall[];
  toolResult?: ToolResult;
  timestamp: number;
  usage?: { inputTokens: number; outputTokens: number };
  durationMs?: number;
  isStreaming?: boolean;
}

export interface SendOptions {
  images?: string[];
  thinking?: boolean;
  tools?: boolean;
}

/* ------------------------------------------------------------------ */
/*  SSE frame parser (handles cross-chunk boundaries via \n\n split)   */
/* ------------------------------------------------------------------ */

interface SseFrame {
  data: string;
}

/**
 * Extract complete SSE events from a buffer using `\n\n` as the event
 * boundary (per the SSE spec). Returns parsed frames and the leftover
 * buffer that may contain an incomplete event.
 */
function extractSseFrames(buffer: string): { frames: SseFrame[]; remaining: string } {
  const normalized = buffer.replace(/\r\n/g, "\n").replace(/\r/g, "\n");
  const frames: SseFrame[] = [];
  let cursor = 0;

  while (cursor < normalized.length) {
    const boundary = normalized.indexOf("\n\n", cursor);
    if (boundary === -1) break;

    const rawEvent = normalized.slice(cursor, boundary);
    cursor = boundary + 2;

    const dataLines: string[] = [];
    for (const line of rawEvent.split("\n")) {
      if (line.startsWith("data: ")) {
        dataLines.push(line.slice(6));
      } else if (line.startsWith("data:")) {
        dataLines.push(line.slice(5));
      }
    }

    if (dataLines.length > 0) {
      frames.push({ data: dataLines.join("\n") });
    }
  }

  return { frames, remaining: normalized.slice(cursor) };
}

/* ------------------------------------------------------------------ */
/*  Payload helpers                                                    */
/* ------------------------------------------------------------------ */

interface DeltaResult {
  content: string;
  reasoning: string;
  toolCalls: ToolCall[];
  finishReason: string | null;
}

function extractDelta(parsed: Record<string, unknown>): DeltaResult {
  const result: DeltaResult = { content: "", reasoning: "", toolCalls: [], finishReason: null };
  const choices = parsed.choices;
  if (!Array.isArray(choices) || choices.length === 0) return result;

  const first = choices[0] as Record<string, unknown> | undefined;
  if (!first) return result;

  if (typeof first.finish_reason === "string") {
    result.finishReason = first.finish_reason;
  }

  const delta = first.delta as Record<string, unknown> | undefined;
  if (delta) {
    if (typeof delta.content === "string") result.content = delta.content;
    if (typeof delta.reasoning_content === "string") result.reasoning = delta.reasoning_content;
    // Accumulate tool_calls from delta
    const tc = delta.tool_calls as Array<Record<string, unknown>> | undefined;
    if (Array.isArray(tc)) {
      for (const call of tc) {
        const fn = call.function as Record<string, unknown> | undefined;
        if (fn && typeof call.id === "string") {
          result.toolCalls.push({
            id: call.id as string,
            name: (fn.name as string) ?? "",
            arguments: (fn.arguments as string) ?? "",
          });
        }
      }
    }
  }

  const message = first.message as Record<string, unknown> | undefined;
  if (message && typeof message.content === "string" && !result.content) {
    result.content = message.content;
  }

  return result;
}

function extractUsage(
  parsed: Record<string, unknown>,
): { inputTokens: number; outputTokens: number } | null {
  const usage = parsed.usage as Record<string, unknown> | undefined;
  if (!usage) return null;
  return {
    inputTokens: typeof usage.prompt_tokens === "number" ? usage.prompt_tokens : 0,
    outputTokens: typeof usage.completion_tokens === "number" ? usage.completion_tokens : 0,
  };
}

async function buildErrorMessage(response: Response): Promise<string> {
  try {
    const body = await response.json();
    if (body?.error?.message) return body.error.message;
    if (typeof body?.message === "string") return body.message;
  } catch {
    /* fall through */
  }
  return response.statusText || "Request failed";
}

/* ------------------------------------------------------------------ */
/*  Hook                                                               */
/* ------------------------------------------------------------------ */

export function useChat() {
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [isStreaming, setIsStreaming] = useState(false);
  const abortRef = useRef<AbortController | null>(null);

  const buildApiMessages = useCallback(
    (msgs: ChatMessage[]): Record<string, unknown>[] => {
      // Memory optimization: keep max 40 messages, strip old images
      const MAX_CONTEXT = 40;
      const IMAGE_AGE_LIMIT = 10; // strip images older than 10 messages
      let trimmed = msgs;
      if (trimmed.length > MAX_CONTEXT) {
        trimmed = trimmed.slice(-MAX_CONTEXT);
      }

      return trimmed.map((m, idx) => {
        const age = trimmed.length - idx;

        if (m.role === "tool" && m.toolResult) {
          return {
            role: "tool",
            tool_call_id: m.toolResult.toolCallId,
            content: m.toolResult.result,
          };
        }
        if (m.role === "assistant" && m.toolCalls && m.toolCalls.length > 0) {
          return {
            role: "assistant",
            content: m.content || null,
            tool_calls: m.toolCalls.map((tc) => ({
              id: tc.id,
              type: "function",
              function: { name: tc.name, arguments: tc.arguments },
            })),
          };
        }
        // User message with images → multimodal content array
        if (m.role === "user" && m.images && m.images.length > 0) {
          const parts: ContentPart[] = [];
          // Only include images if recent enough
          if (age <= IMAGE_AGE_LIMIT) {
            for (const img of m.images) {
              parts.push({ type: "image_url", image_url: { url: img } });
            }
          }
          if (m.content) {
            parts.push({ type: "text", text: age > IMAGE_AGE_LIMIT
              ? `${m.content} [images omitted from context]`
              : m.content });
          } else if (age > IMAGE_AGE_LIMIT) {
            parts.push({ type: "text", text: "[images omitted from context]" });
          }
          return { role: "user", content: parts.length === 1 && parts[0].type === "text" ? parts[0].text : parts };
        }
        return { role: m.role, content: m.content };
      });
    },
    [],
  );

  const sendMessage = useCallback(
    async (content: string, apiKey: string, model: string, options?: SendOptions) => {
      const userMsg: ChatMessage = {
        id: `user-${Date.now()}`,
        role: "user",
        content,
        images: options?.images,
        timestamp: Date.now(),
      };

      const assistantMsg: ChatMessage = {
        id: `assistant-${Date.now()}`,
        role: "assistant",
        content: "",
        timestamp: Date.now(),
        isStreaming: true,
      };

      setMessages((prev) => [...prev, userMsg, assistantMsg]);
      setIsStreaming(true);

      const startTime = Date.now();
      const controller = new AbortController();
      abortRef.current = controller;

      let fullContent = "";
      let fullReasoning = "";
      let accToolCalls: ToolCall[] = [];
      let usage: { inputTokens: number; outputTokens: number } | undefined;

      try {
        const allMessages = buildApiMessages([...messages, userMsg]);

        const requestBody: Record<string, unknown> = {
          model,
          messages: allMessages,
          stream: true,
        };

        // Thinking mode
        if (options?.thinking) {
          if (model.startsWith("claude-")) {
            requestBody.thinking = { type: "enabled", budget_tokens: 10000 };
            requestBody.max_tokens = 16000;
          } else if (/^o\d/.test(model) || model.startsWith("gpt-")) {
            requestBody.reasoning_effort = "medium";
          } else if (model.startsWith("gemini-")) {
            requestBody.thinking = { type: "enabled", budget_tokens: 10000 };
          }
        }

        // Tool definitions
        if (options?.tools) {
          requestBody.tools = [{
            type: "function",
            function: {
              name: "web_search",
              description: "Search the web for current information. Use this when the user asks about recent events, facts you're unsure about, or anything that would benefit from up-to-date web results.",
              parameters: {
                type: "object",
                properties: {
                  query: { type: "string", description: "The search query" },
                },
                required: ["query"],
              },
            },
          }];
        }

        const response = await fetch("/v1/chat/completions", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${apiKey}`,
          },
          body: JSON.stringify(requestBody),
          signal: controller.signal,
        });

        if (!response.ok) {
          throw new Error(await buildErrorMessage(response));
        }

        const reader = response.body?.getReader();
        if (!reader) throw new Error("No response body");

        const decoder = new TextDecoder();
        let buffer = "";

        const processFrame = (frame: SseFrame) => {
          if (frame.data.trim() === "[DONE]") return;
          try {
            const parsed = JSON.parse(frame.data) as Record<string, unknown>;
            const delta = extractDelta(parsed);
            if (delta.content) {
              fullContent += delta.content;
            }
            if (delta.reasoning) {
              fullReasoning += delta.reasoning;
            }
            // Merge tool calls (streamed incrementally)
            for (const tc of delta.toolCalls) {
              const existing = accToolCalls.find((t) => t.id === tc.id);
              if (existing) {
                existing.arguments += tc.arguments;
                if (tc.name) existing.name = tc.name;
              } else {
                accToolCalls.push({ ...tc });
              }
            }
            // Update UI
            setMessages((prev) =>
              prev.map((m) =>
                m.id === assistantMsg.id
                  ? {
                      ...m,
                      content: fullContent,
                      reasoning: fullReasoning || undefined,
                      toolCalls: accToolCalls.length > 0 ? [...accToolCalls] : undefined,
                    }
                  : m,
              ),
            );
            const u = extractUsage(parsed);
            if (u) usage = u;
          } catch {
            // Malformed JSON -- skip
          }
        };

        // Stream loop
        while (true) {
          const { done, value } = await reader.read();
          if (done) break;

          buffer += decoder.decode(value, { stream: true });
          const { frames, remaining } = extractSseFrames(buffer);
          buffer = remaining;
          for (const frame of frames) processFrame(frame);
        }

        // Flush remaining
        buffer += decoder.decode();
        if (buffer.trim()) {
          const { frames } = extractSseFrames(buffer + "\n\n");
          for (const frame of frames) processFrame(frame);
        }

        const durationMs = Date.now() - startTime;
        setMessages((prev) =>
          prev.map((m) =>
            m.id === assistantMsg.id
              ? {
                  ...m,
                  content: fullContent,
                  reasoning: fullReasoning || undefined,
                  toolCalls: accToolCalls.length > 0 ? [...accToolCalls] : undefined,
                  isStreaming: false,
                  usage,
                  durationMs,
                }
              : m,
          ),
        );

        // Tool call auto-execution loop
        if (accToolCalls.length > 0 && options?.tools) {
          await executeToolCalls(
            accToolCalls, assistantMsg.id, apiKey, model, options, controller,
          );
        }
      } catch (err: unknown) {
        const error = err as Error;
        if (error.name === "AbortError") {
          setMessages((prev) =>
            prev.map((m) =>
              m.id === assistantMsg.id
                ? { ...m, content: fullContent, reasoning: fullReasoning || undefined, isStreaming: false }
                : m,
            ),
          );
        } else {
          setMessages((prev) =>
            prev.map((m) =>
              m.id === assistantMsg.id
                ? { ...m, content: `Error: ${error.message}`, isStreaming: false }
                : m,
            ),
          );
        }
      } finally {
        setIsStreaming(false);
        if (abortRef.current === controller) {
          abortRef.current = null;
        }
      }
    },
    [messages, buildApiMessages],
  );

  const executeToolCalls = useCallback(
    async (
      toolCalls: ToolCall[],
      _assistantMsgId: string,
      apiKey: string,
      model: string,
      options: SendOptions,
      controller: AbortController,
      depth = 0,
    ) => {
      if (depth >= 3) return; // max 3 tool call rounds

      const toolMsgs: ChatMessage[] = [];

      for (const tc of toolCalls) {
        if (tc.name === "web_search") {
          let query = "";
          try {
            const args = JSON.parse(tc.arguments);
            query = args.query ?? tc.arguments;
          } catch {
            query = tc.arguments;
          }

          const toolMsg: ChatMessage = {
            id: `tool-${Date.now()}-${tc.id}`,
            role: "tool",
            content: `Searching: ${query}...`,
            toolResult: { toolCallId: tc.id, name: tc.name, result: "" },
            timestamp: Date.now(),
            isStreaming: true,
          };
          toolMsgs.push(toolMsg);
          setMessages((prev) => [...prev, toolMsg]);

          try {
            const searchRes = await fetch("/api/tools/search", {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({ query }),
              signal: controller.signal,
            });
            const searchData = await searchRes.json();
            const resultStr = JSON.stringify(searchData.results ?? searchData);
            toolMsg.content = `Search results for: ${query}`;
            toolMsg.toolResult!.result = resultStr;
            toolMsg.isStreaming = false;
            setMessages((prev) =>
              prev.map((m) => (m.id === toolMsg.id ? { ...toolMsg } : m)),
            );
          } catch (err) {
            toolMsg.content = `Search failed: ${(err as Error).message}`;
            toolMsg.toolResult!.result = JSON.stringify({ error: (err as Error).message });
            toolMsg.isStreaming = false;
            setMessages((prev) =>
              prev.map((m) => (m.id === toolMsg.id ? { ...toolMsg } : m)),
            );
          }
        }
      }

      // Send follow-up with tool results
      const followUpAssistant: ChatMessage = {
        id: `assistant-${Date.now()}`,
        role: "assistant",
        content: "",
        timestamp: Date.now(),
        isStreaming: true,
      };
      setMessages((prev) => [...prev, followUpAssistant]);

      let fullContent = "";
      let fullReasoning = "";
      let newToolCalls: ToolCall[] = [];
      let usage: { inputTokens: number; outputTokens: number } | undefined;
      const startTime = Date.now();

      try {
        // Get latest messages for context
        const latestMessages = await new Promise<ChatMessage[]>((resolve) => {
          setMessages((prev) => {
            resolve(prev);
            return prev;
          });
        });

        const allApiMsgs = buildApiMessages(
          latestMessages.filter((m) => m.id !== followUpAssistant.id),
        );

        const requestBody: Record<string, unknown> = {
          model,
          messages: allApiMsgs,
          stream: true,
        };
        if (options.thinking) {
          if (model.startsWith("claude-")) {
            requestBody.thinking = { type: "enabled", budget_tokens: 10000 };
            requestBody.max_tokens = 16000;
          }
        }
        if (options.tools) {
          requestBody.tools = [{
            type: "function",
            function: {
              name: "web_search",
              description: "Search the web for current information.",
              parameters: {
                type: "object",
                properties: { query: { type: "string", description: "The search query" } },
                required: ["query"],
              },
            },
          }];
        }

        const response = await fetch("/v1/chat/completions", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${apiKey}`,
          },
          body: JSON.stringify(requestBody),
          signal: controller.signal,
        });

        if (!response.ok) throw new Error(await buildErrorMessage(response));

        const reader = response.body?.getReader();
        if (!reader) throw new Error("No response body");

        const decoder = new TextDecoder();
        let buffer = "";

        const processFrame = (frame: SseFrame) => {
          if (frame.data.trim() === "[DONE]") return;
          try {
            const parsed = JSON.parse(frame.data) as Record<string, unknown>;
            const delta = extractDelta(parsed);
            if (delta.content) fullContent += delta.content;
            if (delta.reasoning) fullReasoning += delta.reasoning;
            for (const tc of delta.toolCalls) {
              const existing = newToolCalls.find((t) => t.id === tc.id);
              if (existing) {
                existing.arguments += tc.arguments;
                if (tc.name) existing.name = tc.name;
              } else {
                newToolCalls.push({ ...tc });
              }
            }
            setMessages((prev) =>
              prev.map((m) =>
                m.id === followUpAssistant.id
                  ? {
                      ...m,
                      content: fullContent,
                      reasoning: fullReasoning || undefined,
                      toolCalls: newToolCalls.length > 0 ? [...newToolCalls] : undefined,
                    }
                  : m,
              ),
            );
            const u = extractUsage(parsed);
            if (u) usage = u;
          } catch { /* skip */ }
        };

        while (true) {
          const { done, value } = await reader.read();
          if (done) break;
          buffer += decoder.decode(value, { stream: true });
          const { frames, remaining } = extractSseFrames(buffer);
          buffer = remaining;
          for (const frame of frames) processFrame(frame);
        }
        buffer += decoder.decode();
        if (buffer.trim()) {
          const { frames } = extractSseFrames(buffer + "\n\n");
          for (const frame of frames) processFrame(frame);
        }

        const durationMs = Date.now() - startTime;
        setMessages((prev) =>
          prev.map((m) =>
            m.id === followUpAssistant.id
              ? {
                  ...m,
                  content: fullContent,
                  reasoning: fullReasoning || undefined,
                  toolCalls: newToolCalls.length > 0 ? [...newToolCalls] : undefined,
                  isStreaming: false,
                  usage,
                  durationMs,
                }
              : m,
          ),
        );

        if (newToolCalls.length > 0) {
          await executeToolCalls(
            newToolCalls, followUpAssistant.id, apiKey, model, options, controller, depth + 1,
          );
        }
      } catch (err: unknown) {
        const error = err as Error;
        if (error.name !== "AbortError") {
          setMessages((prev) =>
            prev.map((m) =>
              m.id === followUpAssistant.id
                ? { ...m, content: `Error: ${error.message}`, isStreaming: false }
                : m,
            ),
          );
        }
      }
    },
    [buildApiMessages],
  );

  const stopGeneration = useCallback(() => {
    abortRef.current?.abort();
  }, []);

  const clearMessages = useCallback(() => {
    abortRef.current?.abort();
    setMessages([]);
    setIsStreaming(false);
  }, []);

  return { messages, isStreaming, sendMessage, stopGeneration, clearMessages };
}
