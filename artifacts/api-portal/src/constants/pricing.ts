export interface ModelPrice {
  inputPer1M: number;
  outputPer1M: number;
}

export const MODEL_PRICING: Record<string, ModelPrice> = {
  "gpt-5.2":          { inputPer1M: 2.50,  outputPer1M: 10.00 },
  "gpt-5-mini":       { inputPer1M: 0.40,  outputPer1M: 1.60  },
  "gpt-5-nano":       { inputPer1M: 0.10,  outputPer1M: 0.40  },
  "o3":               { inputPer1M: 2.00,  outputPer1M: 8.00  },
  "o4-mini":          { inputPer1M: 1.10,  outputPer1M: 4.40  },
  "claude-opus-4-6":  { inputPer1M: 15.00, outputPer1M: 75.00 },
  "claude-sonnet-4-6":{ inputPer1M: 3.00,  outputPer1M: 15.00 },
  "claude-haiku-4-5": { inputPer1M: 0.80,  outputPer1M: 4.00  },
};
