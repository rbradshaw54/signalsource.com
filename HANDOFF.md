# SignalScore — Developer & AI Handoff Guide

**Project:** SignalScore (Powered by Autonomous Systems — `autonomous-systems.io`)  
**Handoff Date:** December 2026  
**Stack:** pnpm Monorepo · React 19 + Vite + Tailwind CSS v4 + Recharts · Express 5 · PostgreSQL + Drizzle ORM · OpenAPI 3.1 + Orval + Zod

---

## 1. Business Thesis & Go-To-Market ("Trojan Horse") Strategy

Before changing any code or UI, understand the commercial strategy driving every product decision:

1. **Carrier Sales vs. Private Network Sales:**
   - In traditional macro carrier sales, winning one contract yields recurring revenue for years.
   - Macro carriers are saturated and cutting capex/opex. The emerging **private network industry** happens across thousands of fragmented **indoor buildings, outdoor industrial yards, ports, agricultural campuses, rail corridors, mines, warehouses, and hospitals** — served by **small companies and independent solution integrators** who struggle to find where real coverage problems exist.
   - **Autonomous Systems (`autonomous-systems.io`)** provides **indoor and outdoor network & service assurance** (Xense / Now!). Other companies (integrators/builders) must deploy the private network *before* Autonomous Systems can attach ongoing assurance revenue.

2. **SignalScore as the "Trojan Horse" Lead-Generation Engine:**
   - SignalScore is an **open, hardware-agnostic repository of both indoor and outdoor weak-signal locations** fed by **any RF equipment** (Xense/Now!, PCTEL/Rohde & Schwarz drive-test scanners, Android logging apps, UAV/drone RF payloads, fixed Watch/IoT probes, browser perf tests, and 5G gateways).
   - It pairs that repository with free, high-utility tools (Live Browser Perf Test, Survey Portal, Engineering Report Generator, Home 5G Simulator, Watch Monitoring Demo) that attract **both end-customers with bad coverage and small integrators hunting for deals** — systematically building Autonomous Systems a **proprietary prospect list of sites and partner builders**.

---

## 2. Brand Identity & Visual Rules

- **Primary UI Chrome Palette (Matched to Autonomous Systems Datasheet):**
  - Obsidian Black (`--ink`): `#0F1115` (`hsl(220 14% 7%)`)
  - Autonomous Signal Orange (`--amber` / `--teal`): `#F47521` / `#E8650C` (`hsl(24 94% 54%)` / `hsl(24 91% 48%)`)
  - Crisp White cards (`--paper`): `#FFFFFF` on light neutral technical grid (`#F1F2F4`)
  - Hardware Steel Gray muted text & borders
- **RF Heatmaps & Score Badges (Wireless Industry Stoplight Scale):**
  - **80–100 (Excellent):** Emerald Signal Green (white text)
  - **60–79 (Good):** Lime Green (dark obsidian text)
  - **40–59 (Fair / Caution):** Stoplight Yellow / Amber (dark obsidian text)
  - **0–39 (Poor / Dead Zone):** Stoplight Crimson Red (white text)
- **Design Rule:** Keep Autonomous Black + Orange strictly on UI chrome (navigation, buttons, active tabs, dark panels) and keep the Red/Yellow/Lime/Green stoplight scale on RF cutaways, heatmaps, and score chips. No emojis in the UI.

---

## 3. Repository Structure

```text
.
├── HANDOFF.md                                  # This handoff guide
├── MASTER_REQUIREMENTS_LIST.md                 # Full v2.2 feature matrix (LIVE vs ROADMAP + Parking Lot)
├── docs/SignalScore_Master_Requirements_List.pdf  # Executive PDF (v2.2)
├── attached_assets/
│   └── Autonomous_Systems_Datasheet-Final_*.pdf   # Reference brand datasheet
├── artifacts/
│   ├── signalscore/                            # Frontend React + Vite web app (7 routes)
│   │   ├── public/images/xense.jpg             # Reference Xense hardware photo
│   │   └── src/
│   │       ├── App.tsx                         # Routes: /, /repository, /perf, /portal, /home-app, /watch, /alliance
│   │       ├── index.css                       # Autonomous Systems theme tokens & component classes
│   │       ├── lib/signal.ts                   # 1-100 scoring formula & stoplight heatmap scale
│   │       ├── components/shell.tsx            # Nav, Logo, Footer, ScoreChip, PageHead
│   │       └── pages/
│   │           ├── overview.tsx                # Hero, interactive cutaway, score calculator, Xense showcase
│   │           ├── repository.tsx              # Indoor / Outdoor / Campus weak-signal site registry
│   │           ├── perf-test.tsx               # Live 4-stage browser Perf & Workload Readiness Test
│   │           ├── portal.tsx                  # Universal Device Ingest tester, CSV/text uploader, Report Gen
│   │           ├── home-app.tsx                # SignalScore Home 5G gateway placement simulator
│   │           ├── watch.tsx                   # SignalScore Watch SMB monitoring demo & ROI calculator
│   │           └── alliance.tsx                # Integrator Opportunities Marketplace & Problem Reports
│   └── api-server/                             # Express 5 REST API
│       └── src/
│           ├── app.ts                          # Express app + /api mount
│           ├── routes/signalscore.ts           # All SignalScore, /api/ingest & /api/perf/* endpoints
│           └── seed.ts                         # PostgreSQL seed script
└── lib/
    ├── db/                                     # Drizzle ORM PostgreSQL schema (lib/db/src/schema/signalscore.ts)
    ├── api-spec/                               # OpenAPI 3.1 spec (openapi.yaml) + Orval codegen config
    ├── api-client-react/                       # Generated React Query hooks
    └── api-zod/                                # Generated Zod validation schemas
```

---

## 4. Live API Endpoints (`artifacts/api-server/src/routes/signalscore.ts`)

| Method & Path | Purpose |
|---|---|
| `GET /api/summary` | Platform KPI counts (sites, surveys, readings, opportunities, Watch locations, problem reports) |
| `GET /api/buildings` | Search & filter sites (`search`, `type`, `filter`, `environment=Indoor\|Outdoor\|Campus`) |
| `POST /api/buildings` | Create an Indoor, Outdoor, or Campus site record |
| `GET /api/buildings/:id` | Full site detail + survey history |
| `PATCH /api/buildings/:id/sharing` | Update privacy sharing tier (`private`, `summary`, `full`) and name visibility |
| `GET /api/surveys` / `POST` / `DELETE` | Stored multi-floor CSV/text survey records |
| `POST /api/ingest` | **Universal hardware-agnostic RF ingestion endpoint** — computes 1–100 score, creates/updates site, logs survey, and **auto-flags a new Alliance Opportunity whenever score < 55** |
| `GET /api/perf/ping` | Live browser latency, jitter & probe-loss endpoint (`Cache-Control: no-store`) |
| `GET /api/perf/download?bytes=...` | Non-compressible binary payload for live download & loaded-latency testing |
| `POST /api/perf/upload` | Raw binary upload sink (`express.raw`, up to 6 MB) for live uplink testing |
| `GET /api/opportunities` | Filterable Private Network Integrator opportunities (`role=all\|survey\|build\|manage`) |
| `GET /api/problem-reports/areas` & `POST /api/problem-reports` | Privacy-first crowdsourced dead-zone reports (segregated from measured scores) |
| `GET /api/watch/locations` / `events` & `POST /api/watch/locations/:id/simulate` | SignalScore Watch monitoring demo & outage/Wi-Fi simulator |
| `POST /api/inquiries` | Alliance membership & Watch trial lead capture |

---

## 5. Local Setup & Run Commands

### Prerequisites
- Node.js 22+ (developed on Node 24)
- `pnpm` 10+
- PostgreSQL 15+ (`DATABASE_URL` environment variable)

### Install, Push Schema, Seed & Run
```bash
# 1. Install dependencies
pnpm install

# 2. Configure PostgreSQL connection
export DATABASE_URL="postgres://user:password@localhost:5432/signalscore"

# 3. Push Drizzle schema to PostgreSQL
pnpm --filter @workspace/db run push

# 4. Seed initial Indoor, Outdoor & Campus sites, opportunities, Watch & survey data
npx tsx artifacts/api-server/src/seed.ts

# 5. Start API server (Terminal 1)
PORT=5000 pnpm --filter @workspace/api-server run dev

# 6. Start Frontend Vite server (Terminal 2)
PORT=5173 BASE_PATH=/ pnpm --filter @workspace/signalscore run dev
```

*(Note: Configure your reverse proxy or Vite dev proxy to forward `/api/*` to `http://localhost:5000/api/*` when running outside Replit.)*

### Regenerating API Types After OpenAPI Changes
```bash
pnpm --filter @workspace/api-spec run codegen
pnpm run typecheck
```

---

## 6. Prompt for Continuing with Another AI Coding Assistant

Copy and paste this prompt when handing the bundle to another AI developer tool:

> I am handing off the SignalScore monorepo (built for Autonomous Systems, `autonomous-systems.io`). Read `HANDOFF.md` and `MASTER_REQUIREMENTS_LIST.md` first before making any changes. Preserve the Autonomous Systems brand palette (Obsidian Black `#0F1115` + Signal Orange `#F47521`) on UI chrome and the wireless-industry stoplight scale (Red/Yellow/Lime/Green) on RF heatmaps and score badges. Keep all features aligned with our indoor + outdoor hardware-agnostic repository and Trojan Horse lead-generation strategy. Next, I want to work on: **[insert feature ID from MASTER_REQUIREMENTS_LIST.md, e.g. CORE-16 iPerf3 JSON Importer or ALLI-05 Multi-Tenant Auth]**.
