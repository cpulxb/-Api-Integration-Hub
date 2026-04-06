import { Router, type Request, type Response } from "express";
import OpenAI from "openai";
import Anthropic from "@anthropic-ai/sdk";
import { GoogleGenAI, type Content, type Part } from "@google/genai";

const router = Router();

// ─── Clients ──────────────────────────────────────────────────────────────────

const openaiClient = new OpenAI({
  baseURL: process.env.AI_INTEGRATIONS_OPENAI_BASE_URL,
  apiKey: process.env.AI_INTEGRATIONS_OPENAI_API_KEY ?? "dummy",
});

const anthropicClient = new Anthropic({
  baseURL: process.env.AI_INTEGRATIONS_ANTHROPIC_BASE_URL,
  apiKey: process.env.AI_INTEGRATIONS_ANTHROPIC_API_KEY ?? "dummy",
});

const openrouterClient = new OpenAI({
  baseURL: process.env.AI_INTEGRATIONS_OPENROUTER_BASE_URL,
  apiKey: process.env.AI_INTEGRATIONS_OPENROUTER_API_KEY ?? "dummy",
});

const geminiClient = new GoogleGenAI({
  apiKey: process.env.AI_INTEGRATIONS_GEMINI_API_KEY ?? "dummy",
  httpOptions: {
    apiVersion: "",
    baseUrl: process.env.AI_INTEGRATIONS_GEMINI_BASE_URL,
  },
});

// ─── Model Registry ───────────────────────────────────────────────────────────

export const ALL_MODELS = [
  // OpenAI
  { id: "gpt-5.4",             provider: "openai" },
  { id: "gpt-5.3",             provider: "openai" },
  { id: "gpt-5.2",             provider: "openai" },
  { id: "o4",                  provider: "openai" },
  { id: "o3",                  provider: "openai" },
  // Anthropic
  { id: "claude-opus-4-6",     provider: "anthropic" },
  { id: "claude-sonnet-4-6",   provider: "anthropic" },
  { id: "claude-haiku-4-5",    provider: "anthropic" },
  // Gemini
  { id: "gemini-3.1-pro-preview",   provider: "google" },
  { id: "gemini-3-flash-preview",   provider: "google" },
  { id: "gemini-2.5-pro",           provider: "google" },
  { id: "gemini-2.5-flash",         provider: "google" },
  // OpenRouter
  { id: "x-ai/grok-4.20",                    provider: "openrouter" },
  { id: "anthropic/claude-opus-4.6",          provider: "openrouter" },
  { id: "anthropic/claude-sonnet-4.6",        provider: "openrouter" },
  { id: "z-ai/glm-5",                        provider: "openrouter" },
  { id: "google/gemini-3-pro-image-preview",  provider: "openrouter" },
  { id: "anthropic/claude-haiku-4.5",         provider: "openrouter" },
];

// ─── Model Routing ────────────────────────────────────────────────────────────

function isOpenAIModel(model: string): boolean {
  return model.startsWith("gpt-") || /^o\d/.test(model);
}
function isAnthropicModel(model: string): boolean {
  return model.startsWith("claude-");
}
function isGeminiModel(model: string): boolean {
  return model.startsWith("gemini-");
}
function isOpenRouterModel(model: string): boolean {
  return model.includes("/");
}

// ─── Auth ─────────────────────────────────────────────────────────────────────

function verifyAuth(req: Request, res: Response): boolean {
  const auth = req.headers["authorization"] ?? "";
  const bearerToken = auth.startsWith("Bearer ") ? auth.slice(7) : "";
  const xApiKey = (req.headers["x-api-key"] as string) ?? "";
  const token = bearerToken || xApiKey;
  if (!token || token !== process.env.PROXY_API_KEY) {
    res.status(401).json({
      error: { message: "Invalid or missing API key", type: "invalid_request_error", code: "invalid_api_key" },
    });
    return false;
  }
  return true;
}

// ─── OpenAI ↔ Anthropic Converters ───────────────────────────────────────────

function extractAnthropicHeaders(req: Request): Record<string, string> {
  const headers: Record<string, string> = {};
  const beta = req.headers["anthropic-beta"];
  if (beta) headers["anthropic-beta"] = Array.isArray(beta) ? beta.join(",") : beta;
  const version = req.headers["anthropic-version"];
  if (version) headers["anthropic-version"] = Array.isArray(version) ? version[0] : version;
  const sessionId = req.headers["x-claude-code-session-id"];
  if (sessionId) headers["x-claude-code-session-id"] = Array.isArray(sessionId) ? sessionId[0] : sessionId;
  return headers;
}

function openaiContentToAnthropic(
  content: OpenAI.ChatCompletionContentPart[],
): Anthropic.ContentBlockParam[] {
  const blocks: Anthropic.ContentBlockParam[] = [];
  for (const part of content) {
    if (part.type === "text") {
      const block: Anthropic.TextBlockParam & { cache_control?: { type: string } } = {
        type: "text",
        text: part.text,
      };
      const cc = (part as Record<string, unknown>).cache_control;
      if (cc) block.cache_control = cc as { type: string };
      blocks.push(block as Anthropic.TextBlockParam);
    } else if (part.type === "image_url") {
      const url =
        typeof part.image_url === "string" ? part.image_url : part.image_url.url;
      if (url.startsWith("data:")) {
        const [header, data] = url.split(",");
        const mediaType = (header.split(":")[1]?.split(";")[0] ??
          "image/jpeg") as Anthropic.Base64ImageSource["media_type"];
        blocks.push({ type: "image", source: { type: "base64", media_type: mediaType, data } });
      } else {
        blocks.push({
          type: "image",
          source: { type: "url", url },
        } as unknown as Anthropic.ImageBlockParam);
      }
    }
  }
  return blocks;
}

function openaiMessagesToAnthropic(
  messages: OpenAI.ChatCompletionMessageParam[],
  bodySystem?: unknown,
): { system?: Anthropic.MessageCreateParams["system"]; messages: Anthropic.MessageParam[] } {
  let system: Anthropic.MessageCreateParams["system"] | undefined;

  if (bodySystem !== undefined) {
    system = bodySystem as Anthropic.MessageCreateParams["system"];
  }

  const result: Anthropic.MessageParam[] = [];

  for (const msg of messages) {
    if (msg.role === "system") {
      if (system === undefined) {
        if (typeof msg.content === "string") {
          const cc = (msg as Record<string, unknown>).cache_control;
          if (cc) {
            system = [{ type: "text", text: msg.content, cache_control: cc } as unknown as Anthropic.TextBlockParam];
          } else {
            system = msg.content;
          }
        } else if (Array.isArray(msg.content)) {
          system = openaiContentToAnthropic(
            msg.content as OpenAI.ChatCompletionContentPart[],
          ) as Anthropic.TextBlockParam[];
        } else {
          system = JSON.stringify(msg.content);
        }
      }
      continue;
    }

    if (msg.role === "user") {
      if (typeof msg.content === "string") {
        result.push({ role: "user", content: msg.content });
      } else if (Array.isArray(msg.content)) {
        result.push({ role: "user", content: openaiContentToAnthropic(msg.content) });
      }
    } else if (msg.role === "assistant") {
      if (msg.tool_calls && msg.tool_calls.length > 0) {
        const content: Anthropic.ContentBlock[] = [];
        if (msg.content) {
          content.push({
            type: "text",
            text: typeof msg.content === "string" ? msg.content : JSON.stringify(msg.content),
          });
        }
        for (const tc of msg.tool_calls) {
          let input: Record<string, unknown> = {};
          try {
            input = JSON.parse(tc.function.arguments ?? "{}");
          } catch {
            input = {};
          }
          content.push({ type: "tool_use", id: tc.id, name: tc.function.name, input });
        }
        result.push({ role: "assistant", content });
      } else {
        result.push({
          role: "assistant",
          content:
            typeof msg.content === "string" ? msg.content : JSON.stringify(msg.content ?? ""),
        });
      }
    } else if (msg.role === "tool") {
      const toolResultBlock: Anthropic.ToolResultBlockParam = {
        type: "tool_result",
        tool_use_id: msg.tool_call_id ?? "",
        content:
          typeof msg.content === "string" ? msg.content : JSON.stringify(msg.content),
      };
      const lastMsg = result[result.length - 1];
      if (lastMsg && lastMsg.role === "user" && Array.isArray(lastMsg.content)) {
        (lastMsg.content as Anthropic.ContentBlockParam[]).push(toolResultBlock);
      } else {
        result.push({ role: "user", content: [toolResultBlock] });
      }
    }
  }

  return { system, messages: result };
}

function openaiToolsToAnthropic(tools: OpenAI.ChatCompletionTool[]): Anthropic.Tool[] {
  return tools.map((t) => {
    const tool: Anthropic.Tool & { cache_control?: unknown } = {
      name: t.function.name,
      description: t.function.description,
      input_schema: (t.function.parameters ?? { type: "object", properties: {} }) as Anthropic.Tool["input_schema"],
    };
    const cc = (t as Record<string, unknown>).cache_control;
    if (cc) tool.cache_control = cc;
    return tool as Anthropic.Tool;
  });
}

function anthropicToolChoiceToOpenAI(
  tc: Anthropic.MessageCreateParams["tool_choice"],
): OpenAI.ChatCompletionToolChoiceOption | undefined {
  if (!tc) return undefined;
  if (tc.type === "auto") return "auto";
  if (tc.type === "any") return "required";
  if (tc.type === "tool")
    return { type: "function", function: { name: (tc as { type: "tool"; name: string }).name } };
  return undefined;
}

function openaiToolChoiceToAnthropic(
  tc: OpenAI.ChatCompletionToolChoiceOption | undefined,
): Anthropic.MessageCreateParams["tool_choice"] | undefined {
  if (!tc) return undefined;
  if (tc === "auto") return { type: "auto" };
  if (tc === "required") return { type: "any" };
  if (tc === "none") return undefined;
  if (typeof tc === "object" && tc.type === "function")
    return { type: "tool", name: tc.function.name };
  return undefined;
}

function anthropicResponseToOpenAI(msg: Anthropic.Message, model: string): Record<string, unknown> {
  const toolCalls: OpenAI.ChatCompletionMessageToolCall[] = [];
  let textContent = "";
  let thinkingContent = "";

  for (const block of msg.content) {
    if (block.type === "text") {
      textContent += block.text;
    } else if (block.type === "tool_use") {
      toolCalls.push({
        id: block.id,
        type: "function",
        function: { name: block.name, arguments: JSON.stringify(block.input) },
      });
    } else if (block.type === "thinking") {
      thinkingContent += (block as unknown as { thinking: string }).thinking;
    }
    // redacted_thinking blocks are intentionally skipped
  }

  const finishReason =
    msg.stop_reason === "tool_use"
      ? "tool_calls"
      : msg.stop_reason === "max_tokens"
      ? "length"
      : "stop";

  const message: Record<string, unknown> = {
    role: "assistant",
    content: textContent || null,
    refusal: null,
    ...(toolCalls.length > 0 ? { tool_calls: toolCalls } : {}),
    ...(thinkingContent ? { reasoning_content: thinkingContent } : {}),
  };

  return {
    id: msg.id,
    object: "chat.completion",
    created: Math.floor(Date.now() / 1000),
    model,
    choices: [{ index: 0, message, finish_reason: finishReason, logprobs: null }],
    usage: {
      prompt_tokens: msg.usage.input_tokens,
      completion_tokens: msg.usage.output_tokens,
      total_tokens: msg.usage.input_tokens + msg.usage.output_tokens,
    },
  };
}

// ─── OpenAI ↔ Gemini Converters ───────────────────────────────────────────────

interface GeminiFunctionDeclaration {
  name: string;
  description?: string;
  parameters?: Record<string, unknown>;
}

interface GeminiTool {
  functionDeclarations: GeminiFunctionDeclaration[];
}

interface GeminiFunctionCall {
  name: string;
  args: Record<string, unknown>;
}

interface GeminiFunctionResponse {
  name: string;
  response: Record<string, unknown>;
}

interface GeminiPart {
  text?: string;
  functionCall?: GeminiFunctionCall;
  functionResponse?: GeminiFunctionResponse;
  inlineData?: { mimeType: string; data: string };
}

interface GeminiCandidate {
  content?: { parts?: GeminiPart[]; role?: string };
  finishReason?: string;
  index?: number;
}

interface GeminiUsageMetadata {
  promptTokenCount?: number;
  candidatesTokenCount?: number;
  totalTokenCount?: number;
}

interface GeminiResponse {
  candidates?: GeminiCandidate[];
  usageMetadata?: GeminiUsageMetadata;
}

function openaiToolsToGemini(tools: OpenAI.ChatCompletionTool[]): GeminiTool[] {
  return [{
    functionDeclarations: tools.map((t) => ({
      name: t.function.name,
      description: t.function.description,
      parameters: t.function.parameters as Record<string, unknown>,
    })),
  }];
}

function openaiMessagesToGemini(
  messages: OpenAI.ChatCompletionMessageParam[],
): { systemInstruction?: string; contents: Content[] } {
  let systemInstruction: string | undefined;
  const contents: Content[] = [];

  for (const msg of messages) {
    if (msg.role === "system") {
      systemInstruction = typeof msg.content === "string"
        ? msg.content
        : Array.isArray(msg.content)
          ? msg.content.map((p) => ("text" in p ? p.text : "")).join("\n")
          : String(msg.content);
      continue;
    }

    if (msg.role === "tool") {
      const toolMsg = msg as OpenAI.ChatCompletionToolMessageParam;
      let responseData: Record<string, unknown>;
      try {
        responseData = JSON.parse(typeof toolMsg.content === "string" ? toolMsg.content : JSON.stringify(toolMsg.content));
      } catch {
        responseData = { result: toolMsg.content };
      }
      const fnName = (toolMsg as Record<string, unknown>)._gemini_fn_name as string ?? "function";
      contents.push({
        role: "user",
        parts: [{ functionResponse: { name: fnName, response: responseData } } as unknown as Part],
      });
      continue;
    }

    const role = msg.role === "assistant" ? "model" : "user";
    const parts: Part[] = [];

    if (msg.role === "assistant" && msg.tool_calls && msg.tool_calls.length > 0) {
      if (msg.content) {
        parts.push({ text: typeof msg.content === "string" ? msg.content : JSON.stringify(msg.content) });
      }
      for (const tc of msg.tool_calls) {
        let args: Record<string, unknown> = {};
        try { args = JSON.parse(tc.function.arguments ?? "{}"); } catch { args = {}; }
        parts.push({ functionCall: { name: tc.function.name, args } } as unknown as Part);
      }
      contents.push({ role: "model", parts });
      continue;
    }

    if (typeof msg.content === "string") {
      parts.push({ text: msg.content });
    } else if (Array.isArray(msg.content)) {
      for (const part of msg.content) {
        if (part.type === "text") {
          parts.push({ text: part.text });
        } else if (part.type === "image_url") {
          const url = typeof part.image_url === "string" ? part.image_url : part.image_url.url;
          if (url.startsWith("data:")) {
            const [header, data] = url.split(",");
            const mimeType = header.split(":")[1]?.split(";")[0] ?? "image/jpeg";
            parts.push({ inlineData: { mimeType, data } });
          } else {
            parts.push({ text: `[Image: ${url}]` });
          }
        }
      }
    }

    if (parts.length === 0) parts.push({ text: "" });
    contents.push({ role, parts });
  }

  return { systemInstruction, contents };
}

function geminiResponseToOpenAI(data: GeminiResponse, model: string, id: string): OpenAI.ChatCompletion {
  const candidate = data.candidates?.[0];
  const gParts = candidate?.content?.parts ?? [];

  let textContent = "";
  const toolCalls: OpenAI.ChatCompletionMessageToolCall[] = [];

  for (const p of gParts) {
    if (p.text) {
      textContent += p.text;
    } else if (p.functionCall) {
      toolCalls.push({
        id: `call_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`,
        type: "function",
        function: {
          name: p.functionCall.name,
          arguments: JSON.stringify(p.functionCall.args ?? {}),
        },
      });
    }
  }

  const hasToolCalls = toolCalls.length > 0;
  const finishReason: OpenAI.ChatCompletion.Choice["finish_reason"] =
    hasToolCalls ? "tool_calls"
    : candidate?.finishReason === "MAX_TOKENS" ? "length"
    : "stop";

  const message: OpenAI.ChatCompletionMessage = {
    role: "assistant",
    content: textContent || null,
    refusal: null,
    ...(hasToolCalls ? { tool_calls: toolCalls } : {}),
  };

  return {
    id,
    object: "chat.completion",
    created: Math.floor(Date.now() / 1000),
    model,
    choices: [{
      index: 0,
      message,
      finish_reason: finishReason,
      logprobs: null,
    }],
    usage: {
      prompt_tokens: data.usageMetadata?.promptTokenCount ?? 0,
      completion_tokens: data.usageMetadata?.candidatesTokenCount ?? 0,
      total_tokens: data.usageMetadata?.totalTokenCount ?? 0,
    },
  };
}

// ─── SSE helpers ──────────────────────────────────────────────────────────────

function startStream(res: Response): void {
  res.setHeader("Content-Type", "text/event-stream");
  res.setHeader("Cache-Control", "no-cache");
  res.setHeader("Connection", "keep-alive");
  res.setHeader("X-Accel-Buffering", "no");
  res.flushHeaders();
}

function flushRes(res: Response): void {
  (res as Response & { flush?: () => void }).flush?.();
}

// ─── Routes ───────────────────────────────────────────────────────────────────

router.get("/models", (req, res) => {
  if (!verifyAuth(req, res)) return;
  res.json({
    object: "list",
    data: ALL_MODELS.map((m) => ({
      id: m.id,
      object: "model",
      created: 1700000000,
      owned_by: m.provider,
    })),
  });
});

// ── POST /v1/chat/completions ─────────────────────────────────────────────────
router.post("/chat/completions", async (req: Request, res: Response) => {
  if (!verifyAuth(req, res)) return;

  const body = req.body as OpenAI.ChatCompletionCreateParams & { system?: unknown };
  const { model, stream } = body;

  try {
    // ── OpenAI ────────────────────────────────────────────────────────────────
    if (isOpenAIModel(model)) {
      const { system: _s, max_tokens, ...restBody } = body;
      const openaiBody = {
        ...restBody,
        ...(max_tokens !== undefined ? { max_completion_tokens: max_tokens } : {}),
      };

      if (stream) {
        startStream(res);
        const keepalive = setInterval(() => {
          try { res.write(": keepalive\n\n"); } catch { /* ignore */ }
        }, 5000);
        req.on("close", () => clearInterval(keepalive));
        try {
          const streamResponse = await openaiClient.chat.completions.create({
            ...openaiBody, stream: true,
          } as OpenAI.ChatCompletionCreateParamsStreaming);
          for await (const chunk of streamResponse) {
            res.write(`data: ${JSON.stringify(chunk)}\n\n`);
            flushRes(res);
          }
          res.write("data: [DONE]\n\n");
        } finally {
          clearInterval(keepalive);
          res.end();
        }
      } else {
        const response = await openaiClient.chat.completions.create({
          ...openaiBody, stream: false,
        } as OpenAI.ChatCompletionCreateParamsNonStreaming);
        res.json(response);
      }

    // ── Anthropic ─────────────────────────────────────────────────────────────
    } else if (isAnthropicModel(model)) {
      const { system, messages: anthropicMessages } = openaiMessagesToAnthropic(
        body.messages, body.system,
      );
      const tools = body.tools ? openaiToolsToAnthropic(body.tools) : undefined;
      const toolChoice = openaiToolChoiceToAnthropic(
        body.tool_choice as OpenAI.ChatCompletionToolChoiceOption,
      );
      const maxTokens = (
        body.max_tokens ??
        (body as unknown as Record<string, unknown>).max_completion_tokens ??
        8192
      ) as number;

      const thinking = (body as unknown as Record<string, unknown>).thinking as
        | { type: string; budget_tokens?: number }
        | undefined;
      const clientHeaders = extractAnthropicHeaders(req);

      // Anthropic: thinking enabled → tool_choice must be auto or none
      const safeToolChoice = thinking && toolChoice
        ? (toolChoice.type === "auto" || toolChoice.type === "none" ? toolChoice : { type: "auto" as const })
        : toolChoice;

      const anthropicParams: Anthropic.MessageCreateParamsNonStreaming = {
        model, max_tokens: maxTokens, messages: anthropicMessages,
        ...(system !== undefined ? { system } : {}),
        ...(tools ? { tools } : {}),
        ...(safeToolChoice ? { tool_choice: safeToolChoice } : {}),
        ...(thinking ? { thinking } : {}),
      };

      if (stream) {
        startStream(res);
        const keepalive = setInterval(() => {
          try { res.write(": keepalive\n\n"); } catch { /* ignore */ }
        }, 5000);
        req.on("close", () => clearInterval(keepalive));
        try {
          const streamResp = anthropicClient.messages.stream(
            anthropicParams as Anthropic.MessageStreamParams,
            { headers: clientHeaders },
          );
          const baseId = `chatcmpl-${Date.now()}`;

          for await (const event of streamResp) {
            if (event.type === "message_start") {
              res.write(`data: ${JSON.stringify({
                id: event.message.id, object: "chat.completion.chunk",
                created: Math.floor(Date.now() / 1000), model,
                choices: [{ index: 0, delta: { role: "assistant", content: "" }, finish_reason: null, logprobs: null }],
              } as OpenAI.ChatCompletionChunk)}\n\n`);
            } else if (event.type === "content_block_start") {
              if (event.content_block.type === "tool_use") {
                res.write(`data: ${JSON.stringify({
                  id: baseId, object: "chat.completion.chunk",
                  created: Math.floor(Date.now() / 1000), model,
                  choices: [{ index: 0, delta: { tool_calls: [{ index: event.index, id: event.content_block.id, type: "function", function: { name: event.content_block.name, arguments: "" } }] }, finish_reason: null, logprobs: null }],
                } as OpenAI.ChatCompletionChunk)}\n\n`);
              }
              // thinking block start — no OpenAI delta needed, content arrives via thinking_delta
            } else if (event.type === "content_block_delta") {
              if (event.delta.type === "text_delta") {
                res.write(`data: ${JSON.stringify({
                  id: baseId, object: "chat.completion.chunk",
                  created: Math.floor(Date.now() / 1000), model,
                  choices: [{ index: 0, delta: { content: event.delta.text }, finish_reason: null, logprobs: null }],
                } as OpenAI.ChatCompletionChunk)}\n\n`);
              } else if (event.delta.type === "input_json_delta") {
                res.write(`data: ${JSON.stringify({
                  id: baseId, object: "chat.completion.chunk",
                  created: Math.floor(Date.now() / 1000), model,
                  choices: [{ index: 0, delta: { tool_calls: [{ index: event.index, function: { arguments: event.delta.partial_json } }] }, finish_reason: null, logprobs: null }],
                } as OpenAI.ChatCompletionChunk)}\n\n`);
              } else if (event.delta.type === "thinking_delta") {
                const thinkingText = (event.delta as unknown as { thinking: string }).thinking;
                res.write(`data: ${JSON.stringify({
                  id: baseId, object: "chat.completion.chunk",
                  created: Math.floor(Date.now() / 1000), model,
                  choices: [{ index: 0, delta: { reasoning_content: thinkingText }, finish_reason: null, logprobs: null }],
                })}\n\n`);
              }
              // signature_delta — internal to Anthropic, skip for OpenAI format
            } else if (event.type === "message_delta") {
              const finishReason = event.delta.stop_reason === "tool_use" ? "tool_calls"
                : event.delta.stop_reason === "max_tokens" ? "length" : "stop";
              res.write(`data: ${JSON.stringify({
                id: baseId, object: "chat.completion.chunk",
                created: Math.floor(Date.now() / 1000), model,
                choices: [{ index: 0, delta: {}, finish_reason: finishReason, logprobs: null }],
              } as OpenAI.ChatCompletionChunk)}\n\n`);
            }
            flushRes(res);
          }
          res.write("data: [DONE]\n\n");
        } finally {
          clearInterval(keepalive);
          res.end();
        }
      } else {
        const msg = await anthropicClient.messages
          .stream(anthropicParams as Anthropic.MessageStreamParams, { headers: clientHeaders })
          .finalMessage();
        res.json(anthropicResponseToOpenAI(msg, model));
      }

    // ── Gemini ────────────────────────────────────────────────────────────────
    } else if (isGeminiModel(model)) {
      const { systemInstruction, contents } = openaiMessagesToGemini(body.messages);
      const maxTokens = (body.max_tokens ?? (body as unknown as Record<string, unknown>).max_completion_tokens ?? 8192) as number;
      const generationConfig = {
        maxOutputTokens: maxTokens,
        ...(body.temperature !== undefined && body.temperature !== null ? { temperature: body.temperature } : {}),
        ...(body.top_p !== undefined && body.top_p !== null ? { topP: body.top_p } : {}),
      };

      const geminiTools = body.tools ? openaiToolsToGemini(body.tools) : undefined;

      // Thinking mode passthrough for Gemini
      const thinking = (body as unknown as Record<string, unknown>).thinking as
        | { type: string; budget_tokens?: number }
        | undefined;

      const geminiConfig: Record<string, unknown> = {
        ...generationConfig,
        ...(systemInstruction ? { systemInstruction } : {}),
        ...(geminiTools ? { tools: geminiTools } : {}),
        ...(thinking?.type === "enabled" ? { thinkingConfig: { thinkingBudget: thinking.budget_tokens ?? 10000 } } : {}),
      };

      const geminiModel = geminiClient.models;

      if (stream) {
        startStream(res);
        const baseId = `chatcmpl-${Date.now()}`;
        const keepalive = setInterval(() => {
          try { res.write(": keepalive\n\n"); } catch { /* ignore */ }
        }, 5000);
        req.on("close", () => clearInterval(keepalive));
        try {
          const streamResp = await geminiModel.generateContentStream({
            model,
            contents,
            config: geminiConfig,
          });

          let sentRole = false;
          let toolCallIndex = 0;
          for await (const chunk of streamResp) {
            const gParts = (chunk as GeminiResponse).candidates?.[0]?.content?.parts ?? [];
            if (!sentRole) {
              res.write(`data: ${JSON.stringify({
                id: baseId, object: "chat.completion.chunk",
                created: Math.floor(Date.now() / 1000), model,
                choices: [{ index: 0, delta: { role: "assistant", content: "" }, finish_reason: null, logprobs: null }],
              } as OpenAI.ChatCompletionChunk)}\n\n`);
              sentRole = true;
            }

            for (const p of gParts) {
              if (p.text) {
                res.write(`data: ${JSON.stringify({
                  id: baseId, object: "chat.completion.chunk",
                  created: Math.floor(Date.now() / 1000), model,
                  choices: [{ index: 0, delta: { content: p.text }, finish_reason: null, logprobs: null }],
                } as OpenAI.ChatCompletionChunk)}\n\n`);
              } else if (p.functionCall) {
                const callId = `call_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
                res.write(`data: ${JSON.stringify({
                  id: baseId, object: "chat.completion.chunk",
                  created: Math.floor(Date.now() / 1000), model,
                  choices: [{ index: 0, delta: { tool_calls: [{ index: toolCallIndex, id: callId, type: "function", function: { name: p.functionCall.name, arguments: JSON.stringify(p.functionCall.args ?? {}) } }] }, finish_reason: null, logprobs: null }],
                } as OpenAI.ChatCompletionChunk)}\n\n`);
                toolCallIndex++;
              }
            }
            flushRes(res);
          }

          const finalFinish = toolCallIndex > 0 ? "tool_calls" : "stop";
          res.write(`data: ${JSON.stringify({
            id: baseId, object: "chat.completion.chunk",
            created: Math.floor(Date.now() / 1000), model,
            choices: [{ index: 0, delta: {}, finish_reason: finalFinish, logprobs: null }],
          } as OpenAI.ChatCompletionChunk)}\n\n`);
          res.write("data: [DONE]\n\n");
        } finally {
          clearInterval(keepalive);
          res.end();
        }
      } else {
        const response = await geminiModel.generateContent({
          model,
          contents,
          config: geminiConfig,
        });
        const id = `chatcmpl-gemini-${Date.now()}`;
        res.json(geminiResponseToOpenAI(response as GeminiResponse, model, id));
      }

    // ── OpenRouter ────────────────────────────────────────────────────────────
    } else if (isOpenRouterModel(model)) {
      const { system: _s, ...openrouterBody } = body;

      if (stream) {
        startStream(res);
        const keepalive = setInterval(() => {
          try { res.write(": keepalive\n\n"); } catch { /* ignore */ }
        }, 5000);
        req.on("close", () => clearInterval(keepalive));
        try {
          const streamResponse = await openrouterClient.chat.completions.create({
            ...openrouterBody, stream: true,
          } as OpenAI.ChatCompletionCreateParamsStreaming);
          for await (const chunk of streamResponse) {
            res.write(`data: ${JSON.stringify(chunk)}\n\n`);
            flushRes(res);
          }
          res.write("data: [DONE]\n\n");
        } finally {
          clearInterval(keepalive);
          res.end();
        }
      } else {
        const response = await openrouterClient.chat.completions.create({
          ...openrouterBody, stream: false,
        } as OpenAI.ChatCompletionCreateParamsNonStreaming);
        res.json(response);
      }

    } else {
      res.status(400).json({
        error: { message: `Unknown model: ${model}. Check /v1/models for available models.`, type: "invalid_request_error" },
      });
    }
  } catch (err: unknown) {
    const error = err as { status?: number; message?: string };
    if (!res.headersSent) {
      res.status(error.status ?? 500).json({
        error: { message: error.message ?? "Internal error", type: "api_error" },
      });
    }
  }
});

// ── POST /v1/messages (Anthropic native) ─────────────────────────────────────
router.post("/messages", async (req: Request, res: Response) => {
  if (!verifyAuth(req, res)) return;

  const body = req.body as Anthropic.MessageCreateParams & { model: string; stream?: boolean };
  const { model, stream } = body;

  try {
    if (isAnthropicModel(model)) {
      const { stream: _s, ...rest } = body;
      const params = rest as Anthropic.MessageCreateParamsNonStreaming;
      const clientHeaders = extractAnthropicHeaders(req);

      if (stream) {
        startStream(res);
        const keepalive = setInterval(() => {
          try { res.write(": keepalive\n\n"); } catch { /* ignore */ }
        }, 5000);
        req.on("close", () => clearInterval(keepalive));
        try {
          const streamResp = anthropicClient.messages.stream(
            params as Anthropic.MessageStreamParams,
            { headers: clientHeaders },
          );
          for await (const event of streamResp) {
            res.write(`event: ${event.type}\ndata: ${JSON.stringify(event)}\n\n`);
            flushRes(res);
          }
        } finally {
          clearInterval(keepalive);
          res.end();
        }
      } else {
        const msg = await anthropicClient.messages
          .stream(params as Anthropic.MessageStreamParams, { headers: clientHeaders })
          .finalMessage();
        res.json(msg);
      }

    } else if (isOpenAIModel(model)) {
      type AnthropicContent = Anthropic.ContentBlockParam;
      const openaiMessages: OpenAI.ChatCompletionMessageParam[] = [];

      if (body.system) {
        openaiMessages.push({
          role: "system",
          content: typeof body.system === "string"
            ? body.system
            : (body.system as { text: string }[]).map((b) => b.text).join("\n"),
        });
      }

      for (const msg of body.messages as Anthropic.MessageParam[]) {
        if (msg.role === "user") {
          if (typeof msg.content === "string") {
            openaiMessages.push({ role: "user", content: msg.content });
          } else {
            const toolResults: OpenAI.ChatCompletionToolMessageParam[] = [];
            let textParts = "";
            for (const block of msg.content as AnthropicContent[]) {
              if (block.type === "text") textParts += block.text;
              else if (block.type === "tool_result") {
                const tr = block as Anthropic.ToolResultBlockParam;
                toolResults.push({
                  role: "tool", tool_call_id: tr.tool_use_id,
                  content: typeof tr.content === "string" ? tr.content : JSON.stringify(tr.content),
                });
              }
            }
            if (textParts) openaiMessages.push({ role: "user", content: textParts });
            openaiMessages.push(...toolResults);
          }
        } else if (msg.role === "assistant") {
          if (typeof msg.content === "string") {
            openaiMessages.push({ role: "assistant", content: msg.content });
          } else {
            const toolCalls: OpenAI.ChatCompletionMessageToolCall[] = [];
            let textContent = "";
            for (const block of msg.content as AnthropicContent[]) {
              if (block.type === "text") textContent += block.text;
              else if (block.type === "tool_use") {
                const tu = block as Anthropic.ToolUseBlockParam;
                toolCalls.push({ id: tu.id, type: "function", function: { name: tu.name, arguments: JSON.stringify(tu.input) } });
              }
            }
            openaiMessages.push({
              role: "assistant",
              content: textContent || null,
              ...(toolCalls.length > 0 ? { tool_calls: toolCalls } : {}),
            } as OpenAI.ChatCompletionAssistantMessageParam);
          }
        }
      }

      const openaiTools = body.tools
        ? (body.tools as Anthropic.Tool[]).map((t) => ({
            type: "function" as const,
            function: { name: t.name, description: t.description, parameters: t.input_schema },
          }))
        : undefined;
      const openaiToolChoice = anthropicToolChoiceToOpenAI(body.tool_choice);
      const maxTokens = body.max_tokens ?? 8192;

      if (stream) {
        startStream(res);
        const keepalive = setInterval(() => {
          try { res.write(": keepalive\n\n"); } catch { /* ignore */ }
        }, 5000);
        req.on("close", () => clearInterval(keepalive));
        try {
          const streamResp = await openaiClient.chat.completions.create({
            model, messages: openaiMessages, stream: true, max_tokens: maxTokens,
            ...(openaiTools ? { tools: openaiTools } : {}),
            ...(openaiToolChoice ? { tool_choice: openaiToolChoice } : {}),
          } as OpenAI.ChatCompletionCreateParamsStreaming);
          for await (const chunk of streamResp) {
            res.write(`data: ${JSON.stringify(chunk)}\n\n`);
            flushRes(res);
          }
          res.write("data: [DONE]\n\n");
        } finally {
          clearInterval(keepalive);
          res.end();
        }
      } else {
        const response = await openaiClient.chat.completions.create({
          model, messages: openaiMessages, stream: false, max_tokens: maxTokens,
          ...(openaiTools ? { tools: openaiTools } : {}),
          ...(openaiToolChoice ? { tool_choice: openaiToolChoice } : {}),
        } as OpenAI.ChatCompletionCreateParamsNonStreaming);
        res.json(response);
      }

    } else {
      res.status(400).json({
        error: { message: `Model ${model} is not supported for the /v1/messages endpoint. Use /v1/chat/completions for Gemini and OpenRouter models.`, type: "invalid_request_error" },
      });
    }
  } catch (err: unknown) {
    const error = err as { status?: number; message?: string };
    if (!res.headersSent) {
      res.status(error.status ?? 500).json({
        error: { message: error.message ?? "Internal error", type: "api_error" },
      });
    }
  }
});

export default router;
