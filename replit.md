# Workspace

## Overview

pnpm workspace monorepo using TypeScript. Each package manages its own dependencies.

## Artifacts

- `investments` (react-vite, web) — South African investment tracking dashboard. Pages: dashboard, holdings, goals, insights, research, **bot**.
- `api-server` (express) — Backend with routes for `/holdings`, `/prices`, `/portfolio/*`, `/goals`, `/insights`, `/bot/*`. Uses in-process price simulator for JSE stocks/ETFs and live market data for bot pairs.

## DB Tables

- `holdings` — user investment positions (asset_type, symbol, name, quantity, cost_basis, notes).
- `goals` — investment goals (name, target_amount, target_date).
- `bot_signals` — AI-generated trading signals (symbol, action, confidence, entry/sl/tp, reasoning, events, status).
- `bot_strategy` — strategy parameters (MA periods, RSI, risk %, fundamentals toggle).
- `bot_connections` — MT4/MT5 bridge config (platform, bridge, account, server, connected flag).

## Bot Feature

The `/bot` page in the investments frontend is a hybrid macro + technical trading bot dashboard.

### Architecture
- **Signal engine** (`api-server/src/routes/bot.ts`): MA crossover + RSI → `techScore`; Claude AI reads economic calendar → `macroScore`; combined signal `techScore*0.55 + macroScore*0.45`.
- **Live prices** (`api-server/src/lib/live-prices.ts`): 60s cached fetch from `open.er-api.com` (forex) and CoinGecko (crypto + gold via `tether-gold`). Falls back to static values on API error. Zero-delta on first load.
- **Economic calendar** (`api-server/src/lib/calendar.ts`): 12 curated ZAR-affecting recurring events (Fed, SARB, ECB, NFP, CPI, etc.).
- **Indicators** (`api-server/src/lib/indicators.ts`): `sma`, `rsi`, `stdDev`, `dailyReturns`.
- **Price history** (`api-server/src/lib/prices.ts`): synthetic mean-reverting history anchored on live price for indicator computation.

### Bot API Endpoints
- `GET  /api/bot/prices`    — live quotes for all 7 tradable pairs
- `GET  /api/bot/signals`   — stored signals
- `POST /api/bot/signals`   — generate AI signal `{ symbol, timeframe }`
- `POST /api/bot/signals/dispatch` — send signal to MT bridge (requires `connected=true`)
- `GET  /api/bot/positions`  — open positions derived from sent signals
- `GET  /api/bot/calendar`   — economic events list
- `GET  /api/bot/strategy`   — current strategy parameters
- `PUT  /api/bot/strategy`   — update strategy
- `GET  /api/bot/connection`  — bridge connection config
- `PUT  /api/bot/connection`  — update connection config
- `POST /api/bot/backtest`   — event-driven backtest `{ symbol, days }`
- `GET  /api/bot/symbols`    — tradable symbol catalog

### Tradable Pairs
USDZAR, EURZAR, GBPZAR, AUDZAR, XAUZAR (gold), BTCZAR, ETHZAR

### AI Integration
- Uses `@workspace/integrations-anthropic-ai` with `claude-haiku-4-5`.
- Falls back to deterministic macro scoring if AI call fails.

## Stack

- **Monorepo tool**: pnpm workspaces
- **Node.js version**: 24
- **Package manager**: pnpm
- **TypeScript version**: 5.9
- **API framework**: Express 5
- **Database**: PostgreSQL + Drizzle ORM
- **Validation**: Zod (`zod/v4`), `drizzle-zod`
- **API codegen**: Orval (from OpenAPI spec)
- **Build**: esbuild (CJS bundle)
- **AI**: Anthropic claude-haiku-4-5 via Replit AI integration proxy

## Key Commands

- `pnpm run typecheck` — full typecheck across all packages
- `pnpm run build` — typecheck + build all packages
- `pnpm --filter @workspace/api-spec run codegen` — regenerate API hooks and Zod schemas from OpenAPI spec
- `pnpm --filter @workspace/db run push` — push DB schema changes (dev only)
- `pnpm --filter @workspace/api-server run dev` — run API server locally

See the `pnpm-workspace` skill for workspace structure, TypeScript setup, and package details.
