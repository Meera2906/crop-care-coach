# frontend

React + Vite + TypeScript + Tailwind v4 — the farmer-facing app: scan a leaf, get a
diagnosis, log a diary entry, check call history.

## Setup

```bash
cd frontend
npm install
cp .env.example .env    # point VITE_API_BASE_URL at your running backend
npm run dev
```

Runs on `http://localhost:5173` by default. Needs `backend` running (and `ml-service`
behind it) to actually diagnose photos — the UI itself works standalone for browsing.

## What's actually tested

- `npx tsc --noEmit` — clean, including every type-only import fixed for
  `verbatimModuleSyntax` (Vite's strict template flags these; a common gotcha
  worth knowing if you extend this)
- `npm run build` — full production build succeeds, real bundle output confirmed
- `npm run preview` — served the production build and confirmed the HTML/JS/CSS
  actually load correctly

Not tested here: a full click-through in a real browser (this sandbox couldn't
download a headless browser binary — network-restricted). Run `npm run dev` and
click through yourself before treating this as demo-ready; static checks catch
compile errors, not runtime/UX logic bugs.

## Design decisions worth knowing for a resume/interview conversation

- **Palette and type are deliberate, not defaults.** Deep leaf green + turmeric
  gold (harvest tones, not the generic cream+terracotta AI look), with soil rust
  reserved only for alerts/low-confidence states so it stays meaningful. Lexend
  for headings — it's a typeface specifically designed to improve reading
  proficiency, a real fit for an app serving users with varying literacy levels,
  not just a look.
- **The compression is real, not decorative.** `lib/imageCompression.ts` actually
  resizes to a max 800px edge and re-encodes as WebP client-side, stepping quality
  down until it's under ~150KB, before the image ever leaves the phone. This is
  the literal implementation of the "works on 2G" idea from the original pitch —
  worth walking through in an interview since it's genuinely engineered, not just
  claimed.
- **`routeToExpert` drives the UI directly**, no re-deriving confidence logic on
  the frontend — it trusts the backend's safety-floor decision (see backend README)
  and just renders accordingly.
- **Mobile-first, bottom tab nav** — this is the realistic form factor for the
  target user, not a responsive-down-from-desktop afterthought.

## Structure

```text
src/
├── lib/
│   ├── api.ts               axios instance, JWT injection, 401 -> logout
│   ├── auth.tsx             AuthContext (login/register/logout, persisted user)
│   ├── cropStorage.ts       localStorage helper for CropTrackerPage
│   ├── imageCompression.ts  client-side resize (max 800px) + WebP compression (<150KB)
│   ├── market.ts            mock mandi price data
│   └── weather.ts           mock weather forecast data
├── components/
│   ├── BottomNav.tsx        mobile tab navigation
│   ├── ConfidenceBadge.tsx  confidence display, tone-shifts on low confidence
│   ├── DiseaseResultCard.tsx enriched diagnosis/treatment card
│   ├── PhotographyTips.tsx  capture guidance for better leaf photos
│   ├── ProtectedRoute.tsx   auth guard
│   ├── ScanFrame.tsx        signature viewfinder visual for the capture screen
│   └── SosButton.tsx        floating global emergency live-expert call button
└── pages/
    ├── LoginPage.tsx / RegisterPage.tsx
    ├── DashboardPage.tsx    home hub: weather, crop tracker, mandi, scan, emergency call
    ├── DiseaseDetectorPage.tsx scan -> compress -> diagnose -> treatment details
    ├── CropTrackerPage.tsx  track sowing, activities, disease logs, harvest progress
    ├── MarketPage.tsx       mandi prices view
    ├── WeatherPage.tsx      weather & forecast view
    ├── SettingsPage.tsx     profile & preferences
    ├── DiaryListPage.tsx / DiaryEntryFormPage.tsx / DiaryEntryDetailPage.tsx
    └── CallHistoryPage.tsx  automated & live-expert call logs
```

## Next steps

1. Click through the full flow locally against a real backend + ml-service
2. Add the expert-facing dashboard (queue of low-confidence cases) — not built yet,
   this app is farmer-facing only so far
3. Add image capture UX polish (retake, crop-to-square before compression)
4. Swap the localStorage-based auth persistence for httpOnly cookies before
   this goes anywhere near production — localStorage tokens are XSS-exposed
