import { Router } from "express";
import { getAllModels } from "./model-fetcher";

const router = Router();
const startTime = Date.now();
let _requestCount = 0;

export function incrementRequest() {
  _requestCount++;
}

router.get("/stats", async (_req, res) => {
  try {
    const models = await getAllModels();
    res.json({
      uptime: Math.floor((Date.now() - startTime) / 1000),
      requestCount: _requestCount,
      models: models.map((m) => ({ id: m.id, provider: m.owned_by, available: true })),
    });
  } catch {
    res.json({
      uptime: Math.floor((Date.now() - startTime) / 1000),
      requestCount: _requestCount,
      models: [],
    });
  }
});

export default router;
