import express, { type Express } from "express";
import cors from "cors";
import pinoHttp from "pino-http";
import path from "path";
import { fileURLToPath } from "url";
import router from "./routes";
import proxyRouter from "./routes/proxy";
import { incrementRequest } from "./routes/stats";
import { logger } from "./lib/logger";

const __dirname = path.dirname(fileURLToPath(import.meta.url));

const app: Express = express();

app.use(
  pinoHttp({
    logger,
    serializers: {
      req(req) {
        return { id: req.id, method: req.method, url: req.url?.split("?")[0] };
      },
      res(res) {
        return { statusCode: res.statusCode };
      },
    },
  }),
);
app.use(cors());
app.use(express.json({ limit: "50mb" }));
app.use(express.urlencoded({ extended: true, limit: "50mb" }));

app.use("/api", router);

app.use("/v1", (req, res, next) => {
  incrementRequest();
  next();
}, proxyRouter);

const portalDist = path.resolve(__dirname, "../../api-portal/dist/public");
app.use(express.static(portalDist));
app.get("/{*path}", (_req, res, next) => {
  const indexPath = path.join(portalDist, "index.html");
  res.sendFile(indexPath, (err) => {
    if (err) next();
  });
});

export default app;
