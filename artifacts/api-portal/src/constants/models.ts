export const OPENAI_MODELS = [
  "gpt-5.4", "gpt-5.3", "gpt-5.2", "o4", "o3",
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
  "x-ai/grok-4.20",
  "anthropic/claude-opus-4.6",
  "anthropic/claude-sonnet-4.6",
  "z-ai/glm-5",
  "google/gemini-3-pro-image-preview",
  "anthropic/claude-haiku-4.5",
] as const;

export const ALL_MODELS = [
  ...OPENAI_MODELS,
  ...ANTHROPIC_MODELS,
  ...GEMINI_MODELS,
  ...OPENROUTER_MODELS,
] as const;
