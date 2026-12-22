# PROJECT_INFO.md — SignalScore Technical Architecture & Migration Reference

This document summarizes the platforms, runtimes, folder structure, environment variable names, build/run commands, and Replit-specific dependencies required to operate or migrate **SignalScore** (powered by Autonomous Systems) to a standard Linux server.

---

## 1. Platforms & Services Used

| Category | Current Service / Status | Files That Use It |
|---|---|---|
| **Hosting & Routing** | Replit path-based proxy & managed workflows (dev + static/Node production services) | `artifacts/signalscore/.replit-artifact/artifact.toml`, `artifacts/api-server/.replit-artifact/artifact.toml`, `artifacts/signalscore/vite.config.ts` |
| **Database** | Replit-managed PostgreSQL (`pg` Pool + Drizzle ORM) | `lib/db/src/index.ts`, `lib/db/drizzle.config.ts`, `lib/db/src/schema/signalscore.ts`, `artifacts/api-server/src/routes/signalscore.ts`, `artifacts/api-server/src/seed.ts` |
| **Login / Authentication** | **None yet** (public MVP; Clerk / SSO RBAC is on the Q2 2027 roadmap as `ALLI-05`) | N/A (`SESSION_SECRET` exists in workspace secrets as a template default but is not referenced by application code) |
| **Payments / Billing** | **None** | N/A |
| **File & Media Storage** | Local static assets in `public/` (`xense.jpg`) and in-browser client-side CSV/text parsing + HTML/CSV Blob downloads; no external S3/Object Storage configured yet | `artifacts/signalscore/public/images/xense.jpg`, `artifacts/signalscore/src/pages/overview.tsx`, `artifacts/signalscore/src/pages/portal.tsx` |
| **Email / SMS** | **None live** (Watch outage SMS alerts are currently simulated and logged in PostgreSQL `watch_events`; inquiries are stored in PostgreSQL `inquiries`) | `artifacts/api-server/src/routes/signalscore.ts` (`/watch/locations/:id/simulate`, `/inquiries`) |
| **Analytics & Logging** | Structured server HTTP logging via **Pino** (`pino` + `pino-http`); no third-party frontend analytics SDK installed | `artifacts/api-server/src/lib/logger.ts`, `artifacts/api-server/src/app.ts` |
| **External Fonts** | Google Fonts CSS (`Bricolage Grotesque`, `Instrument Sans`, `JetBrains Mono`) | `artifacts/signalscore/src/index.css` |
| **Source Control Integration** | GitHub connector installed at the Replit workspace level (`@replit/connectors-sdk` in root `package.json`, not imported by app runtime) | `package.json` |

---

## 2. Languages, Frameworks & Versions

### Runtimes & System Tools
- **Node.js:** `v24.24.0`
- **pnpm:** `10.34.7` (monorepo workspaces with `catalog:` protocol; `package.json` enforces `pnpm` via `preinstall`)
- **TypeScript:** `~5.9.3`
- **PostgreSQL:** `16.10` (`x86_64-pc-linux-gnu`)

### Frontend (`@workspace/signalscore`)
- **React / React DOM:** `19.1.0`
- **Vite:** `^7.3.8` (`@vitejs/plugin-react` `^5.0.4`)
- **Tailwind CSS:** `^4.1.14` (`@tailwindcss/vite` `^4.1.14`, `@tailwindcss/typography` `^0.5.15`, `tw-animate-css` `^1.4.0`)
- **Routing:** `wouter` `^3.3.5`
- **Server State / Data Fetching:** `@tanstack/react-query` `^5.90.21`
- **Charts:** `recharts` `^2.15.2`
- **UI Primitives & Icons:** Radix UI (`@radix-ui/react-*`), `lucide-react` `^0.545.0`, `framer-motion` `^12.23.24`, `class-variance-authority` `^0.7.1`, `tailwind-merge` `^3.3.1`, `clsx` `^2.1.1`
- **Forms & Validation:** `react-hook-form` `^7.55.0`, `@hookform/resolvers` `^3.10.0`, `zod` `^4.6.6`

### Backend & Shared Libraries (`@workspace/api-server`, `@workspace/db`, `@workspace/api-spec`)
- **Web Framework:** `express` `^5.3.0`, `cors` `^2.8.6`, `cookie-parser` `^1.4.7`
- **Logging:** `pino` `^9.14.0`, `pino-http` `^10.5.0`, `pino-pretty` `^13.2.0`
- **ORM & DB Driver:** `drizzle-orm` `^0.45.2`, `drizzle-kit` `^0.31.11`, `drizzle-zod` `^0.8.3`, `pg` `^8.23.1`
- **OpenAPI Codegen:** `orval` `^8.51.0` (OpenAPI 3.1 -> React Query hooks + Zod schemas)
- **Bundler / TS Runner:** `esbuild` `0.28.2`, `tsx` `^4.21.0`

---

## 3. Folder & File Structure

```text
.
├── package.json                                # Root monorepo scripts (typecheck, build) and pnpm enforcement
├── pnpm-workspace.yaml                         # Workspace packages, shared catalog versions, and platform overrides
├── tsconfig.json / tsconfig.base.json          # Shared TypeScript project references and compiler defaults
├── PROJECT_INFO.md                             # This technical architecture and migration reference
├── HANDOFF.md                                  # Developer & AI onboarding guide with business thesis and setup steps
├── MASTER_REQUIREMENTS_LIST.md                 # Product requirements matrix (v2.2: LIVE vs. ROADMAP + Parking Lot)
├── docs/
│   └── SignalScore_Master_Requirements_List.pdf  # Formatted executive PDF of Master Requirements List v2.2
├── attached_assets/
│   └── Autonomous_Systems_Datasheet-Final_*.pdf  # Autonomous Systems brand & hardware reference datasheet
├── artifacts/
│   ├── signalscore/                            # Main React + Vite web application
│   │   ├── .replit-artifact/artifact.toml      # Replit artifact routing/service config (dev port 23687, path /)
│   │   ├── package.json                        # Frontend dependencies and Vite scripts
│   │   ├── vite.config.ts                      # Vite config requiring PORT and BASE_PATH env vars
│   │   ├── public/images/xense.jpg             # Reference photo of the Autonomous Systems Xense 6-antenna unit
│   │   └── src/
│   │       ├── App.tsx                         # Top-level router (/, /repository, /perf, /portal, /home-app, /watch, /alliance)
│   │       ├── index.css                       # Autonomous Systems Obsidian Black + Signal Orange CSS theme tokens
│   │       ├── lib/signal.ts                   # 1–100 RF scoring formula and Red/Yellow/Lime/Green stoplight heatmap scale
│   │       ├── components/shell.tsx            # Sticky header, Logo SVG, Footer, PageHead, ScoreChip, skeletons
│   │       ├── components/error-boundary.tsx   # Route-level React error boundary
│   │       ├── components/ui/                  # Reusable Radix + Tailwind UI primitives (Dialog, Switch, Toast, etc.)
│   │       └── pages/
│   │           ├── overview.tsx                # Landing hero, interactive building cutaway, score calculator, Xense showcase
│   │           ├── repository.tsx              # Indoor / Outdoor / Campus weak-signal site registry & sharing controls
│   │           ├── perf-test.tsx               # Live 4-stage browser Perf & Workload Readiness Test (/perf)
│   │           ├── portal.tsx                  # Universal Device Ingest tester (/api/ingest), CSV/text uploader, report generator
│   │           ├── home-app.tsx                # SignalScore Home 5G gateway placement simulator
│   │           ├── watch.tsx                   # SignalScore Watch SMB monitoring demo, outage simulator & ROI calculator
│   │           └── alliance.tsx                # Private Network Integrator Opportunities marketplace & problem reports
│   ├── api-server/                             # Express 5 REST API server
│   │   ├── .replit-artifact/artifact.toml      # Replit service config (port 8080, path /api, healthz /api/healthz)
│   │   ├── package.json                        # API dependencies and esbuild/node scripts
│   │   ├── build.mjs                           # esbuild production bundler -> dist/index.mjs
│   │   └── src/
│   │       ├── index.ts                        # HTTP server entrypoint reading PORT
│   │       ├── app.ts                          # Express middleware (pino-http, cors, json/urlencoded) and /api router mount
│   │       ├── lib/logger.ts                   # Pino structured logger config
│   │       ├── routes/index.ts                 # Root router mounting healthz and SignalScore routes
│   │       ├── routes/health.ts                # GET /api/healthz startup/readiness check
│   │       ├── routes/signalscore.ts           # All SignalScore CRUD, POST /api/ingest, and /api/perf/* endpoints
│   │       └── seed.ts                         # PostgreSQL seed script (sites, surveys, opportunities, Watch, problem areas)
│   └── mockup-sandbox/                         # Replit-only isolated component preview sandbox (not needed in production)
└── lib/
    ├── db/                                     # Shared PostgreSQL + Drizzle ORM package (@workspace/db)
    │   ├── drizzle.config.ts                   # Drizzle Kit migration/push config (reads DATABASE_URL)
    │   └── src/
    │       ├── index.ts                        # pg Pool & Drizzle client initialization
    │       └── schema/signalscore.ts           # 9 PostgreSQL tables (buildings, building_surveys, stored_surveys, etc.)
    ├── api-spec/                               # OpenAPI 3.1 contract & Orval codegen (@workspace/api-spec)
    │   ├── openapi.yaml                        # Source-of-truth REST API specification
    │   └── orval.config.ts                     # Generates React Query hooks and Zod validators
    ├── api-client-react/                       # Generated TanStack React Query hooks (@workspace/api-client-react)
    └── api-zod/                                # Generated Zod request/response schemas (@workspace/api-zod)
```

---

## 4. Secrets & Environment Variable Names (No Values)

### Required at Runtime
- `DATABASE_URL` — PostgreSQL connection string (used by `lib/db/src/index.ts` and `lib/db/drizzle.config.ts`).
- `PORT` — TCP port for each service (strictly required by both `artifacts/api-server/src/index.ts` and `artifacts/signalscore/vite.config.ts`; either exits if unset).
- `BASE_PATH` — URL base path prefix for the Vite frontend, e.g., `/` (strictly required by `artifacts/signalscore/vite.config.ts`, exposed to client code as Vite's `import.meta.env.BASE_URL`).

### Optional / Runtime Control
- `NODE_ENV` — `"development"` or `"production"` (controls Vite dev plugins and Pino log formatting).
- `LOG_LEVEL` — Pino log level override (`"info"` default; used in `artifacts/api-server/src/lib/logger.ts`).

### Replit-Provided / Workspace Secrets (Not Required on Standard Linux)
- `REPL_ID` — Automatically injected by Replit; enables Replit dev Vite plugins when `NODE_ENV !== "production"`.
- `SESSION_SECRET` — Present in Replit workspace secrets by default, but **not currently read** by any application file.

---

## 5. Install, Build, Start Commands & Ports

### Install & Database Setup
```bash
# Install all workspace dependencies (must use pnpm)
pnpm install

# Push Drizzle schema to PostgreSQL
DATABASE_URL="postgres://..." pnpm --filter @workspace/db run push

# Seed initial Indoor/Outdoor/Campus demo data
DATABASE_URL="postgres://..." npx tsx artifacts/api-server/src/seed.ts
```

### Typecheck & Production Build
```bash
# Full monorepo TypeScript check
pnpm run typecheck

# Build API server (outputs artifacts/api-server/dist/index.mjs)
pnpm --filter @workspace/api-server run build

# Build Frontend static bundle (outputs artifacts/signalscore/dist/public/)
PORT=5173 BASE_PATH=/ pnpm --filter @workspace/signalscore run build

# Regenerate React Query + Zod packages after editing lib/api-spec/openapi.yaml
pnpm --filter @workspace/api-spec run codegen
```

### Development & Production Start Commands
- **API Server (Dev):** `PORT=8080 DATABASE_URL="..." pnpm --filter @workspace/api-server run dev`
- **API Server (Prod):** `NODE_ENV=production PORT=8080 DATABASE_URL="..." node --enable-source-maps artifacts/api-server/dist/index.mjs`
- **Frontend (Dev):** `PORT=23687 BASE_PATH=/ pnpm --filter @workspace/signalscore run dev`
- **Frontend (Prod Static Preview):** `PORT=23687 BASE_PATH=/ pnpm --filter @workspace/signalscore run serve` (or serve `artifacts/signalscore/dist/public` behind Nginx/Caddy with SPA fallback to `/index.html`).

### Listening Ports
- **API Server (`@workspace/api-server`):** Configured on port **8080** in `artifacts/api-server/.replit-artifact/artifact.toml` (binds to whatever `PORT` is set to; health endpoint at `GET /api/healthz`).
- **Web Frontend (`@workspace/signalscore`):** Configured on port **23687** in `artifacts/signalscore/.replit-artifact/artifact.toml` (binds to `0.0.0.0:$PORT`).
- **Reverse Proxy Routing:** In production on Linux, route `/api/*` to the API server (`127.0.0.1:8080`) and all other paths (`/*`) to the static frontend bundle (`artifacts/signalscore/dist/public/index.html`).

---

## 6. Replit-Specific Features & Packages to Replace on Standard Linux

| Replit-Specific Item | Where It Lives | How to Replace / Clean Up for Standard Linux |
|---|---|---|
| **Replit Vite Plugins** (`@replit/vite-plugin-runtime-error-modal`, `@replit/vite-plugin-cartographer`, `@replit/vite-plugin-dev-banner`) | `artifacts/signalscore/vite.config.ts`, `artifacts/signalscore/package.json`, `pnpm-workspace.yaml` | Remove the `runtimeErrorOverlay()` import/call and the `REPL_ID` conditional block from `vite.config.ts`, then remove the three `@replit/vite-plugin-*` packages from `package.json` and `pnpm-workspace.yaml`. |
| **Replit Connectors SDK** (`@replit/connectors-sdk`) | Root `package.json` | Unused by the SignalScore runtime; remove it from root `package.json`. |
| **Replit Path-Based Reverse Proxy & `artifact.toml`** | `artifacts/*/.replit-artifact/artifact.toml` | On standard Linux, use **Nginx** or **Caddy** to serve `artifacts/signalscore/dist/public` on `/` (with `try_files $uri /index.html;`) and reverse-proxy `/api` to `http://127.0.0.1:8080`. For local Vite dev without a proxy, add a `server.proxy: { '/api': 'http://127.0.0.1:8080' }` block in `vite.config.ts`. |
| **Replit Managed Workflows** | Replit workspace config | Replace with **systemd** units, **PM2**, or **Docker Compose** running the API Node process and PostgreSQL. |
| **Replit-Managed PostgreSQL** | `DATABASE_URL` | Point `DATABASE_URL` to a self-hosted PostgreSQL 16+ instance, AWS RDS, Neon, or Supabase. |
| **Linux x64-Only Binary Overrides in `pnpm-workspace.yaml`** | `pnpm-workspace.yaml` (lines 93–172) | If deploying on **ARM64 Linux (e.g., AWS Graviton)** or developing on **macOS / Windows**, remove the `"-" ` platform exclusion overrides for `esbuild`, `lightningcss`, `@tailwindcss/oxide`, and `rollup`, then run `pnpm install`. |
| **Replit Canvas Mockup Sandbox** | `artifacts/mockup-sandbox/` | Only used for Replit's internal visual canvas; can be deleted or omitted on a standard Linux server. |
| **Strict `PORT` & `BASE_PATH` Throws in `vite.config.ts`** | `artifacts/signalscore/vite.config.ts` | Optionally replace the hard throws with sensible defaults (`process.env.PORT ?? "5173"` and `process.env.BASE_PATH ?? "/"`) for simpler local Linux builds. |
