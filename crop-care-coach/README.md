# Crop Care Coach (CCC)

AI-assisted crop advisory for small farmers: plant disease diagnosis from a photo,
delivered as an automated voice call in the farmer's regional language, with an
option to connect live to a human agri-expert. Farming activity is logged in a
diary/journal.

Built to work over 2G: images are compressed client-side before upload, and the
advisory itself is delivered as a phone call (telecom network), not a data-heavy
app screen.

## Repo layout

```
crop-care-coach/
├── ml-service/     FastAPI microservice — plant disease image classification
├── backend/        Node.js/Express + TypeScript API — auth, diary, call orchestration
└── frontend/        React + Vite + Tailwind — farmer app + expert dashboard
```

## Status

- [x] Repo scaffolding
- [x] ML service skeleton (FastAPI, image preprocessing, prediction endpoint)
- [ ] Train/fine-tune disease classification model on PlantVillage
- [x] Backend: auth, diary CRUD, diagnosis proxy endpoint
- [x] Voice call automation (Twilio) — simulated mode works today, real calls need a Twilio account
- [ ] Regional language TTS/translation (Bhashini) — currently a mock passthrough by design, see backend/README.md
- [ ] Frontend: upload flow, diary UI, expert dashboard
- [ ] Deploy (Render + Vercel)

## Local development

Each service has its own README with setup steps. Start with `ml-service/` since
it has no dependency on the others and can be tested standalone via `/docs`.
