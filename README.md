# SENTINEL — Vulnerability Intelligence & Asset Risk Prioritisation Platform

> **Built SENTINEL, a full-stack vulnerability intelligence platform that correlates authorised asset inventories with CVE and Known Exploited Vulnerabilities data to prioritise remediation actions using an explainable, evidence-backed risk scoring engine.**

[![TypeScript](https://img.shields.io/badge/TypeScript-5.3-3178C6?style=flat-square&logo=typescript)](https://typescriptlang.org)
[![React](https://img.shields.io/badge/React-18-61DAFB?style=flat-square&logo=react)](https://reactjs.org)
[![Node.js](https://img.shields.io/badge/Node.js-20-339933?style=flat-square&logo=nodedotjs)](https://nodejs.org)
[![Prisma](https://img.shields.io/badge/Prisma-5-2D3748?style=flat-square&logo=prisma)](https://prisma.io)
[![License](https://img.shields.io/badge/License-MIT-green?style=flat-square)](#)

---

## Overview

SENTINEL is a **full-stack vulnerability intelligence platform** built as a final-year Cybersecurity BSc portfolio project. It allows authorised security analysts to:

1. **Maintain an asset inventory** — manually or via CSV upload
2. **Correlate assets with real CVE data** — sourced from the NVD and CISA Known Exploited Vulnerabilities (KEV) catalogue
3. **Calculate explainable risk scores** — using a documented, weighted formula
4. **Prioritise remediation** — P1 / P2 / P3 actions ordered by risk
5. **Generate print-ready reports** — with full citations, methodology, and limitations

**What SENTINEL is not:** It does not perform active scanning, penetration testing, or network reconnaissance of any kind. All analysis is based solely on information provided by the authorised user.

---

## Screenshots

> _Add screenshots here after first run. Suggested shots:_
> - Dashboard with charts and posture score
> - Findings table with filter controls
> - Finding detail page showing risk score breakdown bars
> - Remediation board ordered P1/P2/P3
> - Generated PDF report

---

## Architecture

```mermaid
graph TD
    subgraph Frontend ["Frontend (React + TypeScript + Vite)"]
        UI[React Pages]
        CTX[AuthContext]
        API_CLIENT[API Client]
    end

    subgraph Backend ["Backend (Node.js + Express + TypeScript)"]
        AUTH[Auth Module\nJWT + bcrypt]
        ASSETS[Assets Module\nCSV Import]
        VULNS[Vulns Module]
        FINDINGS[Findings Module\nRisk Engine]
        REPORTS[Reports Module\nHTML Generation]
        MW[Middleware\nHelmet · CORS · Rate Limit · Zod]
    end

    subgraph Data ["Data Layer"]
        PRISMA[Prisma ORM]
        SQLITE[(SQLite)]
        DEMO[Demo Seed Data\n8 real CVEs · 6 assets]
    end

    subgraph External ["External APIs (optional)"]
        NVD[NVD CVE 2.0 API]
        CISA[CISA KEV Catalogue]
    end

    UI --> API_CLIENT
    API_CLIENT -->|JWT Bearer| MW
    MW --> AUTH
    MW --> ASSETS
    MW --> VULNS
    MW --> FINDINGS
    MW --> REPORTS
    FINDINGS -->|Risk Formula| RISK_ENGINE[Risk Engine\nDocumented 0–100 Score]
    ASSETS --> PRISMA
    VULNS --> PRISMA
    FINDINGS --> PRISMA
    PRISMA --> SQLITE
    PRISMA --> DEMO
    VULNS -->|API key required| NVD
    VULNS -->|Cached 6h| CISA
```

---

## Feature List

### Authentication
- Register, login, logout with JWT
- bcrypt password hashing (12 rounds)
- Generic auth error messages (no email enumeration)
- Rate limiting: 10 login attempts per 15 minutes per IP
- Protected dashboard routes

### Asset Inventory
- Manual asset creation with full metadata
- CSV bulk import with row-level error reporting
- Downloadable CSV template
- Fields: name, owner, environment, criticality, internet exposure, OS, products/versions
- Authorisation warning on all import paths
- Max 500 rows per import, 2 MB file size limit

### Vulnerability Intelligence
- 8 seeded real CVEs with sourced CVSS scores and KEV status
- NVD CVE 2.0 API integration (requires free API key)
- CISA KEV catalogue integration (no key required, cached 6h)
- Provider/service layer — APIs are swappable
- Every record shows data source, last refresh date, and NVD source URL
- No fabricated CVEs, scores, or findings

### Risk Scoring Engine (`risk.engine.ts`)
Documented, explainable 0–100 score with P1/P2/P3 priority:

```
Score = (CVSS × 0.30) + (KEV × 0.25) + (Exposure × 0.15)
      + (Criticality × 0.15) + (Environment × 0.10) + (Age × 0.05)

P1: Score ≥ 70  OR  (CISA KEV confirmed AND Score ≥ 40)
P2: Score ≥ 40
P3: Score < 40
```

Every finding includes a full breakdown of each component so analysts can challenge or adjust the output.

### Dashboard
- Posture score gauge
- Stats: total assets, open findings, P1 count, KEV count
- Charts: severity distribution, status pie, risk by asset, findings by environment

### Findings
- Filterable table (priority, status, search)
- Each finding shows: CVE ID, asset, severity, CVSS, KEV badge, risk score, priority, match confidence, status
- Inline status updates
- Finding detail page with animated score breakdown

### Remediation Board
- P1/P2/P3 ordered sections
- One-click status progression (Open → In Progress → Mitigated)
- Approximate match warnings throughout

### Report Generation
- HTML report with print-to-PDF support
- Contains: scope disclaimer, methodology, all findings with citations, remediation plan, limitations
- Never describes output as a penetration test or security certification

---

## Secure Design Decisions

| Decision | Rationale |
|---|---|
| JWT in localStorage (dev) | Simple for portfolio demo. Production note in README and code: use HTTP-only secure cookies |
| bcrypt with 12 rounds | Balances security and performance for the demo; increase for production |
| Generic auth errors | Prevents email enumeration — "Invalid credentials" regardless of which field failed |
| Timing-safe password check | Always runs bcrypt even when user not found to prevent timing attacks |
| Helmet.js | Sets secure HTTP headers: CSP, X-Frame-Options, HSTS, etc. |
| CORS allowlist | Origin allowlist, not wildcard, even in development |
| Rate limiting | Auth endpoints: 10 req/15 min. API: 200 req/min |
| Zod validation | All API inputs validated before touching the database |
| Prisma ORM | Parameterised queries throughout — no raw SQL string concatenation |
| No secrets in frontend | NVD API key lives server-side only; never sent to browser |
| Audit logging | Login, asset import, finding status changes all logged with user ID and IP |
| Approximate match warnings | All version matches labelled clearly; never presented as confirmed vulnerabilities |

---

## Threat Model & Limitations

### In scope
- Identifying known vulnerabilities in software declared by the user
- Prioritising remediation effort using an evidence-based, explainable score
- Demonstrating secure full-stack development practices

### Out of scope / Limitations
- SENTINEL does **not** scan networks, hosts, or services
- All findings are based on product name matching and should be treated as **approximate until verified**
- CVSS base scores do not account for compensating controls or network segmentation
- The demo CVE dataset covers 8 vulnerabilities — it is not a comprehensive vulnerability database
- Version range matching is conservative (name-only) — a full CPE/version range parser would be required for production
- JWT in localStorage is acceptable for a portfolio demo but should be replaced with HTTP-only cookies in production
- SQLite is used for simplicity — production deployments should use PostgreSQL

---

## Installation

### Prerequisites
- Node.js 20+
- npm 9+

### Quick start (local development)

```bash
# 1. Clone the repository
git clone https://github.com/heathcliff-007/sentinel-ai.git
cd sentinel-ai

# 2. Copy environment variables
cp .env.example .env
# Edit .env and set JWT_SECRET to a random 32+ character string

# 3. Install backend dependencies
cd backend
npm install
npx prisma generate

# 4. Set up database and seed demo data
npm run db:push
npm run db:seed

# 5. Start the backend
npm run dev

# 6. In a new terminal — install and start the frontend
cd ../frontend
npm install
cp .env.example .env  # or create frontend/.env with VITE_API_URL=http://localhost:4000/api
npm run dev
```

Visit **http://localhost:5173**

Demo credentials: `demo@sentinel.local` / `Demo1234!`

### Docker Compose

```bash
cp .env.example .env
# Edit JWT_SECRET in .env

docker compose up --build
```

Visit **http://localhost:5173**

---

## Environment Variables

| Variable | Required | Description |
|---|---|---|
| `DATABASE_URL` | Yes | SQLite path: `file:./data/sentinel.db` |
| `JWT_SECRET` | Yes | Random string, min 32 characters |
| `JWT_EXPIRES_IN` | No | Token TTL, default `7d` |
| `PORT` | No | Backend port, default `4000` |
| `NODE_ENV` | No | `development` or `production` |
| `NVD_API_KEY` | No | Free key from nvd.nist.gov — enables live CVE refresh |

Frontend (`frontend/.env`):

| Variable | Description |
|---|---|
| `VITE_API_URL` | Backend URL, default `http://localhost:4000/api` |

---

## Running Demo Mode

The seed script populates:
- 1 demo user (`demo@sentinel.local` / `Demo1234!`)
- 6 realistic assets across production, staging, and development
- 8 real CVEs with sourced CVSS scores and KEV status
- 8 pre-computed findings with risk scores and priorities

To reset to demo state at any time:

```bash
cd backend
npm run db:reset   # drops and recreates the database, then re-seeds
```

---

## Running Tests

```bash
cd backend
npm test              # run all tests once
npm run test:watch    # watch mode
npm run test:coverage # coverage report
```

The test suite covers the risk scoring engine (`src/tests/risk.engine.test.ts`) with 8 test cases including boundary conditions, KEV override logic, and weighted sum validation.

---

## Ethical Use Statement

SENTINEL is a portfolio project demonstrating secure development practices in a cybersecurity context.

**This tool must only be used on systems and assets you own or have explicit written authorisation to assess.**

SENTINEL does not perform active scanning, exploitation, or any form of offensive security activity. The vulnerability data it presents is sourced entirely from public databases (NVD, CISA KEV) and applied only to information the authorised user provides.

Misuse of vulnerability intelligence — including applying findings to systems without authorisation — is illegal under the Computer Misuse Act 1990 (UK), the Computer Fraud and Abuse Act (US), and equivalent legislation in other jurisdictions.

---

## Data Sources

| Source | URL | Usage |
|---|---|---|
| NIST National Vulnerability Database | https://nvd.nist.gov | CVE records, CVSS scores |
| CISA Known Exploited Vulnerabilities | https://www.cisa.gov/known-exploited-vulnerabilities-catalog | KEV status |

Demo CVE data is based on real published vulnerabilities. Seed data was reviewed January 2025; always verify current data at the source URLs before making remediation decisions.

---

## Future Improvements

- [ ] CPE-based version range matching for more accurate findings
- [ ] EPSS (Exploit Prediction Scoring System) integration as an additional risk component
- [ ] PostgreSQL support for production deployments
- [ ] HTTP-only cookie authentication for production
- [ ] Scheduled CVE feed refresh (cron job)
- [ ] Multi-user / team workspaces
- [ ] Slack / email alerts for new P1 findings
- [ ] Export findings as CSV
- [ ] SBOM (Software Bill of Materials) file import

---

## Project Structure

```
sentinel/
├── backend/
│   ├── prisma/
│   │   ├── schema.prisma          # Database schema
│   │   └── seed.ts                # Demo data seeder
│   └── src/
│       ├── config/env.ts          # Zod-validated env vars
│       ├── middleware/            # Auth, error, rate limit, validate
│       ├── modules/
│       │   ├── auth/              # Register, login, JWT
│       │   ├── assets/            # CRUD, CSV import
│       │   ├── vulnerabilities/   # NVD + CISA providers
│       │   ├── findings/          # Risk engine, matching, dashboard
│       │   └── reports/           # HTML report generation
│       ├── tests/
│       │   └── risk.engine.test.ts  # Vitest coverage
│       └── utils/                 # Audit log, CSV parser
└── frontend/
    └── src/
        ├── api/client.ts          # Typed API wrapper
        ├── contexts/AuthContext   # Auth state
        ├── components/            # Layout, UI primitives
        └── pages/                 # Dashboard, Assets, Findings, etc.
```

---

## Built With

**Backend:** Node.js · Express · TypeScript · Prisma · SQLite · bcryptjs · jsonwebtoken · Helmet · Zod · express-rate-limit · csv-parse · Vitest

**Frontend:** React 18 · TypeScript · Vite · React Router v6 · Recharts · Lucide React

---

*SENTINEL — Final year Cybersecurity BSc portfolio project. For educational and demonstration purposes.*
