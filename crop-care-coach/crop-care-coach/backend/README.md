# backend

Node.js/Express + TypeScript API — auth, diary, ML service proxy, and Twilio call orchestration.

## Setup

```bash
cd backend
npm install
cp .env.example .env    # fill in DATABASE_URL at minimum; Twilio vars are optional
npx prisma migrate dev --name init
npm run dev
```

Server runs on `http://localhost:4000` by default.

## Endpoints

**Auth**
- `POST /api/auth/register` — `{ name, phone, password, preferredLanguage?, role? }`
- `POST /api/auth/login` — `{ phone, password }` -> `{ token, user }`

**Diary** (all require `Authorization: Bearer <token>`)
- `GET /api/diary`, `GET /api/diary/:id`, `POST /api/diary`, `PATCH /api/diary/:id`, `DELETE /api/diary/:id`

**Diagnosis** (requires auth)
- `POST /api/diagnosis` — multipart image -> proxies to `ml-service`, saves result, returns `{ diagnosis, routeToExpert }`
- `GET /api/diagnosis` — list the caller's past diagnoses

**Calls** (requires auth)
- `POST /api/calls/trigger` — `{ diagnosisId, callType? }` -> builds the advisory script, translates it,
  places (or simulates) an outbound call, returns the `CallLog`
- `GET /api/calls` — list the caller's call history

**Voice webhooks** (public, Twilio-signed — not for direct use by the frontend)
- `POST /api/voice/advisory/:callLogId` — Twilio fetches this on call connect, returns TwiML
- `POST /api/voice/connect-expert/:callLogId` — handles the "press 1 for a live expert" keypress
- `POST /api/voice/status` — Twilio's call-status callback, updates `CallLog.status`

## Call orchestration design

- **Simulated mode by default**: if `TWILIO_ACCOUNT_SID`/`TWILIO_AUTH_TOKEN` aren't set in `.env`,
  `/api/calls/trigger` doesn't fail — it logs what *would* have been called and immediately marks
  the `CallLog` as `COMPLETED` with `simulated: true`. This means you can build and demo the entire
  diagnosis -> call -> history flow (and this is a legitimate, demoable resume project) without a
  funded Twilio account. Add real credentials whenever you're ready to place actual calls.
- **Low-confidence safety floor**: if the ML model's confidence was below the threshold, the call
  is forced to `LIVE_EXPERT` type regardless of what the client requested — this isn't optional,
  it's a deliberate guardrail against an automated system confidently delivering a wrong diagnosis.
- **Advisory content is intentionally generic**: `services/advisoryScript.ts` never generates
  specific treatment steps, pesticide names, or dosages. Wrong agricultural chemical guidance
  delivered confidently over an automated phone call is a real way to hurt a farmer's crop or
  finances. Get an agronomist to review and approve any more specific wording before it ships.
- **Translation is a mock passthrough on purpose**: `services/translationProvider.ts` does NOT
  contain hand-written Tamil/Hindi text — an AI guessing at agricultural translations it can't
  verify is worse than admitting there's no real translation yet. Wire up Bhashini
  (https://bhashini.gov.in, India's public AI language API) or Google Cloud Translate before
  this goes near a real farmer.
- **Twilio's `<Say>` already covers Hindi and Tamil natively** (`hi-IN`, `ta-IN`), so
  `services/ttsProvider.ts` matters most for languages outside that list, or once you want a more
  natural voice than Twilio's default — it returns `null` to signal "fall back to `<Say>`" until
  a real provider is wired in.
- **Webhook security**: `/api/voice/*` routes can't use JWT auth (Twilio can't send our tokens), so
  `middleware/verifyTwilioSignature.ts` validates Twilio's `X-Twilio-Signature` header instead,
  computed from your auth token + the exact URL + payload. Verified working against both a valid
  and a tampered payload during development — see the smoke test notes below.
- **`externalCallSid`** on `CallLog` is what lets the status webhook (which only knows Twilio's
  Call SID) find and update the right row.

## What's been tested vs. what needs your Twilio account

Verified without needing real Twilio credentials or a live DB:
- Advisory script generation for healthy / diagnosed / low-confidence cases
- Full TwiML XML generation (`<Gather>`, `<Say>`, `<Hangup>`) — well-formed and matches the design
- Twilio signature validation — correctly accepts a valid signature and rejects a tampered one

Needs your own Twilio account + a public URL (ngrok in dev) to verify end-to-end:
- Actually placing an outbound call and hearing the advisory read aloud
- The full webhook round trip (Twilio hitting your server mid-call)

## Next steps

1. Get a Twilio trial number, set the env vars, point `PUBLIC_BASE_URL` at an ngrok tunnel, and
   trigger a real call to your own phone to confirm the full loop end to end
2. Get advisory wording reviewed before using it for anything beyond generic status updates
3. Wire up a real translation/TTS provider before targeting non-English/Hindi/Tamil speakers
4. Add rate limiting to `/api/calls/trigger` — nothing currently stops a farmer from spamming calls
