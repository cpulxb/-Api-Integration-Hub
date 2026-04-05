export interface ModelPrice {
  inputPer1M: number;
  outputPer1M: number;
}

export const MODEL_PRICING: Record<string, ModelPrice> = {
  // OpenAI
  "gpt-5.4":          { inputPer1M: 5.00,  outputPer1M: 15.00 },
  "gpt-5.3":          { inputPer1M: 3.50,  outputPer1M: 12.00 },
  "gpt-5.2":          { inputPer1M: 2.50,  outputPer1M: 10.00 },
  "o3":               { inputPer1M: 2.00,  outputPer1M: 8.00  },
  "o4-mini":          { inputPer1M: 1.10,  outputPer1M: 4.40  },
  // Anthropic
  "claude-opus-4-6":  { inputPer1M: 15.00, outputPer1M: 75.00 },
  "claude-sonnet-4-6":{ inputPer1M: 3.00,  outputPer1M: 15.00 },
  "claude-haiku-4-5": { inputPer1M: 0.80,  outputPer1M: 4.00  },
  // Gemini
  "gemini-3.1-pro-preview": { inputPer1M: 1.25, outputPer1M: 10.00 },
  "gemini-3-flash-preview": { inputPer1M: 0.15, outputPer1M: 0.60  },
  "gemini-2.5-pro":         { inputPer1M: 1.25, outputPer1M: 10.00 },
  "gemini-2.5-flash":       { inputPer1M: 0.15, outputPer1M: 0.60  },
  // OpenRouter
  "x-ai/grok-4.2":                { inputPer1M: 5.00,  outputPer1M: 20.00 },
  "x-ai/grok-3":                  { inputPer1M: 3.00,  outputPer1M: 15.00 },
  "x-ai/grok-3-mini":             { inputPer1M: 0.30,  outputPer1M: 0.50  },
  "zhipu-ai/glm-5":               { inputPer1M: 0.50,  outputPer1M: 2.00  },
  "meta-llama/llama-4-maverick":  { inputPer1M: 0.19,  outputPer1M: 0.85  },
  "meta-llama/llama-4-scout":     { inputPer1M: 0.08,  outputPer1M: 0.30  },
  "deepseek/deepseek-chat":       { inputPer1M: 0.14,  outputPer1M: 0.28  },
  "deepseek/deepseek-r1":         { inputPer1M: 0.55,  outputPer1M: 2.19  },
  "mistralai/mistral-large":      { inputPer1M: 2.00,  outputPer1M: 6.00  },
  "qwen/qwen-2.5-72b-instruct":   { inputPer1M: 0.35,  outputPer1M: 0.40  },
  "microsoft/phi-4":              { inputPer1M: 0.07,  outputPer1M: 0.14  },
};
