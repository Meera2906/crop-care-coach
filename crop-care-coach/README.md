# Crop Care Coach (CCC)

AI-assisted crop advisory platform built for small farmers over low-bandwidth (2G) networks. Farmers snap a leaf photo, get a plant disease diagnosis from a quantized MobileNetV2 TFLite model, and receive an automated voice advisory call — with a built-in safety floor that routes low-confidence cases to a live human agri-expert.

## Architecture

```mermaid
flowchart LR
    U["Farmer (Mobile Browser)"] --> F["Frontend<br/>React 19 + Vite + Tailwind v4<br/>(:5173)"]
    F -->|"1. Resize <=800px & WebP <150KB<br/>2. JWT Bearer Token"| B["Backend API<br/>Node.js + Express + TS<br/>(:4000)"]
    B -->|"Multipart image proxy"| M["ML Service<br/>FastAPI + TFLite<br/>(:8000)"]
    B --> DB[("PostgreSQL<br/>(Prisma ORM)")]
    B -->|"TwiML + HMAC webhooks"| T["Twilio Voice<br/>(or Simulated Mode)"]
```

## Repo layout

```text
crop-care-coach/
├── ml-service/     FastAPI microservice + PlantVillage MobileNetV2 training & TFLite export
├── backend/        Node.js/Express + TypeScript API — auth, diary, diagnosis proxy, Twilio voice
└── frontend/       React 19 + Vite + Tailwind v4 — mobile-first farmer app
```

## Key engineering highlights

- **Built for 2G bandwidth**: `frontend/src/lib/imageCompression.ts` resizes photos to max 800 px and re-encodes as WebP in the browser, stepping quality down until under ~150 KB before upload. `ml-service` enforces a defensive 500 KB backstop.
- **Lightweight ML deployment**: Transfer-learned **MobileNetV2** trained on **15 PlantVillage classes** (bell pepper, potato, and tomato diseases + healthy), exported with dynamic-range quantization to a **~2.7 MB TFLite** model (`ml-service/models/plant_disease.tflite`). Supports `tflite-runtime` with automatic `tensorflow` fallback, plus a deterministic mock mode when no model file is present.
- **Safety-first call orchestration**:
  - Low-confidence predictions (`< 0.55`) automatically force `LIVE_EXPERT` routing in the backend regardless of the client request.
  - Automated call scripts stay intentionally generic (no guessed pesticide dosages) and offer "Press 1" live expert transfer.
  - Global emergency **SOS button** and Dashboard emergency card trigger `LIVE_EXPERT` calls directly without requiring a prior diagnosis.
- **Webhook security**: `/api/voice/*` routes verify Twilio's `X-Twilio-Signature` header via HMAC (`verifyTwilioSignature.ts`) instead of JWTs.
- **Zero-cost demo mode**: Without Twilio credentials, `/api/calls/trigger` runs in simulated mode (`simulated: true`), logs the advisory transcript, and records the full `CallLog` lifecycle so the entire flow can be demoed end-to-end.

## Current status

- [x] ML service: FastAPI `/health` and `/predict` endpoints, image validation/preprocessing, Dockerfile
- [x] Model training & export: MobileNetV2 trained on PlantVillage (15 classes), exported to quantized TFLite
- [x] Backend: JWT auth (`register`/`login`), Diary CRUD, Diagnosis proxy + persistence, Call orchestration + Twilio TwiML webhooks
- [x] Frontend: Mobile-first farmer app — Dashboard, Disease Detector (with compression + enriched treatment cards + photography tips), Crop Tracker, Mandi Market, Weather, Settings, Diary, Call History, and global SOS button
- [x] Emergency SOS flow wired end-to-end (backend supports diagnosis-optional `LIVE_EXPERT` calls; UI handles loading/error/retry)
- [ ] Regional language translation & TTS (Bhashini / Google Cloud) — abstracted behind provider interfaces; currently mock passthrough by design
- [ ] Live Weather & Mandi APIs — currently served from mock helpers (`frontend/src/lib/weather.ts`, `market.ts`)
- [ ] Expert-facing dashboard (review queue for low-confidence cases)
- [ ] Production deployment (Render + Vercel) & httpOnly cookie auth

## Tech stack

- **ML / Computer Vision**: Python 3.11, TensorFlow / Keras, MobileNetV2, TFLite, FastAPI, Pillow, NumPy, Docker
- **Backend**: Node.js, Express, TypeScript, Prisma ORM, PostgreSQL, Zod, JWT, bcryptjs, Multer, Twilio SDK
- **Frontend**: React 19, TypeScript, Vite, Tailwind CSS v4, React Router v7, Axios

## Local development

### Option A: Docker Compose (Recommended — All 4 Services)

**Prerequisites:** Docker Desktop running (Windows/macOS) or Docker Engine + Compose v2 (Linux).

> [!WARNING]
> **Never run `docker compose down -v`** — the existing PostgreSQL volume **`crop-care-postgres-data`** is declared as `external: true` to protect your database data.

1. **Create root `.env`:**
   ```bash
   cp .env.example .env
   # Set POSTGRES_PASSWORD (matching your existing crop-care-postgres-data DB) and JWT_SECRET.
   # Twilio and Weather/Mandi keys are optional.
   ```
2. **Build and start all four services:**
   ```bash
   docker compose build
   docker compose up -d
   ```
   Compose waits for `postgres` and `ml-service` (`model_loaded: true`, `mock_mode: false`) to report healthy, runs `npx prisma migrate deploy` inside `backend`, and starts `frontend` (Nginx with SPA fallback).
3. **Verify URLs & health checks:**
   - Frontend: `http://localhost:5173` (health: `http://localhost:5173/healthz`)
   - Backend API: `http://localhost:4000` (health: `http://localhost:4000/health`)
   - ML Service: `http://localhost:8000` (health: `http://localhost:8000/health`, Swagger: `/docs`)
   - Admin Console: `http://localhost:5173/admin/login`
4. **Stop or restart safely (preserves all DB data):**
   ```bash
   docker compose restart
   docker compose stop
   docker compose down        # safe: NEVER add -v
   ```
5. **Create an Admin user (protected CLI, never public signup):**
   ```powershell
   cd backend
   $env:ADMIN_PHONE="9999000001"
   $env:ADMIN_PASSWORD="your-strong-password"
   $env:ADMIN_NAME="Operations Admin"
   .\node_modules\.bin\ts-node.cmd prisma/seed-admin.ts
   ```
6. **Troubleshooting:**
   - **Port `5432` conflict on Windows:** Stop the native Windows PostgreSQL service (`Stop-Service postgresql-x64-18` in Admin PowerShell) so Docker publishes `5432`.
   - **Model fails to load inside Docker:** `ml-service/requirements.txt` uses `tensorflow-cpu==2.17.1` to match the `FULLY_CONNECTED` v12 opcode in `models/plant_disease.tflite` (older `tflite-runtime==2.14.0` cannot load it).
   - **Migrations:** Backend automatically runs `npx prisma migrate deploy` on boot (never `db push` or `migrate reset`).

### Option B: Run Services Directly (Without Docker)

Run each service in its own terminal. See each service's README for details:

1. **ML Service** (`http://localhost:8000`, Swagger UI at `/docs`):
   ```bash
   cd ml-service
   python -m venv .venv
   .venv\Scripts\activate   # macOS/Linux: source .venv/bin/activate
   pip install -r requirements.txt
   uvicorn app.main:app --reload
   ```
2. **Backend** (`http://localhost:4000`):
   ```bash
   cd backend
   npm install
   cp .env.example .env     # set DATABASE_URL and JWT_SECRET; Twilio vars optional
   npx prisma migrate deploy
   npm run dev
   ```
3. **Frontend** (`http://localhost:5173`):
   ```bash
   cd frontend
   npm install
   cp .env.example .env     # set VITE_API_BASE_URL=http://localhost:4000
   npm run dev
   ```

## Demonstration Checklist (Interview Walkthrough)

1. Open `http://localhost:5173` and log in as a farmer (registering publicly always assigns `FARMER`).
2. Show the **Dashboard**: real PostgreSQL counts (`Scans`, `Diary`, `Calls`), floating weather card (`Demo`), and quick access tiles.
3. Open **Scan Leaf** (`/scan`), upload a PlantVillage image (e.g., `Pepper__bell___healthy` or `Potato___Late_blight`), show client-side compression (`<150 KB`), real TFLite prediction (`is_mock: false`), **`Model confidence`** label, non-dosage guidance, and **`View & print screening summary`**.
4. Open **Field Diary** (`/diary`), add a note linked to the scan, refresh the page to confirm PostgreSQL persistence.
5. Trigger **Call expert** (or **Request expert call**), open **Call History** (`/calls`) to show the persisted `CallLog` transcript and `Simulated` badge.
6. Show **Crop Analytics** (`/crops`), **Weather** (`/weather`), and **Mandi Prices** (`/market`) — honestly noting local/demo data.
7. Open **Admin Console** (`/admin/login`) to demonstrate RBAC (`401` unauth, `403` for farmers, full review queue + call status updates for `ADMIN`).
8. Show `docker compose ps` — all 4 services healthy with `crop-care-postgres-data` preserved.

## Known limitations (intentionally transparent)

- `CropTrackerPage` currently persists crops in `localStorage` (`ccc_crops`) rather than PostgreSQL.
- `SettingsPage` profile editing is not yet connected to a backend endpoint (`PATCH /api/auth/me`); it displays real read-only account details and safe JSON export.
- `services/translationProvider.ts` and `services/ttsProvider.ts` are mock passthroughs pending Bhashini/Google Cloud API keys (Twilio's `<Say>` already covers `en-IN`, `hi-IN`, and `ta-IN`).
- Twilio voice calls run in simulated mode (`simulated: true`) unless Twilio credentials are configured.
- `WeatherPage` and `MarketPage` use clearly labeled demo datasets unless `VITE_OPENWEATHER_KEY` / `VITE_DATAGOVIN_KEY` are provided; editorial news cards are sample content.
- `LOW_CONFIDENCE_THRESHOLD` is `0.55` (baseline PlantVillage validation caught `80 / 312` errors; not yet calibrated on real field photographs).
- Rate limiting is in-memory per process (use Redis if scaling across multiple backend instances).
- The PlantVillage training images were previously committed to git history; `.gitignore` now excludes `training/dataset/` and `*.keras` going forward.
