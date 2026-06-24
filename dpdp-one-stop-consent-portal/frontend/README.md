# DPDP One-Stop Consent Portal

A demo React app for DPDP Act compliance, showing the full consent lifecycle via WSO2's consent management API.

---

## Prerequisites

- Node.js 20.19+ (or 22.12+)
- pnpm (`corepack enable && corepack prepare pnpm@10.6.5 --activate`)
- The **consent API** running on port 3000

---

## Services Overview

| Service | Port | What it does |
|---|---|---|
| Consent API | `3000` | WSO2 consent management API (start this first) |
| Portal Backend | `3001` | Stores grievances, DPO info, user profiles |
| Frontend | `5173` | React UI (this app) |

---

## Running the App

### 1. Start the consent API (port 3000)

Follow the consent API repo instructions to start it on port 3000.

### 2. Start the portal backend (port 3001)

See [`../backend/README.md`](../backend/README.md) for details.

```bash
cd ../backend
npm install
node server.js
```

### 3. Start the frontend (port 5173)

```bash
# From this directory (frontend/)
pnpm install
pnpm dev
```

Open [http://localhost:5173](http://localhost:5173)

---

## Login

| Username | Password | Role |
|---|---|---|
| `admin` | anything | Admin / DPO view |
| `john` | anything | Customer view (has demo consents) |
| any other | anything | Customer view |

No password validation — the password field is for demo appearance only.

You can also **Create an account** from the login page.

---

## Demo Flows

**Admin (login as `admin`):**
- Dashboard — consent stats at a glance
- All Consents — browse, filter, and view consent details
- Grievances — manage customer complaints (from portal backend)
- Configuration → Elements — create data elements (synced to consent API)
- Configuration → Purposes — create purposes using existing elements
- Configuration → DPO & Processors — edit DPO details (synced to portal backend)

**Customer (login as `john` or any username):**
- My Consents — view active/revoked consents, revoke an active one
- My Personal Data — view and edit your PII (synced to portal backend)
- File a Concern — submit a grievance (stored in portal backend)
- Account → Delete Account — animated account removal flow

---

## Environment Variables

The `.env` file is pre-configured. If you need to change anything:

| Variable | Default | Description |
|---|---|---|
| `VITE_API_BASE_URL` | `http://localhost:3000/api/v1` | Consent management API base URL |
| `VITE_PORTAL_API_BASE_URL` | `http://localhost:3001` | Portal backend URL |

---

## Dev Commands

```bash
pnpm dev           # Start dev server
pnpm build         # Production build
pnpm test          # Run tests (34 tests)
pnpm test:watch    # Watch mode
pnpm lint          # ESLint
```

---

## Project Structure

```
frontend/          # This React app (Vite + TypeScript + Oxygen UI)
../backend/        # Express backend (grievances, DPO, users)
  server.js        # Entry point, runs on port 3001
  data/            # JSON flat-file storage
    grievances.json
    dpo.json
    users.json
```
