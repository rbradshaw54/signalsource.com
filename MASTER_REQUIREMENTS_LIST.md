# Master Requirements List — SignalScore Platform, Features, Roadmap & Parking Lot

**Document Owner:** SignalScore / Autonomous Systems (`autonomous-systems.io`)  
**Version:** 2.2 (December 2026)  
**Scope:** Unified **indoor and outdoor** weak-signal intelligence platform, **Trojan Horse lead-generation engine**, and hardware-agnostic opportunity repository spanning **SignalScore** (Indoor + Outdoor Repository, Live Perf & iPerf3 Assurance, Verified Ratings), **SignalScore Home**, **SignalScore Watch**, and the **Private Network Integrator Alliance**.

---

## 1. Executive Summary, Market Shift & Go-To-Market "Trojan Horse" Thesis

### 1.1 The Commercial Reality: Carrier Sales vs. Private Network Sales
In traditional wireless carrier sales, winning a single macro carrier deal creates a multi-year recurring revenue stream. **The private network industry works completely differently:**
- Macro carriers are saturated and cutting capex/opex.
- Private network deployments happen across thousands of fragmented **indoor buildings, outdoor industrial yards, ports, agricultural campuses, rail corridors, mines, warehouses, and hospitals** — meaning you have to **turn over many rocks** just to uncover where real coverage failures exist.
- Crucially, **Autonomous Systems (`autonomous-systems.io`)** provides **network and service assurance** (Xense / Now!), which means **other companies (solution integrators and network builders) must design and build the private network first** before Autonomous Systems can attach ongoing assurance revenue.

### 1.2 SignalScore as the "Trojan Horse" Lead-Generation Engine
SignalScore solves both sides of that commercial equation at once. Beyond being an independent RF and performance repository, **SignalScore is intentionally designed as a "Trojan Horse" set of free, high-utility tools and an open data repository that generates a proprietary prospect list for Autonomous Systems**:

> **Core Thesis & Trojan Horse Strategy:** Offer an open, hardware-agnostic repository of **both indoor and outdoor weak-signal locations** paired with irresistible utility tools (Live Browser Perf Test, Survey Portal, Engineering Report Generator, iPerf3 Private 5G Acceptance tools, Home 5G, and Watch). End-customers with poor coverage come in to test and diagnose their sites; small solution integrators come in to save hours on reporting and discover buildable deals. In the process, SignalScore continuously builds Autonomous Systems a **qualified list of both end-customer prospects and partner network builders** — creating a repeatable pipeline where builders deploy the private network and Autonomous Systems provides the ongoing network and service assurance.

SignalScore operates through **four mutually reinforcing pillars**:
1. **SignalScore Core Repository, Live Perf Test & Universal Ingest API (`POST /api/ingest`):** Standardized 1–100 wireless scoring and active browser performance testing across **Indoor** (building/floor/unit), **Outdoor** (lat/lng, yard, port, corridor), and **Campus** (hybrid indoor+outdoor) locations, open to any RF data source.
2. **Private Network Integrator Alliance & Auto-Opportunity Engine:** Automatically flags sites scoring below threshold (< 55) as qualified Survey / Build / Manage opportunities with recommended architecture fit (Private 5G/CBRS, Outdoor Macro Fill-In, Neutral Host DAS).
3. **SignalScore Home:** Free DIY guided placement app for 5G Home Internet gateways (monetized via white-label ISP licensing, carrier switch referrals, hardware affiliates, and installer leads).
4. **SignalScore Watch:** Low-cost plug-in hardware + $12–$15/mo monitoring service for small businesses that separates wired ISP vs. local Wi-Fi failures, sends cellular-backed outage SMS alerts, generates one-click ISP bill-credit proof, and feeds continuous indoor/outdoor carrier telemetry.

---

## 2. Master Feature Requirements Matrix (Live vs. Roadmap)

### Status Legend
- **LIVE** — Built, wired to live PostgreSQL/API backend, and running in the SignalScore web application today.
- **LIVE (Interactive Simulator / Demo)** — Interactive web experience live in the app using realistic demo/simulated hardware telemetry; physical hardware or external device integration is on the roadmap.
- **ROADMAP** — Committed for upcoming phased delivery (Q1 2027 – 2028+).
- **PARKING LOT** — High-potential new ideas captured for future evaluation (see Section 5).

---

### 2.1 Core Platform — SignalScore Repository, Live Perf & Universal Ingest

| ID | Feature | Priority | Status | Requirements & Acceptance Criteria |
|---|---|---|---|---|
| **CORE-01** | **Unified Building & Site Registry** | P0 (MVP) | **LIVE** | One canonical record per site matched by name/city/coordinates; tracks Commercial vs. Residential, Indoor/Outdoor/Campus environment, zone type, carrier scores, Private 5G/CBRS score, Home 5G best-window speed, and 12-month certification validity. |
| **CORE-02** | **Standardized 1–100 Scoring Engine (v1.0)** | P0 (MVP) | **LIVE** | Weighted formula per test point: RSRP 40% (−80 dBm = 100, −120 dBm = 0), SINR 30% (20 dB = 100, 0 dB = 0), Download Speed 30% (100 Mbps = 100, 1 Mbps = 0). Outputs site average **plus** Coverage % (share of points ≥ 50). Bands: 80–100 Excellent, 60–79 Good, 40–59 Fair, <40 Poor. |
| **CORE-03** | **Multi-Format Survey Ingestion Portal** | P0 (MVP) | **LIVE** | Accept CSV/text exports (Xense/Now!, G-NetTrack Pro, third-party scanners) and written survey reports. Auto-detect columns (RSRP, SINR, RSRQ, DL, UL, Latency, Carrier, Floor), allow inline editing & review before saving to PostgreSQL. |
| **CORE-04** | **Dual-Audience Report Generator** | P0 (MVP) | **LIVE** | Generate engineering pass/fail reports with customizable RSRP/SINR/% targets, floor-by-floor score heatmap, RSRP distribution histogram, plain-language summary copy, and downloadable HTML & CSV exports. |
| **CORE-05** | **12-Month Verified Listing Badge** | P1 | **LIVE (Preview) / ROADMAP (Embed)** | Badge preview live on Overview. Roadmap (Q3 2027): live embeddable HTML/SVG widget + public verification URL (`/b/<slug>`) for leasing portals with automatic 12-month expiry. |
| **CORE-06** | **Interactive Cutaway & Floor-Plan Heatmaps** | P1 | **LIVE (Cutaway) / ROADMAP (Floor Plans)** | Interactive multi-floor SVG cutaway live on Overview. Roadmap (Q2 2027): upload building floor plans (PNG/PDF/SVG), place geo-tagged or grid test points, and render interpolated heatmaps per carrier. |
| **CORE-07** | **Privacy & Sharing Visibility Controls** | P0 (MVP) | **LIVE** | Three-tier per-site sharing persisted in PostgreSQL: `Private` (Only Us), `Summary` (scores + date + city description), and `Full` (floor-by-floor readings). Optional toggle to show/hide building name; street addresses are never published. |
| **CORE-08** | **Equipment Attribution & Calibration Guardrails** | P0 (MVP) | **LIVE** | Every measurement stores hardware vendor, device model (Xense, PCTEL scanner, drone payload, Android phone, browser probe), and test date so phone readings and scanner readings stay clearly attributed. |
| **CORE-09** | **Certified Tester & Installer Directory** | P1 | **ROADMAP (Q3 2027)** | Searchable directory of SignalScore-certified testers (incentivized via opt-in data sharing) and vetted DAS / repeater / private-5G installers for sites scoring Fair or Poor. |
| **CORE-10** | **Xense & Now! Direct Integration** | P1 | **ROADMAP (Q1–Q2 2027)** | One-click opt-in `"Share to SignalScore"` webhook/API export inside Autonomous Systems' Now! platform with standardized indoor walk-test and outdoor drive-test modes. |
| **CORE-11** | **Universal Hardware-Agnostic Ingest API (`POST /api/ingest`)** | P0 (MVP) | **LIVE** | Open HTTP/JSON ingestion endpoint accepting standardized RF & performance payloads from **any** RF hardware — Xense, drive-test scanners, Android apps, UAV/drone payloads, fixed Watch probes, browser probes, or 5G CPEs — with interactive preset tester in Survey Portal. |
| **CORE-12** | **Outdoor & Campus Geospatial Dead-Zone Registry** | P0 (MVP) | **LIVE** | Full support for Outdoor industrial yards, ports, rail corridors, agricultural fields, and hybrid Campuses with Indoor/Outdoor/Campus filters, zone types, and GPS coordinates alongside indoor building records. |
| **CORE-13** | **Automatic Weak-Signal Opportunity Engine** | P0 (MVP) | **LIVE** | Whenever an ingested indoor or outdoor reading scores under 55, automatically flags a qualified private-network opportunity in the Alliance marketplace with recommended solution fit (Outdoor Private 5G/CBRS Macro Fill-In, Hybrid Campus CBRS, or Indoor Neutral Host DAS). |
| **CORE-14** | **Live Browser Performance & Workload Readiness Test (`/perf`)** | P0 (MVP) | **LIVE** | Real 4-stage browser assurance test backed by `/api/perf/ping`, `/api/perf/download`, and `/api/perf/upload`. Measures Download Mbps, Upload Mbps, Idle Latency, Loaded Latency / Bufferbloat (+ms), Jitter, and Probe Loss %; outputs plain-English Pass/Marginal/Fail verdicts for **Voice & POS**, **HD Video Calls**, and **Industrial IoT / Camera Uplink** with one-click logging to `POST /api/ingest`. |
| **CORE-15** | **Autonomous Systems Brand Design System** | P0 (MVP) | **LIVE** | Unified site-wide visual identity matching the Autonomous Systems datasheet palette: Obsidian Black (`#0F1115`), Autonomous Signal Orange (`#F47521` / `#E8650C`), Steel Gray, and Crisp White surfaces across UI chrome, paired with wireless-industry stoplight (Red/Yellow/Lime/Green) heatmaps and score badges. |
| **CORE-16** | **iPerf3 JSON Importer & Standardized Field Test Profiles** | P1 | **ROADMAP (Q1–Q2 2027)** | Ingest `iperf3 -J` TCP, UDP (`-u`), and bidirectional (`--bidir`) test outputs from Xense, Watch, and Android field kits synchronized with RF readings (RSRP/SINR/PCI/Band) to capture true UDP packet loss, out-of-order packets, RFC-3550 jitter, and industrial uplink stress. |
| **CORE-17** | **On-Premise Private 5G iPerf3 Target Container** | P1 | **ROADMAP (Q2 2027)** | Lightweight Docker container (`signalscore-iperf-target`) deployed inside a customer's Private 5G / CBRS LAN/MEC core so integrators test pure private-radio performance isolated from WAN/internet backhaul — impossible with public tools like Ookla. |
| **CORE-18** | **Regional Edge Perf Nodes, M-Lab NDT7 & Verification Tiers** | P1 | **ROADMAP (Q3 2027)** | Deploy 4–6 low-cost regional HTTP/iPerf3 test nodes (behind token auth) plus optional M-Lab NDT7 federation with automatic nearest-node selection. Display clear Verification Confidence Tiers: **Tier 1 (Calibrated RF + iPerf3)**, **Tier 2 (Continuous Watch Telemetry)**, and **Tier 3 (Browser Perf Lead)**. |
| **CORE-19** | **Before-vs.-After Private 5G Acceptance Comparison** | P1 | **ROADMAP (Q2 2027)** | Side-by-side comparison of pre-install Macro Carrier (RF + iPerf3) vs. post-install Private 5G / CBRS (RF + iPerf3) on the exact same floor or outdoor yard, generating a one-click client SLA sign-off report that naturally transitions into ongoing Autonomous Systems assurance. |
| **CORE-20** | **Trojan Horse Lead-Gen & Prospect Pipeline Capture** | P0 (GTM) | **LIVE (Partial) / ROADMAP (Q2 2027)** | Capture inbound end-customer prospects (via `/perf`, Problem Reports, Watch trials) and partner integrator prospects (via Survey Portal, Alliance inquiries, and `/api/ingest` feeds) into a structured prospect database with CRM export (HubSpot/Salesforce/CSV) for Autonomous Systems' assurance sales motion. |

---

### 2.2 SignalScore Home (DIY 5G Gateway Placement)

| ID | Feature | Priority | Status | Requirements & Acceptance Criteria |
|---|---|---|---|---|
| **HOME-01** | **Guided Window-by-Window Placement Flow** | P0 (MVP) | **LIVE (Interactive Simulator)** | Interactive house cutaway simulator showing real-time speed deltas across rooms/windows. Roadmap (Q4 2027): mobile PWA guided walk-around flow with live browser perf sampling at each window. |
| **HOME-02** | **Direct Gateway Local-API Reader** | P1 | **ROADMAP (Q4 2027)** | Auto-read RSRP/SINR/PCI/Band from local FWA gateway status pages (T-Mobile, Verizon, AT&T where exposed) with graceful fallback to phone RF + browser perf tests. |
| **HOME-03** | **Single Best-Spot Recommendation** | P0 (MVP) | **LIVE (Interactive Simulator)** | Clear, non-technical verdict ("Put it in the upstairs east window — 212 Mbps") paired with a Before-and-After speed improvement comparison card. |
| **HOME-04** | **Fix & Hardware Recommendations** | P1 | **LIVE (Interactive Simulator)** | When spots score low, recommends window mounts, external directional antennas, or mesh Wi-Fi kits with price points and installer referrals. |
| **HOME-05** | **Carrier Switching Intelligence** | P1 | **ROADMAP (Q4 2027)** | Cross-reference address against SignalScore repository; if a competing FWA carrier measurably outperforms at that location, surface a referral link. |
| **HOME-06** | **White-Label ISP SDK / Web App** | P2 | **ROADMAP (2028+)** | Themeable white-label version for regional ISPs and wireless carriers to embed inside customer self-install onboarding flows to cut truck rolls and early churn. |

---

### 2.3 SignalScore Watch (Small Business 24/7 Monitoring)

| ID | Feature | Priority | Status | Requirements & Acceptance Criteria |
|---|---|---|---|---|
| **WATCH-01** | **Plug-and-Play Hardware Sensor** | P1 | **ROADMAP (Q4 2027 Pilot)** | Deck-of-cards Linux/SBC or LTE-M/Ethernet/Wi-Fi sensor (<$45 target BOM) with Ethernet (wired ISP test), Wi-Fi radio (local AP test), and cellular modem (carrier scan + out-of-band SMS outage alerts). Local ring buffer syncs on reconnect. |
| **WATCH-02** | **5-Minute QR Code Onboarding** | P1 | **ROADMAP (Q4 2027 Pilot)** | Plug into power + router, scan QR code, enter business name, ISP plan speed, monthly bill, and up to 3 SMS/email alert recipients. Zero IT expertise required. |
| **WATCH-03** | **Separate ISP vs. Wi-Fi Diagnostics** | P0 (MVP) | **LIVE (Interactive Demo)** | Live interactive dashboard & event simulator distinguishing wired ISP outages from local Wi-Fi AP bottlenecks. Hardware agent telemetry ships in Q4 2027 pilot. |
| **WATCH-04** | **Out-of-Band Cellular Outage Alerts** | P0 (MVP) | **LIVE (Interactive Simulator)** | Live outage/slow-Wi-Fi/restore simulation persisted to PostgreSQL event log. Live LTE-M SMS delivery via cellular IoT SIM ships with Watch hardware pilot. |
| **WATCH-05** | **Paid vs. Actual Dashboard & Multi-Location View** | P0 (MVP) | **LIVE (Interactive Demo)** | 24h speed vs. plan area chart, paid vs. delivered comparison bars, 30-day uptime %, outage counts, and multi-location switching backed by PostgreSQL. |
| **WATCH-06** | **One-Click ISP Provider Report Builder** | P0 (MVP) | **LIVE (Interactive Demo)** | Generates a dated, itemized outage & speed report formatted for ISP bill credit, technician dispatch, or ETF-free cancellation. |
| **WATCH-07** | **5G Cellular Backup Readiness & Add-On** | P1 | **LIVE (Interactive Demo)** | Ranks AT&T, Verizon, and T-Mobile indoor signal at the business to recommend the best 5G failover carrier; optional $5/mo failover verification check. |
| **WATCH-08** | **Downtime Cost ROI Calculator** | P0 (MVP) | **LIVE** | Interactive calculator estimating annual lost sales + idle staff wages vs. Watch subscription cost ($15/mo single, $12/mo for 3+ locations). |

---

### 2.4 Private Network Integrator Alliance & Crowdsourced Problem Reporting

| ID | Feature | Priority | Status | Requirements & Acceptance Criteria |
|---|---|---|---|---|
| **ALLI-01** | **Opportunities Marketplace** | P0 (MVP) | **LIVE** | Surfaces indoor, outdoor, and campus sites needing Survey, Build (private 5G/CBRS/DAS), or Manage operations, filterable by capability, with recommended solution tags. Auto-populated when `POST /api/ingest` receives scores < 55. |
| **ALLI-02** | **Privacy-First Problem Reporting** | P0 (MVP) | **LIVE** | Allows residents, workers, and facility staff to report dead zones without a survey. Strictly segregated from measured SignalScore ratings; persisted in PostgreSQL with k-anonymity area clustering (5+ reports to publish). |
| **ALLI-03** | **911 Emergency Guardrail** | P0 (MVP) | **LIVE** | Selecting "Can't reach 911 reliably" immediately displays an urgent warning banner instructing the user to contact their carrier and building manager directly (and dial 911 in an emergency). |
| **ALLI-04** | **Advocacy & Contact Consent Controls** | P0 (MVP) | **LIVE** | Explicit opt-in checkboxes for (1) area advocacy with building owners/carriers, and (2) optional email sharing with one local integrator. Street address and floor remain hidden. |
| **ALLI-05** | **Multi-Tenant Auth, RBAC & Integrator Workspaces** | P0 (Prod) | **ROADMAP (Q2 2027)** | Production authentication (Clerk / SSO) with distinct permissions for Building Owners, Certified Testers, Watch Subscribers, Alliance Integrators, and Autonomous Systems Staff. |

---

### 2.5 Shared Platform, Security & Compliance Requirements

- **Role-Based Access Control (RBAC):** Distinct workspaces and permissions for Building Owners, Property Managers, Certified Testers (Xense/scanner customers), Watch Subscribers, Homeowners, Alliance Members, and SignalScore Staff *(ROADMAP — Q2 2027)*.
- **Data Ownership & Opt-In Consent:** Customers own 100% of raw survey and Watch telemetry. Sharing to SignalScore is strictly opt-in, revocable at any time, and governed by explicit data-rights attestation.
- **Editorial Independence:** Zero pay-to-play. No carrier, OEM, or landlord can pay to alter a score. Scoring methodology and version changelog are published openly.
- **Security:** TLS 1.3 in transit, AES-256 at rest, encrypted PII columns (private street addresses, contact emails), audit logging on every data export and sharing-level change *(ROADMAP — Q2 2027)*.

---

## 3. Phased Product Roadmap (Q1 2027 – 2028+)

### Phase 1 — Foundation, Calibration & Now! Ingest Spec (Q1 2027)
- Finalize single master brand (`SignalScore` by Autonomous Systems) and secure domains/trademarks.
- Assemble 3-carrier Android reference kit + Xense sensor + 5G FWA gateways.
- Run calibration tests across 5–10 real indoor and outdoor sites (office, warehouse, outdoor yard, apartment) to validate v1.1 scoring weights (adding upload & loaded-latency penalties) and device-class offsets.
- Finalize `"Share to SignalScore"` webhook spec inside Autonomous Systems' Now! platform targeting `POST /api/ingest`.

### Phase 2 — ERRCS-Powered Seeding, Auth & Floor-Plan Portal (Q2 2027)
- Piggyback SignalScore collection onto every ERRCS test, commercial cell survey, and outdoor industrial site visit.
- Launch production multi-tenant authentication (Clerk / SSO) and organization workspaces (`ALLI-05`).
- Add server-side branded PDF report generation for certified testers and floor-plan image upload with interactive point placement (`CORE-06`).
- Onboard 3–5 founding Alliance integrators (regional survey firms, Private 5G/CBRS builders, MSPs).

### Phase 3 — Local Public Launch, Listing Badges & Directory (Q3 2027)
- Seed 20–50 local indoor buildings and outdoor industrial zones.
- Launch public lookup URLs (`signalscore.io/b/<slug>`), owner "Claim this site" verification flow, and embeddable Verified Listing Badges with 12-month auto-expiry (`CORE-05`).
- Launch Certified Tester & Installer Directory (`CORE-09`).

### Phase 4 — SignalScore Home PWA & Watch Hardware Pilot (Q4 2027)
- Release SignalScore Home mobile PWA with live browser perf testing, local FWA gateway API reader (`HOME-02`), and carrier-switching recommendations (`HOME-05`).
- Ship 10–25 pilot SignalScore Watch hardware units (`WATCH-01` / `WATCH-02`) to local SMBs to validate LTE-M cellular alerting, <$45 BOM cost, and ISP bill-credit conversion rate.

### Phase 5 — Scale, White-Label & Enterprise Data Licensing (2028+)
- Pitch white-label SignalScore Home (`HOME-06`) to regional ISPs and fixed-wireless operators.
- Scale Watch through partner MSP bundles ($12–$15/mo recurring revenue).
- Launch enterprise SignalScore Dataset API & GIS feeds for commercial real estate, PropTech, municipalities, and private-network OEMs.

---

## 4. Architectural & Product Input (Key Design Principles)

1. **Single Master Brand:** Standardize on **SignalScore** powered by **Autonomous Systems** across all four pillars (Repository, Perf Test, Home, Watch, Alliance) using the unified Obsidian Black + Signal Orange palette.
2. **Scoring Formula v1.1 Upgrade:** Pair RF metrics (RSRP/SINR) with **Upload Speed + Loaded Latency (Bufferbloat)** penalties and a **P10 Worst-Room / Worst-Zone** weight (`0.75 × Mean + 0.25 × P10`) so dead zones cannot hide behind site averages.
3. **Geospatial & Parcel Normalization:** Normalize private street addresses to canonical rooftop lat/lng + **H3 hexagonal cells** on ingest to prevent duplicate sites and power k-anonymity neighborhood clustering.
4. **Make the Portal Irresistibly Sticky for RF Engineers:** Save field engineers 2–4 hours per job via native multi-vendor CSV ingestion, branded PDF exports, and automated pass/fail compliance tables so opt-in repository sharing becomes effortless.
5. **De-Risk Watch Hardware Economics:** Target a **<$45 BOM** LTE-M + Ethernet/Wi-Fi unit with a **<$1.50/mo IoT SIM** (Soracom/1NCE) and a $49 activation fee (waived on annual prepay) to avoid upfront cash burn.
6. **Production Storage & Async Parsing:** Store raw CSVs and floor-plan images in Object Storage (App Storage), parse 50k+ row walk-test files asynchronously, and cryptographically sign Verified Listing Badges (HMAC/Ed25519).

---

## 5. Parking Lot — New Ideas & Future Exploration

*Ideas captured here are intentionally **uncommitted** — they sit outside the current Q1–Q4 2027 roadmap until validated by customer demand, integrator pull, or strategic partnerships.*

| ID | Idea | Value Proposition / Why It's Interesting | Trigger to Promote to Roadmap |
|---|---|---|---|
| **PARK-01** | **UAV / Drone & Drive-Test KML/GPX Path Importer** | Import geo-stamped KML, GPX, or GeoJSON RF flight/drive logs and render interactive 2D/3D outdoor heat trails across ports, solar farms, rail corridors, and mines. | Promote when outdoor industrial/ag integrators begin uploading bulk GPS-tracked drive or drone logs. |
| **PARK-02** | **Automated Opportunity Lead Routing & CRM Webhooks** | Push newly auto-flagged weak-signal opportunities (score < 55) directly into Alliance integrators' HubSpot, Salesforce, Slack, or email filtered by county, environment (Indoor/Outdoor), and capability. | Promote once 10+ active Alliance integrators subscribe to regional opportunity alerts. |
| **PARK-03** | **FCC Broadband Data Collection (BDC) Challenge Export** | Package verified outdoor/indoor weak-signal + perf evidence into structured challenge/grant-ready exports for rural municipalities, industrial parks, and broadband funding applicants. | Promote if municipal or rural broadband customers request formal regulatory evidence packages. |
| **PARK-04** | **AI Floor-Plan Wall-Attenuation & Dead-Zone Estimator** | Allow users to upload a PNG/PDF architectural floor plan and automatically detect concrete cores, elevator shafts, and low-E glass to suggest optimal walk-test points or Private 5G AP placement. | Promote after `CORE-06` manual floor-plan upload gains steady weekly usage. |
| **PARK-05** | **Multi-Tenant White-Label Integrator Portals** | Let small solution integrators host a branded `portal.integratorname.com` workspace backed by SignalScore's ingestion, perf test, and reporting engine for a monthly SaaS fee. | Promote if integrators ask to white-label the Survey Portal and `/perf` test as a client-facing lead-gen tool. |
| **PARK-06** | **Public Embeddable Dead-Zone Map & Scorecard Widget** | Interactive regional map widget showing anonymized indoor/outdoor signal grades for commercial real estate listings, chambers of commerce, and economic development portals. | Promote once metro site density exceeds 50+ verified sites in a target city. |
| **PARK-07** | **Enterprise Carrier SLA & Municipal Procurement Benchmark Feed** | Anonymized longitudinal dataset comparing carrier performance inside hospitals, schools, and logistics hubs to support enterprise RFP scoring and carrier renegotiation. | Promote in 2028+ once multi-quarter longitudinal telemetry is established across multiple metros. |

---

*Built and documented alongside the live SignalScore platform (`autonomous-systems.io`).*
