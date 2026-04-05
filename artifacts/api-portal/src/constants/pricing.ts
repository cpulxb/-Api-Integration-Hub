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
  "o4":               { inputPer1M: 1.10,  outputPer1M: 4.40  },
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
  "x-ai/grok-4.20":                    { inputPer1M: 5.00,  outputPer1M: 20.00 },
  "anthropic/claude-opus-4.6":          { inputPer1M: 15.00, outputPer1M: 75.00 },
  "anthropic/claude-sonnet-4.6":        { inputPer1M: 3.00,  outputPer1M: 15.00 },
  "z-ai/glm-5":                        { inputPer1M: 0.50,  outputPer1M: 2.00  },
  "google/gemini-3-pro-image-preview":  { inputPer1M: 1.25,  outputPer1M: 10.00 },
  "anthropic/claude-haiku-4.5":         { inputPer1M: 0.80,  outputPer1M: 4.00  },
};
