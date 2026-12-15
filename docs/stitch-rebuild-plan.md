# Plan — Rebuild app to match `stitch_/` designs

Status: implemented (mock adapters first). Build/lint/unit tests pass; booking + OTP flows browser-verified.
Decisions (confirmed): home = merge `_1` + `_16` · data = mock adapters first, wire real API later · scope = all 16 screens · theme = light + dark.

## 1. Gap summary

Current app (`src/`): Vue 3 + Vite + Pinia + Vue Router (hash) + Capacitor 9, plain CSS, English LTR,
4 routes (`/`, `/trips`, `/tickets`, `/profile`), 4-tab bar. Tickets/Profile dump raw JSON.
API client (`src/services/api.ts`) covers: health, stations, featured trips, trip search, my tickets (raw), email/password login, me.

Stitch (`stitch_/`): 16 Arabic RTL screens + `design_system.md`, Tajawal font, Material Symbols icons,
Tailwind CDN markup (reference only — **not** ported; translate to CSS tokens + scoped styles, no Tailwind dep),
5-tab bar (الرحلات / التذاكر / العروض / المحطات / حسابي), dark-mode toggle, full booking flow, wallet, parcels.

Ignore as non-canonical:
- `apple_hopper_style/`, `careem_style/`, `auto_play_demo/` — style/demo explorations, not screens.
- `asset_8_2x_a96ae7.png`, `asset_9_2x_7d661d.png` — old "Buspass" logo. Replaced by `image_ccbcfe.png` (Nowras logo).

## 2. Screen inventory → routes

| Stitch | Screen | Route (new) | Type |
|---|---|---|---|
| `_6` | Splash (logo, tagline) | splash overlay / `SplashView` | new |
| `_2` | Onboarding ×3 (skip, next, finish) | `/onboarding` | new |
| `_9` | Phone OTP login (3 steps: phone → 4-digit OTP → name/email/gender) + biometric shortcut | `/login` | new, replaces email login in Profile |
| `_16`+`_1` | Home (merged, see §4) | `/` | rewrite `HomeView` |
| `_10` | Search results (trip cards, morning/evening filter, stops, amenities, captain) | `/trips` | rewrite `TripsView` |
| `_12` | Seat map (40 seats, 2+2, premium/occupied, door + WC) | `/booking/:id/seats` | new |
| `_8` | Review booking (customer data, trip timeline, promo code, price breakdown) | `/booking/review` | new |
| `_3` | Payment (Apple Pay sheet, wallet insufficient, cash-at-station, card list) | `/booking/payment` | new |
| `_11` | Booking success (ticket no., QR, paid total) | `/booking/success` | new |
| `_4` | My tickets (tabs: upcoming/past/unpaid, reschedule, cancel→wallet, QR sheet) | `/tickets` | rewrite `TicketsView` |
| `_15` | Wallet (balance, transactions, pay-with-wallet, top-up) | `/wallet` | new |
| `_13` | Offers (category chips, promo cards `NOURAS20`/`ALEX50`/…, copy code) | `/offers` | new |
| `_14` | Stations (city chips, call/location/departures) | `/stations` | new, backed by existing `fetchStations()` |
| `_5` | Parcel companies (quote summary, 5 carriers, select → payment) | `/parcels` (+ quote step) | new |
| `_7` | Profile (gold member, menu, delete-account confirm, hotline 19404) | `/profile` | rewrite `ProfileView` |

Flow screens (`_10,_12,_8,_3,_11`) share: back header + route/date summary + 4-step stepper
(1 الرحلة · 2 المقاعد · 3 المراجعة · 4 الدفع), no bottom tab bar. Tab screens show the 5-tab bar.

## 3. Phase 0 — Foundation

1. **RTL + fonts** (`index.html`): `lang="ar" dir="rtl"`, Tajawal (400/500/700/800) +
   Material Symbols Outlined via Google Fonts, `theme-color #003468`.
   Note: offline/Capacitor risk — keep system-font fallback stack `Tajawal, 'Segoe UI', system-ui, sans-serif`.
2. **Design tokens** (`src/assets/main.css`): CSS variables from `design_system.md` for light + dark
   (`[data-theme="dark"]` on `<html>`), radii (12/16/20/full), spacing (16 page margin, 24 section gap),
   shadow `0 4px 16px rgba(20,28,43,.06)`, border `outline-variant`, motion 100ms state / 200ms enter.
   Palette anchors: primary `#003468`/`#134B8A`, gold `#80561A`/`#FEC47E`, coral `#70000E`,
   success `#0E7A4D`, surfaces `#F9F9FF`/`#F3F3F9`/`#FFFFFF` (dark: `#111318`/`#1A1C20`…).
3. **Theme store**: persisted light/dark, toggle in header, sets `StatusBar` style + theme-color on native.
   Update `capacitor.config.ts` splash/status colors `#093a3c` → `#003468`.
4. **Shared components** (`src/components/`): `AppHeader` (logo, dark toggle, notifications),
   `TabBar` (5 tabs, Material icons, safe-area), `Stepper`, `RouteSummary`, `SearchForm`,
   `TripCard`, `ChipGroup`, `AppButton` (primary/icon), `Sheet`/modal (QR, payment, delete-confirm),
   `Toast`, skeleton + empty/error states. Arabic strings centralized in `src/i18n/ar.ts` (no vue-i18n dep yet).
5. **Stores**: extend `src/stores/app.ts` → search draft (trip type, return date, passengers) +
   parcel draft; new `booking` store (trip, seats, customer, promo, payment method, totals);
   `auth` store (move token handling out of `api.ts`); `theme` store; wallet/tickets mock-backed stores.
6. **Data layer** (`src/services/`): keep existing real calls (stations, featured, search, health).
   Add typed mock adapters (`mock.ts`) behind the same interfaces for: seats, booking create, payment,
   offers/promos, wallet + transactions, parcels/carriers, OTP send/verify. Swap mocks for real
   endpoints later without touching views. Extend `TripResult` defensively (duration, stops[],
   rating, amenities, seatsAvailable, service class, driver).
7. **Assets**: copy `image_ccbcfe.png` logo into `src/assets/` (splash/login/header);
   destination/bus imagery — extract usable URLs from `_16`/`_1` or use icon+gradient cards
   (remote `lh3.googleusercontent.com` URLs may expire; prefer local files).
   QR: add small `qrcode` dep or render deterministic placeholder grid for mock tickets.

RTL details: arrows flip (forward = `←` in RTL), `Intl.DateTimeFormat('ar-EG-u-nu-latn')` keeps
Western numerals + `tabular-nums` for prices/times (ج.م), phone inputs `dir="ltr"`, logical CSS
properties (`margin-inline-start` etc.) where practical.

## 4. Merged home (`_16` + `_1`)

- Header: logo + dark toggle + notifications; greeting «أهلاً بك، أحمد», headline «إلى أين رحلتك القادمة؟»
- Quick actions: التذاكر / شحن طرود / الخطوط
- Search card: trip/parcel toggle, ذهاب فقط/ذهاب وعودة, passengers step, من/إلى + swap, dates, search CTA
  (parcel mode swaps fields to pickup/dropoff addresses, package type, count — feeds `_5`)
- Parcel banner («شحن سريع بين المحافظات») → `/parcels`
- Featured destinations cards (الإسكندرية 190 ج.م…) → prefill search
- Governorate chips + today's departures list («انطلاق اليوم») from featured trips
- Upcoming trip card with boarding QR button (`_16`) — only when signed in / tickets exist
- Live-bus feed + previous-trip star-rating widget (`_1` extras) below, tap a bus → its trip search

## 5. Booking flow

`_10` results → tap trip → `_12` seats (select up to passenger count, premium seats flagged,
sticky summary bar «تأكيد الحجز», toast on confirm) → `_8` review (name/phone, timeline with
rest stop, promo apply with success toast, edit seats) → `_3` payment (method list: Apple Pay,
wallet with insufficient-balance notice, cash-at-station 2h warning; card bottom-sheet mock
mirroring stitch) → `_11` success (ticket id, QR, «الرجوع للصفحة الرئيسية»).
Booking state lives in the `booking` store between steps; direct URL entry without state → redirect home.

## 6. Tab screens

- **Tickets `_4`**: filter tabs (الكل/القادمة/السابقة/لم تدفع), countdown chip on upcoming,
  عرض التذكرة → QR sheet, تغيير الموعد (→ reschedule sheet, mock), إلغاء الحجز → confirm → refund-to-wallet toast.
  Replaces current raw-JSON dump; real data via `fetchMyTickets()` when/alongside mock.
- **Offers `_13`**: chips (الكل/البحر الأحمر/الإسكندرية/جميع الخطوط), نسخ الكود (clipboard + toast), «احجز بهذا الكود» → home with promo preset.
- **Stations `_14`**: city chips, station cards (address, `tel:` call links, location button,
  «عرض الرحلات المغادرة» → search prefilled origin). Real `fetchStations()` with mock fallback.
- **Wallet `_15`**: balance card, احجز برصيد المحفظة CTA, transaction list (+/−), top-up mock sheet.
- **Profile `_7`**: user header (name, phone, موثق, عضو ذهبي), menu rows → wallet/tickets/login,
  toggles (notifications, biometric — stub), invite-code row, language row (stub), hotline `tel:19404`,
  delete-account confirm modal (stub action), sign out. Replaces email/password form; email login
  stays only as fallback under `/login` if backend requires it.
- **Parcels `_5`**: quote summary header (from/to, type, count, تعديل), filter chips,
  carrier cards (النورس إكسبريس/Bosta/EGY POST/Aramex/DHL, price incl. tax, ETA), select → `_3`-style payment mock → success toast/ticket.

## 7. Build order

1. Phase 0 foundation (tokens, RTL, theme, components, stores, mocks) + splash/onboarding/login.
2. Home (merged) + TabBar/AppHeader.
3. Booking flow `_10 → _12 → _8 → _3 → _11`.
4. Tickets, offers, stations, wallet, profile.
5. Parcels.
6. Polish pass.

## 8. Verification (per phase)

- `npm run build` (type-check + vite build), `npm run lint`, `npm run test:unit` (add store/component tests for booking math: seats, promo, totals).
- Visual check at 390px in light **and** dark against the corresponding `stitch_/_N/code.html` render.
- `prefers-reduced-motion` respected; focus-visible states kept; safe-area insets on tab bar/sticky bars.
- Final: `npm run cap:android` sync sanity (splash/status colors), no console errors with backend offline (mock fallback).

## 9. Risks / open items

- Mock shapes (seats, payment, wallet, OTP) will need remapping when real endpoints are documented — adapters isolate this.
- Apple Pay / biometric / face login: UI parity only in v1 (stitch itself mocks the Apple Pay sheet); real integration needs native plugins later.
- Remote stitch images may expire — budget time to localize needed photos.
- Material Symbols is a font-ligature dependency; if offline packaging becomes a problem, swap to inline SVGs per icon (component boundary keeps this cheap).

## 10. Out of scope for first pass

Real payments, real OTP/biometric, live bus tracking server, notifications backend, English locale
(language row is a stub), admin flows.
