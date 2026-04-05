import { Router } from "express";
import { ALL_MODELS } from "./proxy";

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
    models: ALL_MODELS.map((m) => ({ id: m.id, provider: m.provider, available: true })),
  });
});

export default router;
