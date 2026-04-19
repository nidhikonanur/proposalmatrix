# ProposalMatrix

ProposalMatrix is a full-stack RFP analysis workspace for government contractors and proposal teams. It ingests solicitation PDFs, extracts compliance-oriented requirements, groups them into proposal sections, highlights risk, and generates an editable compliance matrix, dashboard, and checklist.

The app is designed to be useful in two modes:

- Demo mode for local walkthroughs and sales-style demos
- Production-lean mode for real uploaded RFPs using the same API and UI flows

## What It Does

- Uploads and stores RFP PDFs
- Extracts text from PDFs with `pdfplumber`
- Detects likely requirements, deadlines, and evaluation criteria from the extracted text
- Builds a compliance matrix with editable risk levels, proposal sections, and notes
- Generates a proposal outline with section-to-requirement mapping
- Tracks checklist progress for proposal submission readiness
- Exports the matrix to Excel or CSV
- Supports a built-in sample RFP for instant demos

## Product Surfaces

### RFP Library

- Browse uploaded and sample RFPs
- Upload PDFs directly from the browser
- Track processing state: `uploaded`, `processing`, `analyzed`, `error`
- See top-level requirement counts, high-risk counts, and deadline counts

### Compliance Matrix

- View all extracted requirements for an RFP
- Filter by compliance category and risk level
- Edit `risk_level`, `proposal_section`, and `notes`
- Export as `.xlsx` or `.csv`

### Risk Dashboard

- Review total requirements, flagged items, ambiguous items, and deadlines
- See risk breakdown by severity
- See category breakdown across CMMC, FAR, DFARS, ITAR, NIST, and Other
- Review evaluation criteria and flagged requirements

### Proposal Outline

- Browse auto-generated proposal sections
- View the requirements associated with each section
- Track and update submission checklist items

## Tech Stack

### Frontend

- React 19
- TypeScript
- Vite 6
- React Router 7
- Lucide React
- Custom `vector-ui` component layer

### Backend

- Django 5.2
- Django REST Framework
- SimpleJWT with cookie-based auth
- SQLite by default for local development
- `pdfplumber` for PDF text extraction
- `openpyxl` for Excel export

## Repository Layout

```text
proposalmatrix/
├── backend/
│   ├── accounts/          # auth, user, billing profile APIs
│   ├── config/            # Django settings and URL routing
│   ├── rfps/              # RFP models, extraction pipeline, API views
│   ├── shared/            # shared models and authentication helpers
│   ├── manage.py
│   └── pyproject.toml
├── frontend/
│   ├── src/
│   │   ├── components/
│   │   ├── pages/
│   │   ├── services/
│   │   └── auth.tsx
│   ├── vector-ui/
│   ├── package.json
│   └── vite.config.ts
└── README.md
```

## How Extraction Works

The current extraction flow is deterministic and based on the PDF's actual text rather than mocked hard-coded matrix rows.

### Pipeline summary

1. The backend extracts page text from the uploaded PDF.
2. The extractor splits the text into page-aware lines.
3. Requirement-like sentences are detected using obligation keywords such as `shall`, `must`, `required`, `provide`, and `comply`.
4. Each requirement is categorized into one of:
   - `CMMC`
   - `FAR`
   - `DFARS`
   - `ITAR`
   - `NIST`
   - `Other`
5. The pipeline assigns:
   - proposal section
   - risk level
   - ambiguity flag
   - source page
   - source heading
   - source excerpt
   - extraction reason
6. Deadlines and evaluation criteria are inferred from the extracted text.
7. Proposal sections and checklist items are synthesized from the extracted requirements.

### Provenance fields

Each extracted requirement now carries provenance metadata that helps explain why it exists:

- `source_page`
- `source_heading`
- `source_excerpt`
- `extraction_reason`

These fields make the extraction easier to audit and easier to improve later if you introduce an LLM or a hybrid extraction service.

## Authentication and Billing

The current app uses a simple local account flow rather than the earlier Vector-hosted auth draft.

### Auth behavior

- Email/password registration
- Email/password login
- JWT access token stored in an HttpOnly cookie
- Refresh token rotation through `/api/accounts/auth/refresh`
- Demo auto-authentication when `DEMO_MODE=true` and no auth cookie is present

### Billing behavior

- Each user gets a persisted `BillingProfile`
- In demo mode, checkout can activate a mock paid plan
- If `STRIPE_PAYMENT_LINK_URL` is configured, the billing endpoint returns that checkout URL

## Environment Variables

The backend works with sensible defaults, but these are the important knobs:

### Backend

```env
DEBUG=true
DEMO_MODE=true
DATABASE_URL=sqlite:///db.sqlite3
SECRET_KEY=change-me-in-production
RFP_PROCESSING_MODE=inline
STRIPE_PAYMENT_LINK_URL=
CORS_ALLOWED_ORIGINS=http://localhost:5173
VOICE_AI_ENABLED=true
ELEVENLABS_API_KEY=
ELEVENLABS_VOICE_ID=21m00Tcm4TlvDq8ikWAM
```

### Voice summaries

ProposalMatrix can generate narrated RFP briefings from the dashboard.

- `ELEVENLABS_API_KEY` is required for real MP3 generation.
- `ELEVENLABS_VOICE_ID` should point to the voice you want to demo. A good default is ElevenLabs' Rachel voice: `21m00Tcm4TlvDq8ikWAM`.
- If the key or voice ID is missing, the app still generates the transcript and shows a graceful fallback warning instead of failing.

### Frontend

The frontend can run entirely through the Vite proxy in local development. In that case, no extra env vars are strictly required.

If you want to point the frontend at a non-proxied backend, you can set:

```env
VITE_API_URL=http://127.0.0.1:8000
```

## Local Development

### Prerequisites

- Python 3.11+
- Node.js 18+
- npm

### Backend setup

```bash
cd backend
python3 -m venv .venv
source .venv/bin/activate
pip install -e '.[dev]'
python manage.py migrate
python manage.py runserver
```

The backend runs on `http://127.0.0.1:8000`.

### Frontend setup

```bash
cd frontend
npm install
npm run dev
```

The frontend runs on `http://localhost:5173`.

### End-to-end local flow

1. Start Django in `backend/`
2. Start Vite in `frontend/`
3. Open `http://localhost:5173`
4. In demo mode, you can use the app without manually creating an account
5. Upload a PDF or use the built-in sample RFP

### ElevenLabs setup for demos

1. Add `ELEVENLABS_API_KEY` and `ELEVENLABS_VOICE_ID` to `backend/.env`.
2. Restart Django after changing env vars.
3. Open the dashboard and click `Listen` on any analyzed RFP.
4. If audio is unavailable, the transcript still renders so the demo remains usable.

## Sample RFP

The app ships with a sample PDF in `backend/media/rfps/`.

The sample flow is triggered via:

- `GET /api/rfps/sample/`

If the current user does not already have a sample RFP record, the backend creates one and runs the same extraction pipeline used for uploaded documents.

## API Overview

### Accounts

- `GET /api/accounts/me/`
- `GET /api/accounts/list`
- `POST /api/accounts/auth/register`
- `POST /api/accounts/auth/login`
- `POST /api/accounts/logout/`
- `POST /api/accounts/auth/refresh`
- `GET /api/accounts/billing/profile/`
- `POST /api/accounts/billing/checkout/`

### RFPs

- `GET /api/rfps/`
- `POST /api/rfps/`
- `GET /api/rfps/sample/`
- `GET /api/rfps/:id/`
- `DELETE /api/rfps/:id/`

### Matrix and exports

- `GET /api/rfps/:id/matrix/`
- `PATCH /api/rfps/:id/requirements/:req_id/`
- `GET /api/rfps/:id/export/excel/`
- `GET /api/rfps/:id/export/csv/`

### Dashboards and outline

- `GET /api/rfps/:id/dashboard/`
- `GET /api/rfps/:id/outline/`
- `GET /api/rfps/:id/checklist/`
- `PATCH /api/rfps/:id/checklist/:item_id/`

## Processing Modes

`RFP_PROCESSING_MODE` currently supports:

- `inline`
- `thread`

### Recommended local setting

Use:

```env
RFP_PROCESSING_MODE=inline
```

That keeps processing simple and predictable during development and tests.

### Notes

- `inline` runs extraction during the request lifecycle
- `thread` starts an in-process background thread
- no external queue or worker has been introduced yet

## Quality Checks

### Backend

```bash
cd backend
.venv/bin/python manage.py check
.venv/bin/ruff check .
.venv/bin/pytest
```

### Frontend

```bash
cd frontend
npm run build
```

## Current Validation Status

This repository was last validated with:

- `python manage.py check`
- `ruff check .`
- `pytest`
- `npm run build`

At the time of validation:

- backend tests passed
- frontend production build passed

## Known Limitations

- The current extractor is heuristic, not LLM-based
- There is no background worker queue yet
- The frontend does not yet surface the new provenance fields in the matrix UI
- `backend/staticfiles/` is not created until you collect or build static assets for deployment
- The default local `SECRET_KEY` is fine for dev but should be replaced for production

## Recommended Next Steps

- Display `source_heading`, `source_excerpt`, and `extraction_reason` in the matrix UI
- Add richer PDF parsing for tables and scanned documents
- Introduce async job handling with Celery, RQ, or a similar worker
- Add API tests for RFP endpoints and exports
- Add Playwright coverage for upload, sample RFP, and checklist flows
- Tighten production settings for cookies, CORS, and allowed hosts

## License

No license file is currently included in this repository. Add one before public distribution if you want explicit usage terms.
