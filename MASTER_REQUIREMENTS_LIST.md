# Master Requirements List — SignalScore Platform, Features & Roadmap

**Document Owner:** SignalScore / Autonomous Systems (`autonomous-systems.io`)  
**Version:** 2.0 (December 2026)  
**Scope:** Unified **indoor and outdoor** weak-signal intelligence platform and hardware-agnostic opportunity repository spanning **SignalScore** (Indoor + Outdoor Repository & Verified Ratings), **SignalScore Home**, **SignalScore Watch**, and the **Private Network Integrator Alliance**.

---

## 1. Executive Summary & Market Shift Thesis

Macro wireless carriers are saturated and aggressively cutting capex and opex. The emerging **private network industry is 100% different**: instead of multi-million-dollar carrier RFPs, deployments happen across thousands of individual **indoor buildings, outdoor industrial yards, ports, agricultural campuses, rail corridors, mines, warehouses, and hospitals** — served by **small companies and independent solution integrators** who struggle to find where real coverage problems exist.

**Autonomous Systems (`autonomous-systems.io`)** already sells products for indoor and outdoor revenue and network assurance. SignalScore turns that domain position into a **hardware-agnostic intelligence layer**:

> **Core Thesis:** Build an open repository of **both indoor and outdoor locations where signal strength and network quality are poor**, fed by **any equipment that captures signal strength** (Xense/Now!, drive-test scanners, Android logging apps, UAV/drone RF payloads, fixed Watch/IoT probes, CPEs/gateways, and third-party RF tools) — and automatically convert weak-signal clusters into actionable private-network opportunities for small integrators.

SignalScore operates through **four mutually reinforcing pillars**:
1. **SignalScore Core Repository & Universal Ingest API (`POST /api/ingest`):** Standardized 1–100 wireless scoring across **Indoor** (building/floor/unit), **Outdoor** (lat/lng, yard, port, corridor, polygon), and **Campus** (hybrid indoor+outdoor) locations, open to any RF data source.
2. **Private Network Integrator Alliance & Auto-Opportunity Engine:** Automatically flags sites scoring below threshold (< 55) as qualified Survey / Build / Manage opportunities with recommended architecture fit (Private 5G/CBRS, Outdoor Macro Fill-In, Neutral Host DAS).
3. **SignalScore Home:** Free DIY guided placement app for 5G Home Internet gateways (monetized via white-label ISP licensing, carrier switch referrals, hardware affiliates, and installer leads).
4. **SignalScore Watch:** Low-cost plug-in hardware + $12–$15/mo monitoring service for small businesses that separates wired ISP vs. local Wi-Fi failures, sends cellular-backed outage SMS alerts, generates one-click ISP bill-credit proof, and feeds continuous indoor/outdoor carrier telemetry.

---

## 2. Master Feature Requirements Matrix

### 2.1 Core Platform — SignalScore / IndoorSignal Repository & Portal

| ID | Feature | Priority | Status | Requirements & Acceptance Criteria |
|---|---|---|---|---|
| **CORE-01** | **Unified Building Registry** | P0 (MVP) | Live in Web Prototype | One canonical record per building matched by normalized street address + geospatial coordinates; tracks Commercial vs. Residential, floors/units, carrier scores, Private 5G/CBRS score, Home 5G best-window speed, and 12-month certification validity. |
| **CORE-02** | **Standardized 1–100 Scoring Engine (v1.0)** | P0 (MVP) | Live in Web Prototype | Linear weighted formula per test point: RSRP 40% (−80 dBm = 100, −120 dBm = 0), SINR 30% (20 dB = 100, 0 dB = 0), Download Speed 30% (100 Mbps = 100, 1 Mbps = 0). Outputs building/floor average **plus** Coverage % (share of points ≥ 50) so averages cannot hide dead zones. Bands: 80–100 Excellent, 60–79 Good, 40–59 Fair, <40 Poor. |
| **CORE-03** | **Multi-Format Survey Ingestion Portal** | P0 (MVP) | Live in Web Prototype | Accept CSV/Excel exports (Xense/Now!, G-NetTrack Pro, Network Cell Info, third-party scanners) and text/PDF survey reports. Auto-detect columns (RSRP, SINR, RSRQ, DL, UL, Latency, Carrier, Floor), filter out impossible/uncalibrated values, allow manual column remapping & review before storing. |
| **CORE-04** | **Dual-Audience Report Generator** | P0 (MVP) | Live in Web Prototype | Generate both (a) **Engineering Quality Report** with customizable pass/fail thresholds (e.g., ≥95% readings at −95 dBm / 5 dB SINR), floor-by-floor heatmap, signal distribution histogram, and survey delta comparison; and (b) **Plain-Language Customer Report** (brandable by certified testers) detailing what works, what is weak, recommended fixes, and rough cost ranges. |
| **CORE-05** | **12-Month Verified Listing Badge** | P1 | Live Preview | Embeddable HTML/image widget + public verification URL for landlords and brokers on Apartments.com, Zillow, LoopNet, and leasing portals. Automatically flips to **"Expired — Retest Due"** after 12 months or upon major local RF change. |
| **CORE-06** | **Interactive Cutaway & Floor-Plan Heatmaps** | P1 | Cutaway Live / Floor Plan Next | Upload building floor plans (PNG/PDF/SVG), place geo-tagged or grid test points, render interpolated heatmaps per carrier and private network. |
| **CORE-07** | **Privacy & Sharing Visibility Controls** | P0 (MVP) | Live in Web Prototype | Three-tier per-site sharing: `Only Us` (private), `Summary` (scores + date + generic city description, street address hidden), and `Full Survey` (floor-by-floor readings with source attribution). Optional toggle to reveal building name; street address is **never** exposed to other members. |
| **CORE-08** | **Equipment Attribution & Calibration Guardrails** | P0 (MVP) | Live in Web Prototype | Every measurement stores hardware model (Xense, Android model, third-party scanner), test date, and collector ID. Prevents mixing phone readings and scanner readings without an explicit rough-comparison warning. |
| **CORE-09** | **Certified Tester & Installer Directory** | P1 | Planned | Searchable directory of SignalScore-certified testers (incentivized via opt-in data sharing) and vetted DAS / repeater / private-5G installers for buildings that score Fair or Poor. |
| **CORE-10** | **Xense & Now! Direct Integration** | P1 | Planned | One-click opt-in `"Share to SignalScore"` webhook/API export inside Autonomous Systems' Now! platform with a standardized walk-test and drive-test mode. |
| **CORE-11** | **Universal Hardware-Agnostic Ingest API (`POST /api/ingest`)** | P0 (MVP) | Live in Web Prototype | Open HTTP/JSON ingestion endpoint accepting standardized RF payloads (siteName, city, environment: Indoor/Outdoor/Campus, zoneType, lat/lng, deviceVendor, deviceModel, network, RSRP, SINR, DL/UL, latency) from **any** RF hardware — Xense, PCTEL/Rohde & Schwarz scanners, Android apps, drone payloads, Watch probes, or 5G CPEs. |
| **CORE-12** | **Outdoor & Campus Geospatial Dead-Zone Registry** | P0 (MVP) | Live in Web Prototype | Support outdoor industrial yards, ports, rail corridors, agricultural fields, and hybrid campuses with GPS coordinates, zone types, and H3 spatial clustering alongside indoor floor-by-floor building records. |
| **CORE-13** | **Automatic Weak-Signal Opportunity Engine** | P0 (MVP) | Live in Web Prototype | Whenever an ingested indoor or outdoor reading scores under 55, automatically flag a qualified private-network opportunity with recommended solution fit (Outdoor Private 5G/CBRS Macro Fill-In, Hybrid Campus CBRS, or Indoor Neutral Host DAS) for Alliance integrators. |

---

### 2.2 SignalScore Home (DIY 5G Gateway Placement)

| ID | Feature | Priority | Status | Requirements & Acceptance Criteria |
|---|---|---|---|---|
| **HOME-01** | **Guided Window-by-Window Placement Flow** | P0 (MVP) | Web Simulator Live | Step-by-step mobile/web walkthrough prompting homeowners to test each window and interior spot, recording signal + speed at each point. |
| **HOME-02** | **Direct Gateway Local-API Reader** | P1 | Planned | Auto-read RSRP/SINR/PCI/Band from local gateway status pages (T-Mobile, Verizon, AT&T FWA gateways where exposed) with graceful fallback to phone RF + speed tests. |
| **HOME-03** | **Single Best-Spot Recommendation** | P0 (MVP) | Web Simulator Live | Clear, non-technical verdict ("Put it in the upstairs east window — 212 Mbps") paired with a Before-and-After speed improvement card saved as a home SignalScore record. |
| **HOME-04** | **Fix & Hardware Recommendations** | P1 | Web Simulator Live | When all spots score <60, recommend window mounts, external directional antennas, or mesh Wi-Fi kits with affiliate links and a "Get Local Installer Help" button. |
| **HOME-05** | **Carrier Switching Intelligence** | P1 | Planned | Cross-reference address against SignalScore repository; if a competing FWA carrier measurably outperforms at that address/neighborhood, surface a referral link. |
| **HOME-06** | **White-Label ISP SDK / Web App** | P2 | Planned | Themeable white-label version for regional ISPs and wireless carriers to embed inside their customer self-install onboarding flow (reduces truck rolls & early churn). |

---

### 2.3 SignalScore Watch (Small Business 24/7 Monitoring)

| ID | Feature | Priority | Status | Requirements & Acceptance Criteria |
|---|---|---|---|---|
| **WATCH-01** | **Plug-and-Play Hardware Sensor** | P1 | Spec Defined | Deck-of-cards Linux/SBC device (Raspberry Pi CM4/Zero-class or custom ESP32/LTE-M board) with Ethernet (wired ISP test), Wi-Fi radio (local AP test), and cellular modem (carrier signal scan + out-of-band outage alerts). Local SQLite/ring buffer stores tests during outages and syncs on reconnect. |
| **WATCH-02** | **5-Minute QR Code Onboarding** | P1 | Planned | Plug into power + router, scan QR code, enter business name, ISP plan speed, monthly bill, and up to 3 SMS/email alert recipients. Zero IT expertise required. |
| **WATCH-03** | **Separate ISP vs. Wi-Fi Diagnostics** | P0 (MVP) | Live in Web Demo | Run lightweight ping/connectivity checks every 5 minutes and non-intrusive speed tests several times per hour on both wired Ethernet and local Wi-Fi so owners immediately know whether to call their ISP or reboot their Wi-Fi AP. |
| **WATCH-04** | **Out-of-Band Cellular Outage Alerts** | P0 (MVP) | Live Simulator | Send SMS/email alerts over the device's built-in cellular connection within minutes of an outage — guaranteeing delivery even when the store's internet is dead. |
| **WATCH-05** | **Paid vs. Actual Dashboard & Multi-Location View** | P0 (MVP) | Live in Web Demo | 24h / 7d / 30d speed vs. plan charts, average vs. busy-hour (11 AM–3 PM) vs. lowest-hour bars, 30-day uptime %, outage log, and single-pane status across 3+ locations. |
| **WATCH-06** | **One-Click ISP Provider Report Builder** | P0 (MVP) | Live in Web Demo | Auto-generate a dated, itemized service performance report calculating pro-rated outage credit and formatted for bill credit, technician dispatch, or ETF-free cancellation. |
| **WATCH-07** | **5G Cellular Backup Readiness & Add-On** | P1 | Live in Web Demo | Continuously rank AT&T, Verizon, and T-Mobile indoor signal at the business to recommend the best 5G failover carrier; optional $5/mo monthly backup failover check. |
| **WATCH-08** | **Downtime Cost ROI Calculator** | P0 (MVP) | Live in Web Demo | Interactive calculator estimating annual lost sales + idle staff wages vs. Watch subscription cost ($15/mo single, $12/mo for 3+ locations). |

---

### 2.4 IndoorSignal Alliance & Crowdsourced Problem Reporting

| ID | Feature | Priority | Status | Requirements & Acceptance Criteria |
|---|---|---|---|---|
| **ALLI-01** | **Opportunities Marketplace** | P0 (MVP) | Live in Web Prototype | Surface buildings needing Survey, Build (private 5G/DAS/booster), or Manage (ongoing MSP operations), filterable by member capability. Pricing and bids stay strictly outside the platform. |
| **ALLI-02** | **Privacy-First Problem Reporting** | P0 (MVP) | Live in Web Prototype | Allow residents, workers, and shoppers to report indoor dead zones without a survey. Strictly segregated from measured SignalScore ratings. Areas appear in the member feed only once **≥5 distinct reports** cluster in the same neighborhood (k-anonymity). |
| **ALLI-03** | **911 Emergency Guardrail** | P0 (MVP) | Live in Web Prototype | Selecting "Can't reach 911 reliably" immediately displays an urgent banner instructing the user to contact their carrier and building manager directly (and call 911 in an emergency). |
| **ALLI-04** | **Advocacy & Contact Consent Controls** | P0 (MVP) | Live in Web Prototype | Explicit opt-in for (1) using report on user's behalf with building owner/carrier, and (2) optional email sharing with one local member company. Street address and floor remain hidden from alliance members. |

---

### 2.5 Shared Platform, Security & Compliance Requirements

- **Role-Based Access Control (RBAC):** Distinct views and permissions for Building Owners, Property Managers, Certified Testers (Xense/scanner customers), Watch Subscribers, Homeowners, Alliance Members, and SignalScore Staff.
- **Data Ownership & Opt-In Consent:** Customers own 100% of raw survey and Watch telemetry. Sharing to SignalScore is strictly opt-in, revocable at any time, and governed by explicit data-rights attestation.
- **Editorial Independence:** Zero pay-to-play. No carrier, OEM, or landlord can pay to alter a score. Scoring methodology and version changelog are published openly.
- **Security:** TLS 1.3 in transit, AES-256 at rest, encrypted PII columns (private street addresses, contact emails), audit logging on every data export and sharing-level change.

---

## 3. Phased Product Roadmap (Q1 2027 – 2028+)

### Phase 1 — Foundation & Calibration (Q1 2027)
- Finalize brand architecture (see Section 4.1 below) and secure domain/trademarks.
- Assemble 3-carrier Android reference kit + Xense scanner + 5G FWA gateways.
- Run calibration tests across 5–10 real buildings (home, office, warehouse, apartment) to validate v1.0 scoring weights (40/30/30) and calibrate phone-to-gateway speed estimation curves.
- Finalize the JSON/CSV ingestion schema and `"Share to SignalScore"` spec with Autonomous Systems' Now! engineering team.

### Phase 2 — ERRCS-Powered Seeding & Private Portal Beta (Q2 2027)
- Piggyback SignalScore collection onto every ERRCS test and commercial cell survey visit.
- Launch production multi-tenant authentication (Clerk / SSO) and organization workspaces for the Private Survey Portal.
- Add server-side PDF report generation (branded white-label PDFs for testers) and floor-plan image upload with interactive point placement.
- Onboard 3–5 founding Alliance members (regional survey firms, DAS/private-5G builders, MSPs).

### Phase 3 — Local Public Launch & Listing Badges (Q3 2027)
- Seed 20–50 local commercial & residential buildings (free initial surveys for early property-manager partners).
- Launch public address lookup (`signalscore.io/b/<slug>`), owner "Claim this building" verification flow, and live embeddable Verified Listing Badges with 12-month auto-expiry.
- Launch Certified Tester & Installer Directory.

### Phase 4 — SignalScore Home v1 & Watch Hardware Pilot (Q4 2027)
- Release SignalScore Home PWA / mobile app (guided placement test + gateway reader + affiliate recommendations) and seed via local neighborhood groups & property managers.
- Ship 10–25 pilot SignalScore Watch hardware units to local SMBs (dental clinics, salons, retail, ShowUp/TradeDesk customers) to validate LTE-M cellular alerting, device BOM cost, and ISP bill-credit conversion rate.

### Phase 5 — Scale, White-Label & Data Licensing (2028+)
- Pitch white-label SignalScore Home to regional ISPs and fixed-wireless operators (per-seat or per-activation SaaS licensing).
- Scale Watch through ShowUp, TradeDesk, and MSP bundles ($12–$15/mo recurring revenue).
- Launch enterprise SignalScore Dataset API & GIS feeds for commercial real estate platforms, insurance/PropTech, and network operators once metro density thresholds are reached.

---

## 4. Architectural & Product Input: How to Build This App Better

Here is my candid, high-leverage input across product strategy, RF data science, UX, and engineering to turn SignalScore from a great prototype into a defensible, category-defining platform:

### 4.1 Resolve the Brand Split Early (`SignalScore` vs. `IndoorSignal`)
Right now, the attached materials split between **SignalScore** (the product brief & Watch site) and **IndoorSignal** (the B2B repository & Alliance prototypes). Running two brand names dilutes SEO, trust, and word-of-mouth.
- **Recommendation:** Standardize on **SignalScore** as the single master brand (it is sharper, instantly communicates "Carfax / Credit Score for signal," and naturally scales to **SignalScore Home**, **SignalScore Watch**, and **SignalScore Alliance**). Use "IndoorSignal" only as a descriptor ("Indoor signal repository powered by SignalScore") or pick one name cleanly before Q1 2027 domain registration.

### 4.2 Upgrade the Scoring Formula (v1.0 → v1.1) Before Publishing
The current draft formula (40% RSRP, 30% SINR, 30% Download Speed) is a strong starting point, but real-world indoor RF has three edge cases you should address early:
1. **Upload Speed & Latency Matter for Modern Work:** A conference room with 100 Mbps down, 1.5 Mbps up, and 180 ms jitter drops Zoom calls and fails POS terminals, yet would score 80+ under a download-only speed metric. **Recommendation:** Split the 30% Performance bucket into **20% Download + 5% Upload + 5% Latency/Jitter** (or apply a penalty cap when Upload < 5 Mbps or Latency > 100 ms).
2. **P10 Worst-Room Penalty:** Even with the "Coverage % ≥ 50" metric, landlords will cherry-pick the headline number. **Recommendation:** Compute the building headline score as `0.75 × Mean + 0.25 × P10 (weakest 10% of rooms)` so dead zones in garages, elevators, or back offices visibly pull down the badge score until fixed.
3. **Device Normalization Factor:** Android phones and Xense scanning receivers report RSRP with a 3–6 dB offset due to antenna gain and body loss. **Recommendation:** Store a `device_class` (`scanner`, `android_phone`, `gateway`, `watch_sensor`) and apply a documented, versioned calibration metadata tag — and display a clear **Confidence Tier** (e.g., *Verified Scanner Survey*, *Multi-Phone Walk Test*, *Continuous Watch Telemetry*).

### 4.3 Prevent Duplicate Buildings via Geospatial & Parcel Normalization
Matching buildings by raw text address fails quickly ("1200 Pacific Ave" vs. "1200 Pacific Avenue, Suite 100").
- **Recommendation:** On ingest, geocode private street addresses into a canonical **USPS/Google Place ID + rooftop lat/lng + H3 hexagonal cell** (storing the raw street address encrypted). Use H3 cells (resolution 8–9) to power the Alliance's "nearby buildings" matching and the 5-report problem-cluster k-anonymity without ever exposing exact addresses.

### 4.4 Make the Survey Portal Irresistibly Sticky for RF Engineers (The Trojan Horse)
B2B survey companies will not share data out of altruism — they will share data if the **Private Portal saves them 2–4 hours of post-processing per building**.
- **Recommendation:** Invest heavily in the portal's workflow utility:
  - Support native **iBwave / Ekahau / G-NetTrack / Xense CSV** ingestion templates out of the box.
  - Add **one-click branded PDF export** (custom tester logo, executive summary, pass/fail SLA table, floor heatmap) using server-side Puppeteer/Playwright or React-PDF.
  - Add **diff-mode ("Before vs. After")** so a network builder can upload a pre-install walk test and a post-install acceptance test and generate a single proof-of-improvement report for their client. Once they rely on SignalScore to deliver client reports, opt-in sharing to the repository becomes effortless.

### 4.5 De-Risk SignalScore Watch Hardware & Telemetry Architecture
A Raspberry Pi + cellular HAT + enclosure + SIM + data plan can easily creep past $110–$140 BOM, which makes a $15/mo price point (with hardware included) take 9–10 months just to break even on hardware.
- **Recommendation:**
  - Target an **ultra-low-BOM LTE-M / NB-IoT + Ethernet/Wi-Fi module** (or refurbished/white-label mini Linux router with USB LTE dongle) aiming for **<$45 BOM** and a **<$1.50/mo IoT SIM plan** (like Soracom, Hologram, or 1NCE) since cellular is used strictly for tiny JSON alert payloads and RSRP/SINR telemetry — never speed tests.
  - Charge a **$49 one-time hardware activation fee** (waived on annual prepay of $150/yr) to eliminate upfront cash burn and filter out low-intent trials.
  - Use **MQTT over TLS** (or lightweight batched HTTPS POST with device JWTs) so Watch devices buffer locally in SQLite during ISP outages and backfill seamlessly when Ethernet returns.

### 4.6 Turn SignalScore Home into a Local Growth Flywheel
DIY homeowners rarely search for "RSRP" — they search *"Why is my T-Mobile 5G home internet slow?"*
- **Recommendation:**
  - Build a **zero-download Web/PWA first version** of SignalScore Home that works in the phone browser (guided room checklist + WebRTC/HTTP speed tests at each window + instant shareable result card) before investing in native iOS/Android app store maintenance. (Note: iOS restricts direct cellular RSRP APIs anyway, whereas Android + local gateway web-UI scraping can provide RF metrics.)
  - Pair every Watch and Home report with a **"Check Your Building's SignalScore"** viral loop so residential users naturally seed the public lookup map.

### 4.7 Backend & Engineering Architecture Upgrades for Production
- **Object Storage for Raw Survey Files & Floor Plans:** Store uploaded CSVs, PDFs, and floor-plan images in S3-compatible App Storage (not container disk or Postgres blobs), storing only normalized metrics and object keys in PostgreSQL.
- **Async Parsing Queue:** Large walk-test CSVs (50,000–200,000 rows) should be parsed via streaming workers or background jobs with progress status rather than blocking a single HTTP request.
- **Audit Trail & Tamper-Evident Badges:** Sign every Verified Listing Badge payload (building ID, score, test date, expiry date, methodology version) with HMAC/Ed25519 so badges cannot be spoofed on third-party rental listings.

---

*Built and documented alongside the live SignalScore web platform.*
