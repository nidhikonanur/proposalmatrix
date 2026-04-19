# ProposalMatrix

ProposalMatrix automates RFP parsing and compliance matrix generation for government contractors.

## Structure

- `backend/`: Django + DRF API
- `frontend/`: React + Vite client

## Included Platform Pieces

- Email/password account login with JWT cookie auth
- Persisted billing profiles in the database
- Stripe-ready checkout redirect via `STRIPE_PAYMENT_LINK_URL`
- Demo-mode subscription activation when Stripe is not configured
- Uploaded and sample PDFs parsed from their own extracted text

## Operating Modes

- Demo mode:
  - `DEMO_MODE=true`
  - `RFP_PROCESSING_MODE=inline`
  - sample and uploaded PDFs are parsed from their own extracted text
- Production-lean mode:
  - `DEMO_MODE=false`
  - use real auth instead of the automatic demo user
  - keep `RFP_PROCESSING_MODE=inline` until a real worker is introduced
  - add a dedicated worker later if you need long-running extraction jobs

The backend now defaults to inline RFP processing instead of spawning in-process background threads. That keeps local demos simple and makes the request path safer to deploy behind normal Django web workers.

## Quick Start

### Backend

```bash
cd backend
uv sync
uv run python manage.py migrate
uv run python manage.py seed_sample_rfp
uv run python manage.py runserver
```

Configure billing and auth behavior in `backend/.env`:

```env
DEMO_MODE=true
RFP_PROCESSING_MODE=inline
STRIPE_PAYMENT_LINK_URL=
```

### Frontend

```bash
cd frontend
npm install
npm run dev
```

The frontend runs on `http://localhost:5173` and proxies `/api/*` to Django on `http://127.0.0.1:8000`.
