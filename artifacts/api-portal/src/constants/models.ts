export const OPENAI_MODELS = [
  "gpt-5.2", "gpt-5-mini", "gpt-5-nano", "o4-mini", "o3",
] as const;

export const ANTHROPIC_MODELS = [
  "claude-opus-4-6", "claude-sonnet-4-6", "claude-haiku-4-5",
] as const;

export const GEMINI_MODELS = [
  "gemini-3.1-pro-preview",
  "gemini-3-flash-preview",
  "gemini-2.5-pro",
  "gemini-2.5-flash",
] as const;

export const OPENROUTER_MODELS = [
  "x-ai/grok-4.2",
  "x-ai/grok-3",
  "x-ai/grok-3-mini",
  "zhipu-ai/glm-5",
  "meta-llama/llama-4-maverick",
  "meta-llama/llama-4-scout",
  "deepseek/deepseek-chat",
  "deepseek/deepseek-r1",
  "mistralai/mistral-large",
  "qwen/qwen-2.5-72b-instruct",
  "microsoft/phi-4",
] as const;

export const ALL_MODELS = [
  ...OPENAI_MODELS,
  ...ANTHROPIC_MODELS,
  ...GEMINI_MODELS,
  ...OPENROUTER_MODELS,
] as const;
