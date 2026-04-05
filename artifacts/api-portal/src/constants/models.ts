export const OPENAI_MODELS = ["gpt-5.2", "gpt-5-mini", "gpt-5-nano", "o4-mini", "o3"] as const;
export const ANTHROPIC_MODELS = ["claude-opus-4-6", "claude-sonnet-4-6", "claude-haiku-4-5"] as const;
export const ALL_MODELS = [...OPENAI_MODELS, ...ANTHROPIC_MODELS];
