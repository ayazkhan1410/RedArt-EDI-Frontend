# RedArt EDI — Frontend

Modern production-quality React frontend for the **RedArt Digital** Colorado Medicaid NEMT → X12 **837P** EDI platform.

![Stack](https://img.shields.io/badge/React-18-blue) ![TypeScript](https://img.shields.io/badge/TypeScript-5-blue) ![Tailwind](https://img.shields.io/badge/Tailwind-3-teal) ![Vite](https://img.shields.io/badge/Vite-5-purple)

---

## Stack

| Layer | Technology |
|-------|-----------|
| Framework | React 18 + TypeScript |
| Build | Vite 5 |
| Styling | Tailwind CSS 3 (teal/slate healthcare palette) |
| State / Data | TanStack Query v5 |
| Routing | React Router v6 |
| Charts | Recharts |
| Animations | Framer Motion |
| Forms | react-hook-form + zod |
| Icons | Lucide React |
| Toasts | Sonner |
| UI Primitives | Radix UI |

---

## Project Structure

```
src/
├── api/
│   ├── client.ts           # Axios instance with interceptors + auth stub
│   └── services.ts         # All API service functions (grouped by domain)
├── components/
│   ├── edi/
│   │   └── LifecycleTimeline.tsx   # Animated EDI workflow timeline
│   └── ui/
│       ├── ConfirmDialog.tsx
│       ├── Drawer.tsx
│       ├── EmptyState.tsx
│       ├── Pagination.tsx
│       ├── SearchFilter.tsx
│       ├── Skeleton.tsx
│       ├── StatCard.tsx
│       └── StatusBadge.tsx
├── hooks/
│   ├── usePagination.ts    # Page + debounced search state
│   └── useTheme.tsx        # Dark/light mode context
├── layouts/
│   ├── AppLayout.tsx       # Root layout (sidebar + header + outlet)
│   ├── Header.tsx
│   └── Sidebar.tsx
├── pages/
│   ├── DashboardPage.tsx           # Charts, stats, EDI lifecycle
│   ├── TradingPartnersPage.tsx
│   ├── ProvidersPage.tsx
│   ├── PatientsPage.tsx
│   ├── NemtTripsPage.tsx           # + long-distance check
│   ├── LongDistanceRulesPage.tsx
│   ├── ClaimsPage.tsx              # + create-from-trip
│   ├── ClaimDocumentsPage.tsx
│   ├── ServiceLinesPage.tsx
│   ├── BatchesPage.tsx             # + add-claim action
│   ├── AttachmentsPage.tsx
│   ├── EDIFilesPage.tsx            # + generate 837P / queue upload
│   ├── ControlNumbersPage.tsx      # + allocate action
│   ├── TransferLogsPage.tsx
│   ├── AcknowledgementsPage.tsx    # + apply-ACK action
│   ├── SFTPCredentialsPage.tsx     # passwords never exposed
│   └── SFTPDirectoriesPage.tsx
├── routes/index.tsx
├── types/index.ts          # All TypeScript interfaces
└── utils/format.ts         # formatDate / formatCurrency / cn helpers
```

---

## Backend API

The frontend connects to the **RedArt EDI Backend** (`Ayaz/local-main` branch).

Repo: `https://github.com/ayazkhan1410/RedArt-EDI-Backend`

Backend runs on `http://127.0.0.1:7000` (Docker port 7000).  
API base: `/api/v1/`  
Swagger docs: `http://127.0.0.1:7000/api/docs/`

### Response envelope

```json
// List
{ "success": true, "message": "…", "count": 42, "next": null, "previous": null, "data": [...] }

// Detail / Write (GET single)
{ "success": true, "message": "…", "data": { ... } }

// Write response (POST/PATCH)
{ "success": true, "message": "…", "data": { "id": 1 } }
```

### Integrated endpoints

| Module | Endpoints |
|--------|-----------|
| Trading Partners | `GET/POST /trading-partners/` · `GET/PATCH/DELETE /trading-partners/{id}/` |
| Providers | `GET/POST /provider-billing-profiles/` · `…/{id}/` |
| Patients | `GET/POST /patients/` · `…/{id}/` |
| NEMT Trips | `GET/POST /nemt-trips/` · `…/{id}/` · `…/{id}/long-distance-check/` |
| Long Distance Rules | `GET/POST /long-distance-rules/` · `…/{id}/` |
| Claims | `GET/POST /claims/` · `…/{id}/` · `POST /claims/from-trip/` · `GET /claims/{id}/document-status/` |
| Claim Documents | `GET/POST /claim-documents/` · `…/{id}/` |
| Service Lines | `GET/POST /claim-service-lines/` · `…/{id}/` |
| Submission Batches | `GET/POST /submission-batches/` · `…/{id}/` · `POST /submission-batches/{id}/add-claim/` |
| Batch Claims | `GET/POST /batch-claims/` · `…/{id}/` |
| Attachments | `GET/POST /attachment-submissions/` · `…/{id}/` |
| Control Numbers | `GET/POST /edi-control-numbers/` · `…/{id}/` · `POST /edi-control-numbers/allocate/` |
| EDI Files | `GET/POST /edi-files/` · `…/{id}/` · `POST /edi-files/from-batch/` · `POST /edi-files/generate-837p/` · `POST /edi-files/{id}/upload/` · `POST /edi-files/{id}/mark-uploaded/` |
| Transfer Logs | `GET /edi-file-transfer-logs/` · `…/{id}/` |
| Acknowledgements | `GET/POST /edi-acknowledgements/` · `…/{id}/` · `POST /edi-acknowledgements/apply/` |
| SFTP Credentials | `GET/POST /sftp-credentials/` · `…/{id}/` |
| SFTP Directories | `GET/POST /sftp-directories/` · `…/{id}/` |

---

## Setup

### Prerequisites

- Node.js ≥ 18
- Backend running at `http://127.0.0.1:7000` (see backend README)

### Install

```bash
git clone https://github.com/ayazkhan1410/RedArt-EDI-Frontend.git
cd RedArt-EDI-Frontend
npm install
```

### Environment

Copy `.env.example` to `.env` (already done — defaults work for local dev):

```bash
cp .env.example .env
```

```dotenv
VITE_API_BASE_URL=http://127.0.0.1:7000/api/v1
```

### Run dev server

```bash
npm run dev
# Opens at http://localhost:3000
```

The Vite dev server proxies `/api/*` to `http://127.0.0.1:7000` so CORS is handled automatically in development.

### Build for production

```bash
npm run build
# Output in dist/
npm run preview   # Preview production build locally
```

---

## Features

### Dashboard
- **10 stat cards** (total claims, ready-for-837P, paid, denied, batches, EDI files, SFTP success/failed/pending, ACKs)
- **5 charts** — claims by status (pie), monthly claims activity (area), batch status distribution (bar), SFTP transfer outcomes (donut), EDI file status (horizontal bar), 999 ACK breakdown (bar), SFTP environments panel
- **EDI Lifecycle Timeline** — animated progress indicator showing Claim → Validation → Batch → 837P → SFTP → 999 → 277CA → 835
- **Recent Claims table** — live from API

### All Module Pages
- Full CRUD with slide-in drawers
- Search, filter, pagination
- Status badges with color-coding
- Animated row entry
- Skeleton loading states
- Empty state and error state handling
- Confirm dialogs for destructive actions

### EDI Workflow Actions
- **Claims** — create from trip, filter by status/attachment
- **Batches** — add claim to batch
- **EDI Files** — generate 837P from batch, queue SFTP upload, mark uploaded
- **Control Numbers** — allocate action
- **Acknowledgements** — apply ACK to batch

### SFTP
- Credentials: `has_password` / `has_private_key` booleans shown — actual secrets never returned by API
- Supports PASSWORD, PRIVATE_KEY, PASSWORD_AND_KEY auth types
- Directory purpose badges: OUTBOUND_837P / INBOUND_999 / INBOUND_277 / INBOUND_835 / GENERAL

### Design System
- Teal primary brand color (`brand-600 = #0d9488`)
- Slate neutrals
- Light + Dark mode toggle (persisted to localStorage)
- Inter + JetBrains Mono fonts
- Consistent spacing, card component, table styles

---

## Authentication

Local backend (`redartdigital/settings/local.py`) uses `AllowAny` permissions.  
The API client is wired to attach `Bearer` token from `localStorage.auth_token` for future auth integration.

---

## Extending

- Add new API endpoints in `src/api/services.ts`
- Add new types in `src/types/index.ts`
- Add new pages in `src/pages/` following the existing pattern
- Register routes in `src/routes/index.tsx`
- Add nav item in `src/layouts/Sidebar.tsx`
