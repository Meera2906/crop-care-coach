# backend

Node.js/Express + TypeScript API — auth, diary, and the proxy to `ml-service`.

## Setup

```bash
cd backend
npm install
cp .env.example .env    # fill in DATABASE_URL at minimum
npx prisma migrate dev --name init
npm run dev
```

Server runs on `http://localhost:4000` by default.

## Endpoints

**Auth**
- `POST /api/auth/register` — `{ name, phone, password, preferredLanguage?, role? }`
- `POST /api/auth/login` — `{ phone, password }` -> `{ token, user }`

**Diary** (all require `Authorization: Bearer <token>`)
- `GET /api/diary` — list the caller's entries
- `GET /api/diary/:id`
- `POST /api/diary` — `{ cropName, note, imageUrl?, diagnosisId? }`
- `PATCH /api/diary/:id`
- `DELETE /api/diary/:id`

**Diagnosis** (requires auth)
- `POST /api/diagnosis` — multipart, field name `image` -> proxies to `ml-service`,
  saves the result, returns `{ diagnosis, routeToExpert }`. `routeToExpert` is `true`
  when the model's confidence was below the threshold — wire this directly into
  the (future) call-orchestration logic instead of re-deriving it on the frontend.
- `GET /api/diagnosis` — list the caller's past diagnoses

## Design notes

- **Auth**: JWT, phone-number based (matches the target user — farmers, not always
  email users). Passwords hashed with bcrypt.
- **Validation**: zod schemas per-controller — reject bad input before it touches Prisma.
- **Error handling**: throw `HttpError(status, message)` from any controller;
  `asyncHandler` forwards it to the centralized `errorHandler` middleware
  (Express 4 doesn't catch async rejections on its own — this closes that gap).
- **Diagnosis proxy**: image arrives as multipart (multer, in-memory, 1MB cap),
  gets relayed as-is to `ml-service`'s `/predict`. No re-processing here — the
  compression contract is client -> ml-service, this layer just persists results.
- **Schema is ready for the call feature before the feature is built**: `CallLog`
  already models automated vs live-expert calls and links to `Diagnosis`, so when
  Twilio/Bhashini integration starts there's no schema migration blocking it.

## Next steps

1. Point `ML_SERVICE_URL` at your running `ml-service` and test `/api/diagnosis` end-to-end
2. Add Twilio call-trigger logic reading `routeToExpert` / `CallLog`
3. Add refresh tokens / rate limiting before this goes anywhere near production
