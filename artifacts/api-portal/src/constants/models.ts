export const OPENAI_MODELS = [
  "gpt-4.1", "gpt-4.1-mini", "gpt-4.1-nano", "gpt-4o", "gpt-4o-mini", "o4-mini", "o3", "o3-mini",
] as const;

export const ANTHROPIC_MODELS = [
  "claude-3-7-sonnet-20250219", "claude-3-5-sonnet-20241022", "claude-3-5-haiku-20241022", "claude-3-opus-20240229",
] as const;

export const GEMINI_MODELS = [
  "gemini-2.5-pro-preview-05-06",
  "gemini-2.5-flash-preview-05-20",
  "gemini-2.0-flash",
  "gemini-2.0-flash-lite",
] as const;

export const OPENROUTER_MODELS = [
  "x-ai/grok-3",
  "x-ai/grok-3-mini",
  "meta-llama/llama-4-maverick",
  "meta-llama/llama-4-scout",
  "deepseek/deepseek-chat-v3-0324",
  "deepseek/deepseek-r1",
  "mistralai/mistral-large-2411",
  "qwen/qwen3-235b-a22b",
  "microsoft/phi-4-multimodal-instruct",
] as const;

export const ALL_MODELS = [
  ...OPENAI_MODELS,
  ...ANTHROPIC_MODELS,
  ...GEMINI_MODELS,
  ...OPENROUTER_MODELS,
] as const;
