# Nowras Bus

Vue 3 + TypeScript + Vite mobile app wrapped with
[Capacitor](https://capacitorjs.com/) (`com.nowrasbus.app`), talking to the
BusPass backend in the sibling repo (`../buspass_backend`, port 5000 by default).

## Setup

```bash
cp .env.example .env   # adjust VITE_API_URL for your device (see file notes)
npm install
npm run dev            # web dev server on http://0.0.0.0:5173
```

The backend must be running (`npm run dev` in `../buspass_backend`) for live data.
The home screen shows a backend reachability indicator (`GET /health`).

## API used (`src/services/api.ts`)

All calls go through `VITE_API_URL` and unwrap `{ success, data }`. Transport is
**`CapacitorHttp`** (native HTTP on Android/iOS) — WebView `fetch` does not work
reliably from the Capacitor origin, so the app never calls `window.fetch` directly.

| Call | Endpoint |
| --- | --- |
| Health check | `GET /health` |
| Stations | `GET /api/mobile/stations` |
| Featured trips | `GET /api/mobile/trips/featured` |
| Trip search | `GET /api/mobile/trips/search?from&to&date&passengers` |
| Seat map | `GET /api/mobile/trips/:scheduleId/seats?date&fromStopId&toStopId` |
| Offers | `GET /api/mobile/offers`, `POST /api/mobile/offers/validate` |
| Register (OTP-gated) | `POST /api/mobile/auth/register` → `POST /auth/verify-otp` / `POST /auth/resend-otp` |
| Sign in | `POST /api/mobile/auth/login` |
| Refresh session | `POST /api/mobile/auth/refresh` (rotating, single-flight on 401) |
| Current user | `GET /api/mobile/auth/me`, `PATCH /auth/me` (Bearer token) |
| Change password | `POST /api/mobile/auth/change-password` (forces re-login) |
| Sign out | `POST /api/mobile/auth/logout` (Bearer token) |
| Book | `POST /api/mobile/bookings` (Bearer token) |
| My tickets | `GET /api/mobile/tickets` (Bearer token) |
| Wallet | `GET /api/mobile/wallet` (Bearer token) |

Auth tokens (access 15m + rotating refresh 7d) live **only** in secure storage
(`@aparajita/capacitor-secure-storage`: Android Keystore-backed encrypted
preferences; iOS Keychain) — never `localStorage`. Non-sensitive prefs (theme,
cached profile) use `@capacitor/preferences` (SharedPreferences on Android).

Backend note: mobile register now requires email OTP verification — apply the
`20271215000000_mobile_client_email_verification` migration in `buspass_backend`
(`npm run db:migrate`) before running the dev server against an existing DB.
Existing app accounts with a password were backfilled as verified; they (and any
session holding an old bcrypt-hashed refresh token) sign in once more.

## Screens

- **Home** (`/`) — route search card (stations autocomplete via datalist),
  featured trips.
- **Trips** (`/trips`) — search results for the chosen route/date.
- **Tickets** (`/tickets`) — signed-in user's tickets.
- **Profile** (`/profile`) — mobile-API sign-in / account view.

Routing uses hash history so deep links work inside the Capacitor WebView.

## Native (Capacitor)

Native projects live in `android/` and `ios/` (app id `com.nowrasbus.app`).
Config is in `capacitor.config.ts` (`webDir: dist`, splash + status bar).

```bash
npm run cap:sync         # sync web build into native projects
npm run cap:android      # build web, sync, open Android Studio
npm run cap:run:android  # build web, sync, run on connected device/emulator
npm run cap:ios          # build web, sync, open Xcode (macOS only to build)
```

Android builds need the Android SDK / JDK 21+; iOS builds need macOS + Xcode.
From the CLI, point Gradle at them explicitly (e.g. Android Studio's bundled
JDK 21 JBR): `set JAVA_HOME=C:\Program Files\Android\Android Studio\jbr` and
`set ANDROID_HOME=%LOCALAPPDATA%\Android\Sdk` before `gradlew assembleDebug`.
The `ios/` project was generated on Windows — building it requires a Mac.
Note: plain `npx cap sync` (both platforms) currently fails on Windows when
creating the iOS SPM symlink (`EPERM ... capacitor-ios`) unless Windows
Developer Mode / an elevated shell is enabled. `npx cap sync android` works
as-is; run the full sync on macOS before an iOS build.

For the Android emulator, set `VITE_API_URL=http://10.0.2.2:5000` in `.env`
(`localhost` inside the emulator is the emulator itself).

## Scripts

```bash
npm run dev          # Vite dev server
npm run build        # type-check + production build to dist/
npm run build-only   # production build only
npm run type-check   # vue-tsc
npm run lint         # oxlint + eslint
npm run test:unit    # vitest
```

## Project layout

```
src/
  services/api.ts    backend client + endpoints + types
  stores/app.ts      Pinia store (trip search draft)
  views/             Home, Trips, Tickets, Profile
  router/            hash-history routes
  assets/main.css    design tokens + base styles
android/  ios/       generated Capacitor native projects
capacitor.config.ts  app id, webDir, splash/status-bar config
```
