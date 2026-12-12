# GoPratle: Proposal-Based Booking & Reassignment Flow

A full-stack prototype demonstrating proposal-based event vendor booking, strict backend guardrails, role-based Admin overrides (`CLIENT` vs. `ADMIN`), and an immutable append-only booking audit trail.

## Project Structure

```text
.
├── .env.example
├── README.md
├── backend/                  # Node.js + Express + Mongoose API
│   ├── .env.example
│   ├── package.json
│   ├── src/
│   │   ├── app.js            # Express app setup, CORS, role middleware, routes
│   │   ├── server.js         # API server entrypoint
│   │   ├── seed.js           # CLI seed runner (`npm run seed`)
│   │   ├── config/
│   │   │   └── db.js         # MongoDB connection helper
│   │   ├── middleware/
│   │   │   └── role.js       # Validates `x-user-role: CLIENT | ADMIN`
│   │   ├── models/
│   │   │   ├── EventRequirement.js
│   │   │   ├── Proposal.js
│   │   │   └── BookingAuditLog.js
│   │   ├── routes/
│   │   │   └── requirements.js
│   │   └── services/
│   │       ├── requirementService.js
│   │       └── seedService.js
│   └── tests/
│       └── api.test.js       # Automated API & guardrail integration tests
└── frontend/                 # Next.js (App Router) + Tailwind CSS + TypeScript
    ├── .env.example
    ├── package.json
    └── src/
        ├── app/
        ├── components/
        ├── lib/
        └── types/
```

---

## Prerequisites

- **Node.js** `v18+` (tested on Node `v20.20.2`)
- **npm** `v9+`
- **MongoDB** running locally on `mongodb://127.0.0.1:27017` (or a MongoDB Atlas connection string)

---

## Quick Start

### 1. Start MongoDB
Ensure a local MongoDB instance is running on port `27017`:

```bash
# macOS (Homebrew)
brew services start mongodb-community

# OR via Docker
docker run -d --name gopratle-mongo -p 27017:27017 mongo:7
```

### 2. Configure & Seed the Backend (`/backend`)

```bash
cd backend
cp .env.example .env
npm install
npm run seed
```

`npm run seed` idempotently resets and populates MongoDB with 3 Event Requirements (5 proposals each + initial audit trail):
1. **Luxury Wedding Candid Photography** (Mumbai, +7 days) — `1 BOOKED`, `4 ACTIVE`, `0` swaps used.
2. **Corporate Annual Gala Live Band** (Bengaluru, +10 hours) — `1 BOOKED`, `4 ACTIVE` (triggers the 24h cutoff guardrail for `CLIENT`).
3. **Tech Summit Gourmet Catering** (Delhi, +14 days) — `1 BOOKED`, `1 CANCELLED` (with audit history), `3 ACTIVE`, `1/2` swaps used.

Start the backend server (default port `5001`):

```bash
npm run dev
# or: npm start
```

### 3. Configure & Start the Frontend (`/frontend`)

In a second terminal:

```bash
cd frontend
cp .env.example .env.local
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) in your browser.

---

## Guardrails & Verification Flows

All guardrails are strictly enforced on the Express backend based on the `x-user-role` request header (`CLIENT` or `ADMIN`):

| Guardrail | HTTP Status | Behavior |
|---|---|---|
| **1. Mandatory Reason** | `400 Bad Request` | Cancelling a `BOOKED` proposal requires a trimmed `reason` of at least 5 characters. |
| **2. Candidate Eligibility** | `409 Conflict` | Reassignment only accepts an `ACTIVE` proposal belonging to the same `requirementId` (`CANCELLED`, `REPLACED`, and `BOOKED` proposals are blocked). |
| **3. State Sequence Integrity** | `409 Conflict` | Cannot reassign while a `BOOKED` proposal exists (must cancel first), nor cancel a proposal that is not `BOOKED`. |
| **4. Reassignment Cap** | `403 Forbidden` | `CLIENT` is limited to 2 reassignments per requirement (`reassignmentCount >= 2`). `ADMIN` bypasses this cap. |
| **5. Time-Cutoff Window** | `403 Forbidden` | `CLIENT` cannot cancel or reassign within 24 hours of `eventStartTime`. `ADMIN` bypasses this cutoff. |

### Suggested Demo Walkthrough
1. **Test Mandatory Reason (`400`)**: On *Luxury Wedding Candid Photography*, click **Cancel Booking**, enter `"no"` (< 5 chars), and submit to observe the `400` guardrail alert.
2. **Test Full Cancel → Reassign Flow**: Cancel with a valid reason, verify status becomes `OPEN` with the `"No Active Booking — Action Required"` alert, then click **Book / Reassign** on an `ACTIVE` proposal. Notice the cancelled proposal transitions to `REPLACED` (preserving its reason) and the timeline logs `INITIAL_BOOKING → CANCELLED → REASSIGNED`.
3. **Test 24h Cutoff (`403`) & Admin Override**: On *Corporate Annual Gala Live Band* (starts in 10 hours), try cancelling as `CLIENT` to trigger `403`. Click **Switch to ADMIN** in the toast/header and retry to observe the Admin override succeed.
4. **Test Reassignment Cap (`403`) & Admin Override**: On *Tech Summit Gourmet Catering* (`1/2` swaps used), perform 1 swap as `CLIENT` (`2/2` used). Cancel again and attempt a 3rd swap as `CLIENT` to trigger `403`, then switch to `ADMIN` to override.
5. **Reset Anytime**: Click **Reset Demo Data** in the top bar (calls `POST /api/seed`).

---

## Running Backend Tests

```bash
cd backend
npm test
```
