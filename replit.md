# AI Proxy Portal

## Project Overview

A dual-compatible AI reverse proxy (OpenAI + Anthropic) using Replit AI Integrations, with a React frontend portal. No user API keys required — all AI calls go through Replit's integrated proxy.

## Architecture

pnpm monorepo. Single workflow (`artifacts/api-portal: web`) serves everything:
- Express backend (`artifacts/api-server`) built to `dist/index.mjs`
- React portal frontend (`artifacts/api-portal`) built to `dist/public/`
- Static files served from Express at root `/`

## Stack

- **Monorepo**: pnpm workspaces
- **Node.js**: 24
- **Backend**: Express 5 + TypeScript (esbuild bundle)
- **Frontend**: React 19 + Vite + Tailwind CSS v4
- **Icons**: lucide-react
- **i18n**: Custom context (zh / en, localStorage persisted)
- **Theme**: [data-theme="dark|light"] on `<html>`, localStorage persisted

## Key Routes

| Method | Path | Description |
|--------|------|-------------|
| POST | /v1/chat/completions | OpenAI-compatible chat (proxies to Anthropic if needed) |
| POST | /v1/messages | Anthropic Messages API native |
| GET | /v1/models | Combined model list |
| GET | /api/healthz | Health check |
| GET | /api/stats | Uptime, request count, model availability |

## Auth

All `/v1/*` endpoints require `Authorization: Bearer <PROXY_API_KEY>` (env secret `PROXY_API_KEY`).

## Environment Secrets

- `PROXY_API_KEY` — Bearer token for proxy auth
- `SESSION_SECRET` — Express session secret
- `AI_INTEGRATIONS_OPENAI_BASE_URL` + `AI_INTEGRATIONS_OPENAI_API_KEY` — OpenAI via Replit
- `AI_INTEGRATIONS_ANTHROPIC_BASE_URL` + `AI_INTEGRATIONS_ANTHROPIC_API_KEY` — Anthropic via Replit

## Frontend Features

- **Hero** with animated count-up stats
- **Connection Details** — base URL + auth header with copy buttons
- **API Endpoints** — method badges, compat tags, copy-able URLs
- **Model List** — OpenAI (5) + Anthropic (3) chips with hover tooltips
- **Code Examples** — tabbed curl snippets with syntax highlighting
- **API Playground** — live streaming SSE test with key/model/message inputs
- **Cost Calculator** — monthly cost estimator by model × calls × tokens
- **CherryStudio Setup Guide** — 4-step onboarding
- **Status Panel** — dropdown showing uptime, request count, model availability

## Key Files

```
artifacts/api-server/src/
  app.ts               Express app, request counting middleware
  routes/proxy.ts      Main proxy logic (OpenAI ↔ Anthropic translation)
  routes/stats.ts      /api/stats endpoint + incrementRequest()
  routes/health.ts     /api/healthz

artifacts/api-portal/src/
  App.tsx              Root component, wraps AppProvider
  index.css            All CSS (tokens, layout, components — no Tailwind utilities)
  contexts/AppContext  dark, locale, t (i18n), apiKey — all localStorage persisted
  i18n/zh.ts           Chinese translations (source of truth for I18n type)
  i18n/en.ts           English translations
  constants/models.ts  OPENAI_MODELS, ANTHROPIC_MODELS, ALL_MODELS
  constants/pricing.ts MODEL_PRICING (inputPer1M, outputPer1M)
  hooks/useCopy.ts     Copy-to-clipboard with timeout
  hooks/useInView.ts   IntersectionObserver for scroll animations
  hooks/useCountUp.ts  Animated number counter
  components/          14 components (Header, HeroSection, Logo, StatusPanel,
                        ConnectionDetails, ApiEndpoints, ModelList, CodeExamples,
                        ApiPlayground, CostCalculator, SetupGuide, Footer,
                        CopyBtn)
```

## Build Commands

```bash
# Build backend
cd artifacts/api-server && pnpm run build

# Build frontend
PORT=5173 BASE_PATH=/ CI=true pnpm --filter @workspace/api-portal run build

# Restart server (after builds)
pkill -f "dist/index.mjs" ; restart_workflow "artifacts/api-portal: web"
```
