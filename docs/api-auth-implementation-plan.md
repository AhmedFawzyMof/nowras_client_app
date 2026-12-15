# API + Authentication Implementation Plan

Status: **implemented** (2026-12-15). Phase 0 spike passed (secure-storage 8.0.1
compiles/runs against Capacitor 9.2 with JDK 21). Deviations from the original
plan, all deliberate:

- Mobile refresh tokens were stored as bcrypt(raw JWT) — bcrypt's 72-byte
  truncation made rotation/reuse-detection a no-op (JWT variance sits beyond
  byte 72). Fixed to the staff scheme: SHA-256 hex digest + constant-time
  compare, plus `jwtid` on refresh mints. Existing mobile refresh sessions
  were invalidated once (users sign in again).
- Wallet payment method removed from PaymentView (mobile `createBooking`
  does not debit the wallet); top-up/cancel/reschedule/pay-unpaid/delete-account
  show honest "not available" toasts (no backend endpoints yet).
- Parcels stay mock, labeled as a preview in-app.
Decisions locked (2026-12-15):

1. **Register OTP will be added to the backend** mobile auth (no direct register→tokens).
2. **Tokens stored via community secure-storage plugin** (`@aparajita/capacitor-secure-storage`),
   i.e. Android Keystore-backed encrypted storage on Android. No `localStorage` for auth.
3. **Scope = auth + all existing backend endpoints** wired into the app.
4. **Transport = `CapacitorHttp` (native), never WebView `fetch`.** `fetch` from the
   Capacitor WebView (`https://localhost` origin) to the API (`http://10.0.2.2:5000` /
   LAN IP in dev) is blocked/unreliable on Android — mixed-content + cleartext policy +
   CORS preflight. All requests go through `CapacitorHttp.request()` from
   `@capacitor/core` (native OkHttp on Android), behind one transport function in
   `src/services/api.ts`. Direct API, **not** the fragile global `fetch`-patch mode
   (`plugins.CapacitorHttp.enabled`) — patch stays off, no code calls `window.fetch`.

Repos involved:

| Repo | Path | Role |
|---|---|---|
| This app | `D:\Projects\nowrasbus-app` | Vue 3 + Pinia + Capacitor 9 (`com.nowrasbus.app`) |
| Backend | `D:\Projects\buspass_backend` | Express 5 + TypeScript + Drizzle/Postgres, port 5000 |

---

## 1. Current state (verified in code)

### Frontend (`nowrasbus-app`)

| Area | State |
|---|---|
| API client `src/services/api.ts` | Partial: `{success,data}` unwrap, `Bearer` from `localStorage` (`nowrasbus.accessToken`), endpoints for health/stations/featured/search/login/me/tickets. No refresh, no register, sync token read. **Uses WebView `fetch` — broken/unreliable on Android for this app** (decision 4, top of doc); silent mock fallbacks in views mask the failure. |
| Auth store `src/stores/auth.ts` | **100% mock.** Plaintext users in `localStorage` (seed `ahmed@example.com`/`123456`), fake tokens `mock-otp-token`/`mock-email-token`, never calls backend `login`/`fetchMe`. |
| Login UI `src/views/LoginView.vue` | Mock flow: local random 4-digit OTP, `wait(650)`, demo credential hint, fake forgot-password toast, password min 6. |
| Theme `src/stores/theme.ts` | `localStorage` (`nowrasbus.theme`). |
| Wired to API | `HomeView` (stations, featured), `StationsView`, `TripsView` (search) — API-first with silent mock fallback. |
| Mock only | Seats (`mockSeats`), Review (local `promoDiscount`), Payment (local ticket/wallet mutation), `account.ts` (mock tickets/wallet), Tickets, Wallet, Offers, Parcels. |
| Router | No auth guard. Splash logic only. |
| Android | `INTERNET` permission present. `allowBackup="true"`. No cleartext/network-security config. Capacitor 9.2. |

### Backend (`buspass_backend`, already exists — do not rebuild)

Mobile client API is complete at `src/modules/mobile/` (mounted `/api/mobile`):

```
POST  /api/mobile/auth/register        POST /api/mobile/auth/refresh
POST  /api/mobile/auth/login           GET  /api/mobile/auth/me          (Bearer)
PATCH /api/mobile/auth/me              POST /api/mobile/auth/logout      (Bearer)
POST  /api/mobile/auth/change-password (Bearer)
GET   /api/mobile/stations             GET  /api/mobile/offers           POST /api/mobile/offers/validate
GET   /api/mobile/trips/search         GET  /api/mobile/trips/featured
GET   /api/mobile/trips/:scheduleId/seats?date&fromStopId&toStopId
GET   /api/mobile/tickets              GET  /api/mobile/tickets/:id      (Bearer)
POST  /api/mobile/bookings             (Bearer)
GET   /api/mobile/wallet               (Bearer)
```

Auth facts that drive the frontend design:

- JWT **access token 15m**, **refresh token 7d** (`JWT_ACCESS_EXPIRES_IN`/`JWT_REFRESH_EXPIRES_IN` defaults).
- Login/register/refresh return `{ user, accessToken, refreshToken }`.
- Refresh **rotates**: every refresh issues a new pair; only the bcrypt hash of the latest refresh token is stored (`clients.refreshTokenHash`). Old refresh token is dead after rotation.
- Logout nulls `refreshTokenHash` server-side. Change-password also nulls it (forces re-login everywhere).
- `user` shape: `{ id, name, email, phone, gender: "male"|"female"|null, companyId }` — **no `tier`** (frontend Profile badge `عضو ذهبي` is invented; see §6).
- Register today: name+email+password(min **8**)+optional phone, **no OTP, no gender**, returns tokens immediately. Password min 8 conflicts with UI's 6.
- Staff auth already has a proven email-OTP pattern to copy: `src/auth/auth.service.ts` (`createEmailVerification`, `verifyEmailCode`, `resendEmailVerification`) — hashed code, 10-min TTL, max 5 attempts, `sendEmail` mailer. `clients` table has **none** of the verification columns staff `users` has.
- CORS is open (`cors()`), `GET /health` exists.

### Gaps the plan must close

1. Frontend auth never calls the backend; all credentials/tokens in `localStorage`.
2. No refresh-token handling anywhere (access token dies after 15 min today).
3. Backend mobile register has no OTP; frontend OTP screen is fake.
4. Booking/seats/tickets/wallet/offers screens are mock-driven.
5. No route protection.
6. Transport uses WebView `fetch`, which does not work reliably from the Android
   WebView to this API — must move to native `CapacitorHttp` (decision 4, §4.2).

---

## 2. Target architecture

```
LoginView ──► auth store ──► api client ──CapacitorHttp (native OkHttp)──► /api/mobile/*  (Bearer access token)
                                  │
                    401 ──► single-flight refresh ──► POST /auth/refresh
                                  │                          (rotate + persist)
                                  └─ refresh fails ──► clear session ──► /login?next=…
```

### Storage tiers (the “native Android way”)

This app is Capacitor/WebView, so “native” = Capacitor plugins backed by platform stores, behind one TS wrapper. Three tiers, strictly separated:

| Tier | Plugin | Android backing | iOS backing | Holds |
|---|---|---|---|---|
| **Secure** | `@aparajita/capacitor-secure-storage` | **Android Keystore** AES-GCM key, ciphertext in app-private `SharedPreferences` | Keychain | `accessToken`, `refreshToken` **only** |
| **Prefs** | `@capacitor/preferences` (official) | `SharedPreferences` (plaintext) | `UserDefaults` | theme, onboarding-seen, cached display profile (name/email/phone — no secrets), last search draft |
| **Memory** | Pinia | — | — | live auth state (`user`, `signedIn`, status), in-memory copy of access token for request signing |

Rules:

- **No `localStorage` anywhere in `src/`** after migration (grep-gated in review/CI). The only allowed touch is a one-time cleanup that *deletes* legacy `nowrasbus.*` keys on first launch post-update (§5.6).
- Tokens never enter `@capacitor/preferences` (plaintext at rest) and never Pinia persistence.
- Web/desktop dev (`npm run dev` in browser): secure-storage plugin has no persistent web impl we trust → keep tokens **in memory only** (session lost on reload). This is dev-only convenience; the shipped Android app always uses Keystore.
- App uninstall / clear-data wipes Keystore keys + prefs together — correct behavior.
- Android Auto Backup (`allowBackup="true"` today): Keystore keys are **not** backed up, so restored ciphertext is undecryptable garbage. Plan task: set `android:allowBackup="false"` (simplest, matches “tokens die with app”) or add `dataExtractionRules` excluding the secure prefs file. Recommend `false`.

### New frontend storage layer

```
src/services/storage/
  secure.ts   ← wrapper over secure-storage plugin: get/set/remove token pair, native-platform check, in-memory cache
  prefs.ts    ← wrapper over @capacitor/preferences: theme, profile cache, flags
```

Secure-storage API used: `set(key, value)`, `get(key)`, `remove(key)` with keys `nowrasbus.accessToken` / `nowrasbus.refreshToken`. All async — this forces the api client + stores to become async-aware (main refactor risk, §7).

---

## 3. Backend changes (`buspass_backend`) — Phase B: mobile register OTP

Mirror the staff OTP pattern (`src/auth/auth.service.ts:821-963`) for `clients`. No changes to catalog/booking/wallet endpoints.

### B1. Schema migration (Drizzle)

Add to `clients` (`src/database/schema/tickets.ts`):

```ts
emailVerified: boolean("email_verified").notNull().default(false),
emailVerificationCodeHash: text("email_verification_code_hash"),
emailVerificationExpiresAt: timestamp("email_verification_expires_at", { withTimezone: true }),
emailVerificationAttempts: integer("email_verification_attempts").notNull().default(0),
```

Backfill decision: clients that already registered via app (have `passwordHash`) set `emailVerified = true` in migration — they were never OTP-checked, but locking them out of login is worse than grandfathering. New registrations start unverified.

Generate + migrate: `npm run db:generate`, `npm run db:migrate`. Never hand-edit applied migrations.

### B2. Service logic (`src/modules/mobile/mobile.service.ts`)

Extract/reuse staff helpers (hashed code compare, TTL 10 min, max 5 attempts) — prefer generalizing the staff helpers over copy-paste; if coupling gets messy, local copies in mobile service are acceptable.

- `register(input)` — changed contract:
  - Validate (schema adds optional `gender: "male"|"female"`, password min 8 stays).
  - Existing client **with** `passwordHash` → `409 Email already registered` (unchanged).
  - Existing **unverified** client → update name/phone/password, regenerate OTP, resend (acts as resend).
  - New client → create with `emailVerified=false`, hashed password, OTP hash+expiry stored, code emailed.
  - Returns **`{ requiresVerification: true, email }` — no tokens.**
- `verifyOtp({ email, code })` — find client by email (company-scoped, like login):
  - already verified → return fresh session (idempotent, matches staff behavior);
  - no pending code → `400`; attempts ≥ 5 → `429`; expired → `400`; mismatch → `400` (increment attempts, constant-time compare of hashes).
  - Success → `emailVerified=true`, clear code fields, **return `{ user, accessToken, refreshToken }`** and store refresh hash (same as login today).
- `resendOtp({ email })` — unverified only; regenerate code; enforce cooldown (e.g. 60 s since last send — store last-sent via expiry/`updatedAt` or new column if needed) → `429` with retry hint. Unknown email → generic `404`/`400` (keep simple, match staff).
- `login` — add guard: `!emailVerified` → `403 Email not verified` (frontend routes to OTP screen).

### B3. Routes (`mobile.route.ts` / `mobile.controller.ts`)

```
POST /api/mobile/auth/register     → 201 { requiresVerification, email }
POST /api/mobile/auth/verify-otp   → 200 { user, accessToken, refreshToken }
POST /api/mobile/auth/resend-otp   → 200 { sent: true }
```

Zod schemas beside existing ones. **Never return the OTP code in responses** (staff register leaks `verificationCode` in non-prod; do not copy that into mobile). Devs read codes from mail/log.

### B4. Backend tests

New `tests/mobile/` vitest+supertest cases: register→no tokens + unverified; verify wrong/expired/too-many-attempts; verify success→tokens+refresh works; resend cooldown; login blocked `403` pre-verification, OK after; re-register unverified email resends instead of `409`.

### B5. Explicitly NOT in backend scope now

Forgot-password endpoints, cancel-ticket, wallet top-up, account deletion, mobile shipping/parcels, payment gateway. Frontend must stop faking these (§4.5) until endpoints exist; each is a follow-up decision, not silent mock.

---

## 4. Frontend changes (`nowrasbus-app`)

### 4.1 Dependencies + native sync

```bash
npm i @capacitor/preferences @aparajita/capacitor-secure-storage
npx cap sync android
```

`CapacitorHttp` needs **no plugin install and no config** for direct-API use (bundled in
`@capacitor/core`; leaving `plugins.CapacitorHttp.enabled` unset/false is deliberate —
see §4.2). After `npx cap sync android` its native code ships automatically; Phase 0
verifies a real request from the Android app (emulator → `http://10.0.2.2:5000/health`).

⚠️ **Compat spike first (Phase 0):** latest `@aparajita/capacitor-secure-storage` 8.0.1 targets Capacitor 8; this project is Capacitor 9.2. Before building on it: install → `cap sync android` → `npm run cap:run:android` → set/get/remove a token on emulator + confirm ciphertext at rest (inspect `shared_prefs/` via `adb`/`run-as`). If it fails on Cap 9, fallback order: `capacitor-secure-storage-plugin` (verify Cap 9 support) → small custom Kotlin plugin in `android/` wrapping Android Keystore + `SharedPreferences` (the user’s “native way” literally), iOS Keychain companion. Decision gate blocks Phase 2.

### 4.2 API client rewrite (`src/services/api.ts`)

Keep the file/exports views already import, change internals:

- **Transport is `CapacitorHttp.request()` only** (native on Android/iOS; the plugin's
  web implementation falls back to `fetch` under the hood, so browser dev still works
  through the same code path). No direct `fetch(...)` / `XMLHttpRequest` anywhere in
  `src/`. Do **not** enable `plugins.CapacitorHttp.enabled` patching — direct API use
  avoids global-patch surprises (e.g. patched-fetch `Request`-object bugs) and keeps
  exactly one call site to test/mock. No new dependency: bundled with `@capacitor/core`.
- Token source becomes async secure storage with an **in-memory mirror** (loaded at boot, updated on login/refresh/logout) so request signing stays sync-fast.
- `request<T>()` built on `CapacitorHttp.request({ url, method, headers, data, params, connectTimeout, readTimeout })`:
  - `Authorization: Bearer <access>` when present; **timeouts via `connectTimeout`/`readTimeout` (15 s)** — the native direct API has no `AbortSignal`, so drop the `AbortController` design.
  - **Status handling differs from `fetch`:** `CapacitorHttp` resolves with `{ data, status, headers, url }` even for 4xx/5xx — check `status` manually (2xx + `body.success` = OK); it only rejects on transport/native errors (offline, DNS, timeout). Normalize both paths into `ApiError` (transport errors → `status: 0`, user-facing «تعذر الاتصال بالخادم»).
  - `data` is auto-parsed JSON when content-type is JSON, string otherwise — unwrap `{success,data,message}` defensively (accept object or JSON string).
  - Native requests bypass WebView origin/CORS entirely (backend `cors()` only matters for browser dev). Auth is `Bearer`-header based, so the Android WebView-cookie caveat for `CapacitorHttp` does not affect us.
  - `PATCH` (for `/auth/me`) via `CapacitorHttp.patch` / `request({method:'PATCH'})` — supported natively.
  - **401 handling:** if path is not itself an auth call → one refresh attempt → retry original request **once**.
  - **Single-flight refresh:** concurrent 401s share one in-flight `POST /auth/refresh` promise (rotation makes parallel refreshes fatal — second use of old refresh token fails hash check). Queue callers behind it.
  - Refresh success → persist **both** rotated tokens to secure storage + memory mirror.
  - Refresh failure → clear secure tokens + profile cache, reset auth store, navigate `/login?next=<current>` (client emits / store listens; avoid circular imports via callback registration or Pinia store usage inside client after Pinia init).
- Typed `ApiError { status, message }`. Map known backend English messages to Arabic at store/view level (`Invalid email or password` → «البريد الإلكتروني أو كلمة المرور غير صحيحة», `Email not verified` → OTP screen, `409` seat conflict → reload seats with toast).
- New/changed endpoints + types:

| Call | Endpoint | Auth |
|---|---|---|
| `register(input)` | `POST /auth/register` | — |
| `verifyOtp(email, code)` | `POST /auth/verify-otp` | — |
| `resendOtp(email)` | `POST /auth/resend-otp` | — |
| `login(email, password)` | `POST /auth/login` → `{user, accessToken, refreshToken}` | — |
| `refreshSession()` | `POST /auth/refresh` | refresh token |
| `fetchMe()` | `GET /auth/me` | Bearer |
| `updateMe(patch)` | `PATCH /auth/me` | Bearer |
| `changePassword(cur, new)` | `POST /auth/change-password` | Bearer |
| `logout()` | `POST /auth/logout` | Bearer |
| `fetchStations` / `fetchFeaturedTrips` / `searchTrips` | unchanged paths | — |
| `fetchTripSeats(scheduleId, {date, fromStopId, toStopId})` | `GET /trips/:id/seats` | — |
| `createBooking(payload)` | `POST /bookings` | Bearer |
| `fetchMyTickets` / `fetchMyTicket(id)` | `GET /tickets[/:id]` | Bearer |
| `fetchWallet()` | `GET /wallet` | Bearer |
| `fetchOffers` / `validateOffer(code, scheduleId?, price?)` | `GET/POST /offers[/validate]` | — |

Types to add from real backend shapes: `MobileUser`, `TokenPair`, `TripResult` (+ `fromStopId`, `toStopId`, `arrivalTime`, `seatsLeft`, `capacity`, `distanceKm`), `SeatMapResult { seats: {id, seatNumber, status}[] }`, `BookingResult { tickets[], total, status }`, `MyTicket`, `Wallet { balanceEgp, transactions[] }`, `OfferCoupon`.

### 4.3 Auth store rewrite (`src/stores/auth.ts`)

Delete: seed users, plaintext passwords, `registeredEmails`, all `mock*Login`, sync `localStorage` user load, fake tokens.

New shape:

```ts
status: 'unknown' | 'guest' | 'authenticated'   // 'unknown' until hydrate() resolves
user: AuthUser | null
signedIn = computed(() => status === 'authenticated')
hydrate(): Promise<void>        // boot: read secure tokens → if refresh exists, refresh+me → set user; failure → guest
signIn(email, password)         // → tokens to secure storage, user in memory + prefs cache
register(input)                 // → { requiresVerification } (no session yet)
verifyOtp(email, code)          // → session like signIn
resendOtp(email)
signOut()                       // POST /logout best-effort → clear secure+prefs+memory
changePassword(...)             // → backend nulls refresh hash → force local signOut after
```

- `AuthUser` mapping from `MobileUser`: `{ id, name, email, phone ?? '', gender: 'male'|'female'|null }`. Display layer maps gender to Arabic. **Drop `tier`** (§6).
- Boot sequence (`src/main.ts`): `await auth.hydrate()` before `app.mount()` (splash screen covers the wait), so router guard never guesses. Theme also hydrates from prefs before mount (default from `prefers-color-scheme` for first paint, then prefs value).
- Legacy cleanup in hydrate: remove old `nowrasbus.*` `localStorage` keys once (they held mock users/tokens; every existing “session” becomes guest — expected, they were fake).

### 4.4 LoginView rewrite (UI mostly stays)

- Remove `wait(650)`, local `newOtpCode()`, demo-hint boxes (seed credentials + OTP echo).
- `submitLogin` → `await auth.signIn(...)`; on `403 Email not verified` → jump to OTP view prefilled with email.
- `submitRegister` → validate password **≥ 8**, map gender `ذكر→male`/`أنثى→female`, phone `+20…` (backend accepts 6–30 chars), `await auth.register(...)` → OTP view.
- OTP: **6 boxes** (backend generates 6-digit; update the 4-box row, paste handler, resend timer to server error/cooldown). `verifyRegisterOtp` → `auth.verifyOtp`; `resendOtp` → `auth.resendOtp`.
- `forgotPassword`: backend mobile has no reset endpoint (B5). Until it exists, show honest «استعادة كلمة المرور قيد التجهيز» instead of fake success toast.

### 4.5 Screen-by-screen wiring (full scope)

| Screen | Wire to | Notes / drop mock |
|---|---|---|
| `HomeView`, `StationsView` | `fetchStations`, `fetchFeaturedTrips` (done) | Replace silent mock fallback with explicit error/empty + retry. Mock fallback only behind dev flag `VITE_USE_MOCK_FALLBACK=1`. |
| `TripsView` | `searchTrips` + real `TripResult` (stop ids, arrival, seatsLeft exist now) | Tighten `normalize()` to real fields; keep mock only under flag above. |
| `SeatsView` | `GET /trips/:scheduleId/seats?date&fromStopId&toStopId` | Map `seatNumber` → grid (4/row: A B│C D), `status booked→occupied`. **Premium seats have no backend concept** — keep as visual grouping only, no fee (§6). |
| `ReviewView` | `POST /offers/validate` | Real `discountAmount`; drop local `promoDiscount`. |
| `PaymentView` | `POST /bookings {scheduleId, travelDate, fromStopId, toStopId, seatNumbers:number[], couponCode?, paymentMethod}` | `applepay→card` (Android; backend F3 containment rejects `apple_pay` by default). Use **server `total`** on success. `409` → back to seats + refresh. Wallet payment: verify backend path before enabling (mobile `createBooking` marks non-cash paid without wallet debit; real wallet purchase lives under customer-token routes — confirm with backend owner, default to card/cash only). |
| `SuccessView` | booking response ticket numbers | QR = real `ticketNumber`. |
| `TicketsView` + `account.ts` | `GET /mobile/tickets` | Map statuses (`paid/booked→upcoming`, `used→past`). List lacks seat numbers (only `seatId`) — label limitation. **Cancel button:** no mobile cancel endpoint → hide/disable until B5 follow-up (also customer-wallet cancel uses a different token type). |
| `WalletView` | `GET /mobile/wallet` → `balanceEgp`, `transactions` | Read-only. **Top-up has no mobile endpoint** → disable button (remove fake `topUp()`). |
| `OffersView` | `GET /mobile/offers` | Map coupon (`title`, discount label from `discountType/Value`, `validUntil`); tap = copy code. |
| `ProfileView` | `GET/PATCH /auth/me`, `change-password`, `signOut` | Remove `tier` badge. **Delete-account button:** no backend endpoint → either add `DELETE /auth/me` (B5 decision) or relabel to sign-out only; do not claim deletion. |
| `ParcelsView` | — | **No mobile shipping API exists.** Keep mock explicitly labeled demo, or hide behind flag. Out of scope for this plan; needs separate backend endpoints. |

`account.ts` store: tickets/wallet become server-fetched state (no local mutation except optimistic insert from booking response, then refetch).

### 4.6 Router guards (`src/router/index.ts`)

- Add `meta.requiresAuth` to: `tickets`, `wallet`, `booking/review`, `booking/payment`, `booking/success`, and profile-account actions. Public: home, trips, seats browsing, stations, offers, parcels(demo).
- Guard: `status==='unknown'` → wait (hydrate runs pre-mount, so normally resolved); `guest` → `login?next=<fullPath>`. LoginView already honors `next`.
- Keep splash-then-onboarding behavior; after hydrate, unauthenticated users still land home as guests (current UX), protected taps bounce to login.

### 4.7 Other `localStorage` removal

- `theme.ts`: read/write via `prefs.ts`; `toggle()` persists async (fire-and-forget), initial value from prefs after boot-hydrate.
- Final grep gate: `localStorage` zero hits in `src/` except the one-time legacy cleanup in `secure.ts`/`hydrate`.

### 4.8 Android project config

- `AndroidManifest.xml`: `android:allowBackup="false"` (§2). `INTERNET` already present.
- Dev cleartext: native `CapacitorHttp`/OkHttp requests bypass WebView mixed-content and CORS, but **not** Android's cleartext policy — HTTP to dev hosts is still blocked by default on Android 9+. Add `res/xml/network_security_config.xml` permitting cleartext **only** to dev hosts (`10.0.2.2`, LAN `192.168.x.x`) and reference it in debug builds; release/prod = HTTPS only to the real API domain. `.env` per target already documented in `.env.example` (emulator `10.0.2.2:5000`).
- `npm run cap:sync` (android only on Windows) after plugin installs; verify Gradle build.

---

## 5. Phases & acceptance criteria

| Phase | Work | Exit criteria |
|---|---|---|
| **0. Spike** | Install secure-storage plugin; Cap 9 compat check on emulator; verify encrypted-at-rest + persistence across relaunch; verify `CapacitorHttp.request()` reaches `GET /health` from the Android app (emulator `10.0.2.2`, dev cleartext config in place) | Token survives kill/relaunch; `shared_prefs` shows ciphertext; native HTTP returns 200 (WebView `fetch` to same URL expected to fail — confirms decision 4). Fallback plugin/custom-Kotlin decision recorded here if needed. |
| **1. Backend OTP** (parallel w/ 2) | B1–B4 migration, endpoints, tests | Backend `npm run ci` green; curl flow register→verify→login works; unverified login = 403. |
| **2. Frontend storage + api client + auth** | §4.1–4.4, §4.7: storage wrappers, client refresh/single-flight, auth store, LoginView | Register with real email OTP → auto-login; kill/relaunch stays signed in; 15-min access expiry auto-refreshes silently; logout → server-invalidated + local cleared; wrong password/OTP show Arabic errors. |
| **3. Catalog wiring** | §4.5 rows: Home/Stations/Trips/Seats/Offers | No mock data with backend up; backend-down shows error+retry (or flag-gated mock in dev). |
| **4. Booking flow** | Seats→Review(validate)→Payment(createBooking)→Success→Tickets/Wallet/Profile refresh | Real booking appears in Tickets (server), wallet balance reflects server, seat conflict `409` handled. |
| **5. Hardening** | Router guards (§4.6), Android config (§4.8), grep gate (§4.7), README/env docs update | `grep localStorage src/` clean (except legacy cleanup); emulator + physical device pass checklist (§6 testing); type-check/lint/unit green both repos. |

Dependencies: 2 needs 0; 4 needs 1+2 locks; 3 can run parallel to 1.

Rough effort: Phase 0: 0.5 d · 1: 2–3 d (incl. tests) · 2: 2–3 d · 3: 1–2 d · 4: 2 d · 5: 1 d. (One dev, both repos.)

---

## 6. Known mismatches / decisions to confirm during implementation

1. **OTP length:** plan uses **6 digits** (staff pattern) → LoginView 4→6 boxes. Alternative 4-digit matching current UI is weaker; not recommended.
2. **No `tier` on backend user** → remove gold-tier badge from Profile/Home, or add tier/loyalty later. Plan: remove.
3. **Frontend fees (premium 20 EGP, service 10 EGP) have no backend equivalent** — backend price is per-seat `finalPrice`. Plan: drop fees from totals; Success shows server total. Keeping UI-only fees causes charge mismatches.
4. **Wallet payment path unclear** (§4.5 PaymentView): confirm whether mobile `createBooking(paymentMethod:"wallet")` debits wallet or if the separate customer-token wallet flow must be used. Default ship: card/cash only.
5. **`apple_pay` rejected on backend by default (F3 containment)** → map UI Apple Pay to `card` on Android; revisit when payment gateway/F3 flags change.
6. **Missing mobile endpoints** (fake UI today): forgot-password, cancel ticket, wallet top-up, delete account, parcels/shipping, ticket seat numbers in list. Each needs its own backend decision — plan surfaces them, does not invent mocks.
7. **Prod API URL:** `VITE_API_URL` is baked at build time. Release builds need the real HTTPS API origin per environment; document in `.env.example`, never commit prod secrets (backend secrets stay server-side).

---

## 7. Risks

| Risk | Mitigation |
|---|---|
| Secure-storage plugin lags Capacitor 9 | Phase 0 spike gate + named fallbacks (§4.1). |
| WebView `fetch` blocked/masked by mock fallbacks | All traffic via `CapacitorHttp.request()` (§4.2, decision 4); grep gate: no direct `fetch(` in `src/`; Phase 3 removes silent mock fallbacks that hid failures. |
| `CapacitorHttp` resolves on HTTP errors (unlike `fetch` rejection patterns devs expect) | Client checks `status` manually + normalizes transport rejections to `ApiError(status:0)` (§4.2); unit tests cover 401/500/offline shapes. |
| Async token reads break sync call sites (`signedIn` computed, route guard) | Boot-hydrate before mount; in-memory mirror after hydrate. |
| Refresh rotation races (parallel 401s) | Single-flight refresh promise (§4.2) — non-negotiable. |
| OTP mail delivery (SMTP config) blocks manual QA | Verify backend mailer in dev; codes readable in logs/mailpit locally; never in API responses. |
| Users on old mock session | Legacy cleanup signs everyone out once (§4.3) — acceptable, sessions were fake. |

## 8. Testing checklist

- **Backend:** `npm run ci` (tsc + permission check + vitest) incl. new mobile OTP tests (B4).
- **Frontend unit:** api-client single-flight refresh + retry-once + refresh-failure→logout (mock `CapacitorHttp`, not `fetch` — incl. resolved-500 and rejected-transport shapes); auth store register/verify/signOut flows; storage wrappers with mocked plugins; no-`localStorage` and no-direct-`fetch(` greps.
- **Manual (Android emulator + 1 physical phone):** register→OTP email→auto-login; kill/relaunch persistence; airplane-mode errors are readable; access-token expiry (15 m) refreshes transparently; logout from Profile then relaunch = guest; reinstall = guest; booking end-to-end (seat taken by second account → `409` path).
- **Both repos:** type-check + lint green before merge.

## 9. Out of scope

Biometrics (Profile toggle is decorative today), push notifications, live tracking, real payment gateway, English locale, parcels/shipping API, iOS store release (same storage wrapper covers iOS Keychain; iOS build needs macOS per README).

---

*Next step on approval: run Phase 0 spike, then Phase 1 (backend) and Phase 2 (frontend) in parallel.*
