import { Router, type Request, type Response } from "express";
import OpenAI from "openai";
import Anthropic from "@anthropic-ai/sdk";

const router = Router();

const openaiClient = new OpenAI({
  baseURL: process.env.AI_INTEGRATIONS_OPENAI_BASE_URL,
  apiKey: process.env.AI_INTEGRATIONS_OPENAI_API_KEY ?? "dummy",
});

const anthropicClient = new Anthropic({
  baseURL: process.env.AI_INTEGRATIONS_ANTHROPIC_BASE_URL,
  apiKey: process.env.AI_INTEGRATIONS_ANTHROPIC_API_KEY ?? "dummy",
});

const OPENAI_MODELS = [
  { id: "gpt-5.2", provider: "openai" },
  { id: "gpt-5-mini", provider: "openai" },
  { id: "gpt-5-nano", provider: "openai" },
  { id: "o4-mini", provider: "openai" },
  { id: "o3", provider: "openai" },
];

const ANTHROPIC_MODELS = [
  { id: "claude-opus-4-6", provider: "anthropic" },
  { id: "claude-sonnet-4-6", provider: "anthropic" },
  { id: "claude-haiku-4-5", provider: "anthropic" },
];

const ALL_MODELS = [...OPENAI_MODELS, ...ANTHROPIC_MODELS];

function verifyAuth(req: Request, res: Response): boolean {
  const auth = req.headers["authorization"] ?? "";
  const token = auth.startsWith("Bearer ") ? auth.slice(7) : "";
  if (!token || token !== process.env.PROXY_API_KEY) {
    res.status(401).json({ error: { message: "Invalid or missing API key", type: "invalid_request_error", code: "invalid_api_key" } });
    return false;
  }
  return true;
}

function isOpenAIModel(model: string): boolean {
  return model.startsWith("gpt-") || model.startsWith("o");
}

function isAnthropicModel(model: string): boolean {
  return model.startsWith("claude-");
}

function openaiMessagesToAnthropic(messages: OpenAI.ChatCompletionMessageParam[]): { system?: string; messages: Anthropic.MessageParam[] } {
  let system: string | undefined;
  const result: Anthropic.MessageParam[] = [];

  for (const msg of messages) {
    if (msg.role === "system") {
      system = typeof msg.content === "string" ? msg.content : JSON.stringify(msg.content);
      continue;
    }
    if (msg.role === "user") {
      result.push({ role: "user", content: typeof msg.content === "string" ? msg.content : (msg.content as string) });
    } else if (msg.role === "assistant") {
      if (msg.tool_calls && msg.tool_calls.length > 0) {
        const content: Anthropic.ContentBlock[] = [];
        if (msg.content) {
          content.push({ type: "text", text: typeof msg.content === "string" ? msg.content : JSON.stringify(msg.content) });
        }
        for (const tc of msg.tool_calls) {
          let input: Record<string, unknown> = {};
          try { input = JSON.parse(tc.function.arguments ?? "{}"); } catch { input = {}; }
          content.push({ type: "tool_use", id: tc.id, name: tc.function.name, input });
        }
        result.push({ role: "assistant", content });
      } else {
        result.push({ role: "assistant", content: typeof msg.content === "string" ? msg.content : JSON.stringify(msg.content) });
      }
    } else if (msg.role === "tool") {
      const lastMsg = result[result.length - 1];
      const toolResultBlock: Anthropic.ToolResultBlockParam = {
        type: "tool_result",
        tool_use_id: msg.tool_call_id ?? "",
        content: typeof msg.content === "string" ? msg.content : JSON.stringify(msg.content),
      };
      if (lastMsg && lastMsg.role === "user" && Array.isArray(lastMsg.content)) {
        (lastMsg.content as Anthropic.ToolResultBlockParam[]).push(toolResultBlock);
      } else {
        result.push({ role: "user", content: [toolResultBlock] });
      }
    }
  }

  return { system, messages: result };
}

function openaiToolsToAnthropic(tools: OpenAI.ChatCompletionTool[]): Anthropic.Tool[] {
  return tools.map((t) => ({
    name: t.function.name,
    description: t.function.description,
    input_schema: (t.function.parameters ?? {}) as Anthropic.Tool["input_schema"],
  }));
}

function anthropicToolChoiceToOpenAI(tc: Anthropic.MessageCreateParams["tool_choice"]): OpenAI.ChatCompletionToolChoiceOption | undefined {
  if (!tc) return undefined;
  if (tc.type === "auto") return "auto";
  if (tc.type === "any") return "required";
  if (tc.type === "tool") return { type: "function", function: { name: (tc as { type: "tool"; name: string }).name } };
  return undefined;
}

function openaiToolChoiceToAnthropic(tc: OpenAI.ChatCompletionToolChoiceOption | undefined): Anthropic.MessageCreateParams["tool_choice"] | undefined {
  if (!tc) return undefined;
  if (tc === "auto") return { type: "auto" };
  if (tc === "required") return { type: "any" };
  if (tc === "none") return undefined;
  if (typeof tc === "object" && tc.type === "function") return { type: "tool", name: tc.function.name };
  return undefined;
}

function anthropicResponseToOpenAI(msg: Anthropic.Message, model: string): OpenAI.ChatCompletion {
  const toolCalls: OpenAI.ChatCompletionMessageToolCall[] = [];
  let textContent = "";

  for (const block of msg.content) {
    if (block.type === "text") {
      textContent += block.text;
    } else if (block.type === "tool_use") {
      toolCalls.push({
        id: block.id,
        type: "function",
        function: { name: block.name, arguments: JSON.stringify(block.input) },
      });
    }
  }

  const finishReason: OpenAI.ChatCompletion.Choice["finish_reason"] =
    msg.stop_reason === "tool_use" ? "tool_calls" :
    msg.stop_reason === "end_turn" ? "stop" :
    msg.stop_reason === "max_tokens" ? "length" : "stop";

  const message: OpenAI.ChatCompletionMessage = {
    role: "assistant",
    content: textContent || null,
    refusal: null,
    ...(toolCalls.length > 0 ? { tool_calls: toolCalls } : {}),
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

router.post("/chat/completions", async (req: Request, res: Response) => {
  if (!verifyAuth(req, res)) return;

  const body = req.body as OpenAI.ChatCompletionCreateParams;
  const { model, stream } = body;

  try {
    if (isOpenAIModel(model)) {
      if (stream) {
        startStream(res);
        const keepalive = setInterval(() => { try { res.write(": keepalive\n\n"); } catch { /* ignore */ } }, 5000);
        req.on("close", () => clearInterval(keepalive));
        try {
          const streamResponse = await openaiClient.chat.completions.create({ ...body, stream: true });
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
        const response = await openaiClient.chat.completions.create({ ...body, stream: false });
        res.json(response);
      }
    } else if (isAnthropicModel(model)) {
      const { system, messages } = openaiMessagesToAnthropic(body.messages);
      const tools = body.tools ? openaiToolsToAnthropic(body.tools) : undefined;
      const toolChoice = openaiToolChoiceToAnthropic(body.tool_choice as OpenAI.ChatCompletionToolChoiceOption);
      const maxTokens = (body.max_tokens ?? (body as unknown as Record<string, unknown>).max_completion_tokens ?? 8192) as number;

      const params: Anthropic.MessageCreateParamsNonStreaming = {
        model,
        max_tokens: maxTokens,
        messages,
        ...(system ? { system } : {}),
        ...(tools ? { tools } : {}),
        ...(toolChoice ? { tool_choice: toolChoice } : {}),
      };

      if (stream) {
        startStream(res);
        const keepalive = setInterval(() => { try { res.write(": keepalive\n\n"); } catch { /* ignore */ } }, 5000);
        req.on("close", () => clearInterval(keepalive));
        try {
          const streamResp = anthropicClient.messages.stream(params as Anthropic.MessageStreamParams);
          let currentToolId = "";
          let currentToolName = "";

          for await (const event of streamResp) {
            if (event.type === "message_start") {
              const chunk: OpenAI.ChatCompletionChunk = {
                id: event.message.id,
                object: "chat.completion.chunk",
                created: Math.floor(Date.now() / 1000),
                model,
                choices: [{ index: 0, delta: { role: "assistant", content: "" }, finish_reason: null, logprobs: null }],
              };
              res.write(`data: ${JSON.stringify(chunk)}\n\n`);
            } else if (event.type === "content_block_start") {
              if (event.content_block.type === "tool_use") {
                currentToolId = event.content_block.id;
                currentToolName = event.content_block.name;
                const chunk: OpenAI.ChatCompletionChunk = {
                  id: `tool-${currentToolId}`,
                  object: "chat.completion.chunk",
                  created: Math.floor(Date.now() / 1000),
                  model,
                  choices: [{
                    index: 0,
                    delta: {
                      tool_calls: [{
                        index: event.index,
                        id: currentToolId,
                        type: "function",
                        function: { name: currentToolName, arguments: "" },
                      }],
                    },
                    finish_reason: null,
                    logprobs: null,
                  }],
                };
                res.write(`data: ${JSON.stringify(chunk)}\n\n`);
              }
            } else if (event.type === "content_block_delta") {
              if (event.delta.type === "text_delta") {
                const chunk: OpenAI.ChatCompletionChunk = {
                  id: `chunk-${Date.now()}`,
                  object: "chat.completion.chunk",
                  created: Math.floor(Date.now() / 1000),
                  model,
                  choices: [{ index: 0, delta: { content: event.delta.text }, finish_reason: null, logprobs: null }],
                };
                res.write(`data: ${JSON.stringify(chunk)}\n\n`);
              } else if (event.delta.type === "input_json_delta") {
                const chunk: OpenAI.ChatCompletionChunk = {
                  id: `tool-delta-${Date.now()}`,
                  object: "chat.completion.chunk",
                  created: Math.floor(Date.now() / 1000),
                  model,
                  choices: [{
                    index: 0,
                    delta: { tool_calls: [{ index: event.index, function: { arguments: event.delta.partial_json } }] },
                    finish_reason: null,
                    logprobs: null,
                  }],
                };
                res.write(`data: ${JSON.stringify(chunk)}\n\n`);
              }
            } else if (event.type === "message_delta") {
              const finishReason: OpenAI.ChatCompletionChunk.Choice["finish_reason"] =
                event.delta.stop_reason === "tool_use" ? "tool_calls" :
                event.delta.stop_reason === "end_turn" ? "stop" :
                event.delta.stop_reason === "max_tokens" ? "length" : "stop";
              const chunk: OpenAI.ChatCompletionChunk = {
                id: `stop-${Date.now()}`,
                object: "chat.completion.chunk",
                created: Math.floor(Date.now() / 1000),
                model,
                choices: [{ index: 0, delta: {}, finish_reason: finishReason, logprobs: null }],
              };
              res.write(`data: ${JSON.stringify(chunk)}\n\n`);
            }
            flushRes(res);
          }
          res.write("data: [DONE]\n\n");
        } finally {
          clearInterval(keepalive);
          res.end();
        }
      } else {
        const msg = await anthropicClient.messages.stream(params as Anthropic.MessageStreamParams).finalMessage();
        res.json(anthropicResponseToOpenAI(msg, model));
      }
    } else {
      res.status(400).json({ error: { message: `Unknown model: ${model}`, type: "invalid_request_error" } });
    }
  } catch (err: unknown) {
    const error = err as { status?: number; message?: string };
    if (!res.headersSent) {
      res.status(error.status ?? 500).json({ error: { message: error.message ?? "Internal error", type: "api_error" } });
    }
  }
});

router.post("/messages", async (req: Request, res: Response) => {
  if (!verifyAuth(req, res)) return;

  const body = req.body as Anthropic.MessageCreateParams & { model: string; stream?: boolean };
  const { model, stream } = body;

  try {
    if (isAnthropicModel(model)) {
      const params: Anthropic.MessageCreateParamsNonStreaming = {
        ...body,
        stream: undefined,
      } as Anthropic.MessageCreateParamsNonStreaming;

      if (stream) {
        startStream(res);
        const keepalive = setInterval(() => { try { res.write(": keepalive\n\n"); } catch { /* ignore */ } }, 5000);
        req.on("close", () => clearInterval(keepalive));
        try {
          const streamResp = anthropicClient.messages.stream(params as Anthropic.MessageStreamParams);
          for await (const event of streamResp) {
            res.write(`event: ${event.type}\ndata: ${JSON.stringify(event)}\n\n`);
            flushRes(res);
          }
        } finally {
          clearInterval(keepalive);
          res.end();
        }
      } else {
        const msg = await anthropicClient.messages.stream(params as Anthropic.MessageStreamParams).finalMessage();
        res.json(msg);
      }
    } else if (isOpenAIModel(model)) {
      type AnthropicMessage = Anthropic.MessageParam;
      type AnthropicContent = Anthropic.ContentBlockParam;

      const anthropicMessages = body.messages as AnthropicMessage[];
      const openaiMessages: OpenAI.ChatCompletionMessageParam[] = [];

      if (body.system) {
        openaiMessages.push({ role: "system", content: typeof body.system === "string" ? body.system : JSON.stringify(body.system) });
      }

      for (const msg of anthropicMessages) {
        if (msg.role === "user") {
          if (typeof msg.content === "string") {
            openaiMessages.push({ role: "user", content: msg.content });
          } else {
            const toolResults: OpenAI.ChatCompletionToolMessageParam[] = [];
            let textParts = "";
            for (const block of msg.content as AnthropicContent[]) {
              if (block.type === "text") {
                textParts += block.text;
              } else if (block.type === "tool_result") {
                const tr = block as Anthropic.ToolResultBlockParam;
                toolResults.push({
                  role: "tool",
                  tool_call_id: tr.tool_use_id,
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
              if (block.type === "text") {
                textContent += block.text;
              } else if (block.type === "tool_use") {
                const tu = block as Anthropic.ToolUseBlockParam;
                toolCalls.push({
                  id: tu.id,
                  type: "function",
                  function: { name: tu.name, arguments: JSON.stringify(tu.input) },
                });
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

      const openaiTools = body.tools ? (body.tools as Anthropic.Tool[]).map((t) => ({
        type: "function" as const,
        function: {
          name: t.name,
          description: t.description,
          parameters: t.input_schema as Record<string, unknown>,
        },
      })) : undefined;

      const openaiToolChoice = anthropicToolChoiceToOpenAI(body.tool_choice);
      const maxTokens = body.max_tokens ?? 8192;

      if (stream) {
        startStream(res);
        const keepalive = setInterval(() => { try { res.write(": keepalive\n\n"); } catch { /* ignore */ } }, 5000);
        req.on("close", () => clearInterval(keepalive));

        const msgId = `msg_${Date.now()}`;
        let inputTokens = 0;
        let outputTokens = 0;
        let toolCallIndex = 0;
        const toolCallMap: Record<number, { id: string; name: string; args: string }> = {};

        try {
          res.write(`event: message_start\ndata: ${JSON.stringify({ type: "message_start", message: { id: msgId, type: "message", role: "assistant", content: [], model, stop_reason: null, stop_sequence: null, usage: { input_tokens: 0, output_tokens: 0 } } })}\n\n`);

          const openaiStream = await openaiClient.chat.completions.create({
            model,
            messages: openaiMessages,
            max_tokens: maxTokens,
            ...(openaiTools ? { tools: openaiTools } : {}),
            ...(openaiToolChoice ? { tool_choice: openaiToolChoice } : {}),
            stream: true,
          });

          let blockIndex = 0;
          let textBlockOpen = false;
          let stopReason: string | null = null;

          for await (const chunk of openaiStream) {
            const choice = chunk.choices[0];
            if (!choice) continue;

            const delta = choice.delta;

            if (delta.content) {
              if (!textBlockOpen) {
                res.write(`event: content_block_start\ndata: ${JSON.stringify({ type: "content_block_start", index: blockIndex, content_block: { type: "text", text: "" } })}\n\n`);
                textBlockOpen = true;
              }
              res.write(`event: content_block_delta\ndata: ${JSON.stringify({ type: "content_block_delta", index: blockIndex, delta: { type: "text_delta", text: delta.content } })}\n\n`);
              outputTokens += 1;
            }

            if (delta.tool_calls) {
              if (textBlockOpen) {
                res.write(`event: content_block_stop\ndata: ${JSON.stringify({ type: "content_block_stop", index: blockIndex })}\n\n`);
                blockIndex++;
                textBlockOpen = false;
              }

              for (const tc of delta.tool_calls) {
                const idx = tc.index;
                if (!toolCallMap[idx]) {
                  toolCallMap[idx] = { id: tc.id ?? `toolu_${Date.now()}_${toolCallIndex++}`, name: tc.function?.name ?? "", args: "" };
                  res.write(`event: content_block_start\ndata: ${JSON.stringify({ type: "content_block_start", index: blockIndex + idx, content_block: { type: "tool_use", id: toolCallMap[idx].id, name: toolCallMap[idx].name, input: {} } })}\n\n`);
                }
                if (tc.function?.name) toolCallMap[idx].name = tc.function.name;
                if (tc.function?.arguments) {
                  toolCallMap[idx].args += tc.function.arguments;
                  res.write(`event: content_block_delta\ndata: ${JSON.stringify({ type: "content_block_delta", index: blockIndex + idx, delta: { type: "input_json_delta", partial_json: tc.function.arguments } })}\n\n`);
                }
              }
            }

            if (choice.finish_reason) {
              stopReason = choice.finish_reason === "tool_calls" ? "tool_use" :
                           choice.finish_reason === "length" ? "max_tokens" : "end_turn";
            }

            if (chunk.usage) {
              inputTokens = chunk.usage.prompt_tokens ?? 0;
              outputTokens = chunk.usage.completion_tokens ?? 0;
            }

            flushRes(res);
          }

          if (textBlockOpen) {
            res.write(`event: content_block_stop\ndata: ${JSON.stringify({ type: "content_block_stop", index: blockIndex })}\n\n`);
            blockIndex++;
          }

          for (const idx of Object.keys(toolCallMap)) {
            res.write(`event: content_block_stop\ndata: ${JSON.stringify({ type: "content_block_stop", index: blockIndex + Number(idx) })}\n\n`);
          }

          res.write(`event: message_delta\ndata: ${JSON.stringify({ type: "message_delta", delta: { stop_reason: stopReason, stop_sequence: null }, usage: { output_tokens: outputTokens } })}\n\n`);
          res.write(`event: message_stop\ndata: ${JSON.stringify({ type: "message_stop" })}\n\n`);
        } finally {
          clearInterval(keepalive);
          res.end();
        }
      } else {
        const response = await openaiClient.chat.completions.create({
          model,
          messages: openaiMessages,
          max_tokens: maxTokens,
          ...(openaiTools ? { tools: openaiTools } : {}),
          ...(openaiToolChoice ? { tool_choice: openaiToolChoice } : {}),
          stream: false,
        });

        const choice = response.choices[0];
        const content: Anthropic.ContentBlock[] = [];
        if (choice.message.content) {
          content.push({ type: "text", text: choice.message.content });
        }
        if (choice.message.tool_calls) {
          for (const tc of choice.message.tool_calls) {
            let input: Record<string, unknown> = {};
            try { input = JSON.parse(tc.function.arguments ?? "{}"); } catch { input = {}; }
            content.push({ type: "tool_use", id: tc.id, name: tc.function.name, input });
          }
        }

        const stopReason = choice.finish_reason === "tool_calls" ? "tool_use" :
                           choice.finish_reason === "length" ? "max_tokens" : "end_turn";

        const anthropicResponse: Anthropic.Message = {
          id: response.id,
          type: "message",
          role: "assistant",
          content,
          model,
          stop_reason: stopReason as Anthropic.Message["stop_reason"],
          stop_sequence: null,
          usage: {
            input_tokens: response.usage?.prompt_tokens ?? 0,
            output_tokens: response.usage?.completion_tokens ?? 0,
          },
        };
        res.json(anthropicResponse);
      }
    } else {
      res.status(400).json({ type: "error", error: { type: "invalid_request_error", message: `Unknown model: ${model}` } });
    }
  } catch (err: unknown) {
    const error = err as { status?: number; message?: string };
    if (!res.headersSent) {
      res.status(error.status ?? 500).json({ type: "error", error: { type: "api_error", message: error.message ?? "Internal error" } });
    }
  }
});

export default router;
