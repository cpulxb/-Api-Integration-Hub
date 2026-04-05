export interface ModelPrice {
  inputPer1M: number;
  outputPer1M: number;
}

export const MODEL_PRICING: Record<string, ModelPrice> = {
  // OpenAI
  "gpt-4.1":          { inputPer1M: 2.00,  outputPer1M: 8.00  },
  "gpt-4.1-mini":     { inputPer1M: 0.40,  outputPer1M: 1.60  },
  "gpt-4.1-nano":     { inputPer1M: 0.10,  outputPer1M: 0.40  },
  "gpt-4o":           { inputPer1M: 2.50,  outputPer1M: 10.00 },
  "gpt-4o-mini":      { inputPer1M: 0.15,  outputPer1M: 0.60  },
  "o4-mini":          { inputPer1M: 1.10,  outputPer1M: 4.40  },
  "o3":               { inputPer1M: 2.00,  outputPer1M: 8.00  },
  "o3-mini":          { inputPer1M: 1.10,  outputPer1M: 4.40  },
  // Anthropic
  "claude-3-7-sonnet-20250219":  { inputPer1M: 3.00,  outputPer1M: 15.00 },
  "claude-3-5-sonnet-20241022":  { inputPer1M: 3.00,  outputPer1M: 15.00 },
  "claude-3-5-haiku-20241022":   { inputPer1M: 0.80,  outputPer1M: 4.00  },
  "claude-3-opus-20240229":      { inputPer1M: 15.00, outputPer1M: 75.00 },
  // Gemini
  "gemini-2.5-pro-preview-05-06":   { inputPer1M: 1.25, outputPer1M: 10.00 },
  "gemini-2.5-flash-preview-05-20": { inputPer1M: 0.15, outputPer1M: 0.60  },
  "gemini-2.0-flash":               { inputPer1M: 0.10, outputPer1M: 0.40  },
  "gemini-2.0-flash-lite":          { inputPer1M: 0.075, outputPer1M: 0.30 },
  // OpenRouter
  "x-ai/grok-3":                         { inputPer1M: 3.00,  outputPer1M: 15.00 },
  "x-ai/grok-3-mini":                    { inputPer1M: 0.30,  outputPer1M: 0.50  },
  "meta-llama/llama-4-maverick":         { inputPer1M: 0.19,  outputPer1M: 0.85  },
  "meta-llama/llama-4-scout":            { inputPer1M: 0.08,  outputPer1M: 0.30  },
  "deepseek/deepseek-chat-v3-0324":      { inputPer1M: 0.14,  outputPer1M: 0.28  },
  "deepseek/deepseek-r1":                { inputPer1M: 0.55,  outputPer1M: 2.19  },
  "mistralai/mistral-large-2411":        { inputPer1M: 2.00,  outputPer1M: 6.00  },
  "qwen/qwen3-235b-a22b":               { inputPer1M: 0.35,  outputPer1M: 0.40  },
  "microsoft/phi-4-multimodal-instruct": { inputPer1M: 0.07,  outputPer1M: 0.14  },
};
