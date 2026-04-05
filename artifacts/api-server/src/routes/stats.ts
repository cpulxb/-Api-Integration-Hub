import { Router } from "express";

const router = Router();
const startTime = Date.now();
let _requestCount = 0;

export function incrementRequest() {
  _requestCount++;
}

router.get("/stats", (_req, res) => {
  res.json({
    uptime: Math.floor((Date.now() - startTime) / 1000),
    requestCount: _requestCount,
    models: [
      "gpt-5.2", "gpt-5-mini", "gpt-5-nano", "o4-mini", "o3",
      "claude-opus-4-6", "claude-sonnet-4-6", "claude-haiku-4-5",
    ].map((id) => ({ id, available: true })),
  });
});

export default router;
