/**
 * BusPass backend client.
 *
 * Transport: CapacitorHttp (native OkHttp/URLSession on Android/iOS) — WebView
 * `fetch` does not work reliably from the Capacitor origin to this API, so no
 * code path here (or anywhere in src/) calls window.fetch directly. On web,
 * CapacitorHttp falls back to fetch internally.
 *
 * Base URL comes from VITE_API_URL (see .env.example). On a physical phone,
 * `localhost` points at the phone itself — point it at your dev machine's LAN
 * IP instead, and for the Android emulator use http://10.0.2.2:5000.
 *
 * Auth: access token (15m) + refresh token (7d, rotating) live in secure
 * storage (see ./storage/secure). A 401 triggers one single-flight refresh and
 * a single retry; refresh failure clears the session and notifies the auth
 * store via the handler registered with setSessionExpiredHandler.
 */
import { CapacitorHttp } from '@capacitor/core'
import { clearTokens, loadTokens, saveTokens, type TokenPair } from './storage/secure'

export const API_URL: string = import.meta.env.VITE_API_URL ?? 'http://localhost:5000'

/** Dev-only: allow views to fall back to stitch mock data when the API is down. */
export const USE_MOCK_FALLBACK: boolean = import.meta.env.VITE_USE_MOCK_FALLBACK === '1'

const TIMEOUT_MS = 15_000

export class ApiError extends Error {
  readonly status: number
  constructor(status: number, message: string) {
    super(message)
    this.name = 'ApiError'
    this.status = status
  }
}

export interface ApiResponse<T> {
  success: boolean
  data: T
  message?: string
}

/* ------------------------------- token state ------------------------------- */

let accessTokenMem: string | null = null
let refreshPromise: Promise<TokenPair> | null = null
let onSessionExpired: (() => void) | null = null

export function setSessionExpiredHandler(handler: (() => void) | null): void {
  onSessionExpired = handler
}

export function getAccessToken(): string | null {
  return accessTokenMem
}

/** Boot: load persisted tokens into the in-memory mirror. Call before first request. */
export async function initTokensFromSecure(): Promise<TokenPair | null> {
  const pair = await loadTokens()
  accessTokenMem = pair?.accessToken ?? null
  return pair
}

async function persistPair(pair: TokenPair): Promise<void> {
  accessTokenMem = pair.accessToken
  await saveTokens(pair)
}

export async function clearSessionTokens(): Promise<void> {
  accessTokenMem = null
  await clearTokens()
}

/* ------------------------------ HTTP transport ------------------------------ */

type Method = 'GET' | 'POST' | 'PATCH'

interface RawResponse {
  status: number
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  data: any
}

function parseBody<T>(data: unknown): ApiResponse<T> | null {
  if (typeof data === 'string') {
    try {
      return JSON.parse(data) as ApiResponse<T>
    } catch {
      return null
    }
  }
  return (data ?? null) as ApiResponse<T> | null
}

async function transport(
  path: string,
  method: Method,
  payload?: unknown,
  params?: Record<string, string | number | undefined>,
  opts: { useAuth?: boolean } = {},
): Promise<RawResponse> {
  const cleanParams: Record<string, string> = {}
  if (params) {
    for (const [k, v] of Object.entries(params)) {
      if (v !== undefined && v !== null) cleanParams[k] = String(v)
    }
  }
  try {
    const res = await CapacitorHttp.request({
      url: `${API_URL}${path}`,
      method,
      headers: {
        'Content-Type': 'application/json',
        ...(opts.useAuth === false
          ? {}
          : accessTokenMem
            ? { Authorization: `Bearer ${accessTokenMem}` }
            : {}),
      },
      ...(payload !== undefined ? { data: payload } : {}),
      ...(Object.keys(cleanParams).length ? { params: cleanParams } : {}),
      connectTimeout: TIMEOUT_MS,
      readTimeout: TIMEOUT_MS,
    })
    return { status: res.status, data: res.data }
  } catch {
    // Native transport failure (offline/DNS/timeout) — CapacitorHttp only
    // rejects here; HTTP error statuses resolve with their status code.
    throw new ApiError(0, 'تعذر الاتصال بالخادم — تحقق من الإنترنت ثم حاول مرة أخرى')
  }
}

async function refreshOnce(): Promise<TokenPair> {
  if (refreshPromise) return refreshPromise
  const doRefresh = async (): Promise<TokenPair> => {
    const stored = await loadTokens()
    const refreshToken = stored?.refreshToken
    if (!refreshToken) throw new ApiError(401, 'انتهت الجلسة — سجّل الدخول مجدداً')
    let res: RawResponse
    try {
      res = await transport(
        '/api/mobile/auth/refresh',
        'POST',
        { refreshToken },
        undefined,
        { useAuth: false },
      )
    } catch {
      await clearSessionTokens()
      onSessionExpired?.()
      throw new ApiError(401, 'انتهت الجلسة — سجّل الدخول مجدداً')
    }
    const body = parseBody<AuthResponse>(res.data)
    const pair: TokenPair | null =
      res.status >= 200 && res.status < 300 && body?.success && body.data?.accessToken && body.data?.refreshToken
        ? { accessToken: body.data.accessToken, refreshToken: body.data.refreshToken }
        : null
    if (!pair) {
      await clearSessionTokens()
      onSessionExpired?.()
      throw new ApiError(401, 'انتهت الجلسة — سجّل الدخول مجدداً')
    }
    await persistPair(pair)
    return pair
  }
  refreshPromise = doRefresh().finally(() => {
    refreshPromise = null
  })
  return refreshPromise
}

async function request<T>(
  path: string,
  method: Method = 'GET',
  payload?: unknown,
  params?: Record<string, string | number | undefined>,
): Promise<T> {
  let res = await transport(path, method, payload, params)
  const isAuthPath = path.includes('/auth/')
  if (res.status === 401 && !isAuthPath) {
    await refreshOnce() // throws ApiError(401) if the session is really dead
    res = await transport(path, method, payload, params)
  }
  const body = parseBody<T>(res.data)
  if (res.status < 200 || res.status >= 300 || !body?.success) {
    throw new ApiError(res.status, body?.message ?? `Request failed (${res.status})`)
  }
  return body.data
}

export const api = {
  get: <T>(path: string, params?: Record<string, string | number | undefined>) =>
    request<T>(path, 'GET', undefined, params),
  post: <T>(path: string, payload: unknown) => request<T>(path, 'POST', payload),
  patch: <T>(path: string, payload: unknown) => request<T>(path, 'PATCH', payload),
}

/* --------------------------------- health ---------------------------------- */

/** GET /health — used to show backend reachability. */
export const checkHealth = () => api.get<unknown>('/health')

/* ---------------------------------- auth ----------------------------------- */

export interface MobileUser {
  id: number
  name: string
  email: string | null
  phone: string | null
  gender: 'male' | 'female' | null
  companyId: number
}

export interface AuthResponse {
  user: MobileUser
  accessToken: string
  refreshToken: string
}

export interface RegisterResponse {
  requiresVerification: true
  email: string
}

export interface RegisterInput {
  name: string
  email: string
  phone?: string
  gender?: 'male' | 'female' | null
  password: string
}

async function adoptSession(data: AuthResponse): Promise<AuthResponse> {
  await persistPair({ accessToken: data.accessToken, refreshToken: data.refreshToken })
  return data
}

export async function login(email: string, password: string): Promise<AuthResponse> {
  return adoptSession(
    await api.post<AuthResponse>('/api/mobile/auth/login', { email, password }),
  )
}

export const register = (input: RegisterInput) =>
  api.post<RegisterResponse>('/api/mobile/auth/register', input)

export async function verifyOtp(email: string, code: string): Promise<AuthResponse> {
  return adoptSession(await api.post<AuthResponse>('/api/mobile/auth/verify-otp', { email, code }))
}

export const resendOtp = (email: string) =>
  api.post<{ sent: true }>('/api/mobile/auth/resend-otp', { email })

export const fetchMe = () => api.get<MobileUser>('/api/mobile/auth/me')

export const updateMe = (patch: {
  name?: string
  phone?: string | null
  gender?: 'male' | 'female' | null
}) => api.patch<MobileUser>('/api/mobile/auth/me', patch)

export const changePassword = (currentPassword: string, newPassword: string) =>
  api.post<unknown>('/api/mobile/auth/change-password', { currentPassword, newPassword })

/** Server-side logout (revokes refresh token), then local clear. Best-effort. */
export async function logout(): Promise<void> {
  try {
    await api.post<unknown>('/api/mobile/auth/logout', {})
  } catch {
    /* offline logout still clears the local session below */
  }
  await clearSessionTokens()
}

/* -------------------------------- stations --------------------------------- */

export interface Station {
  id: number
  name: string
  nameEn: string
  city: string
  address: string
  phone?: string
  stopId?: number | null
  googleMaps?: string | null
  type?: string
}

export const fetchStations = () => api.get<Station[]>('/api/mobile/stations')

/* ---------------------------------- trips ---------------------------------- */

export interface FeaturedTrip {
  id: string
  scheduleId: number
  route: string
  from: string
  to: string
  departureTime: string
  priceEgp: number
  serviceType?: string
  meta?: string
}

export interface FeaturedGroup {
  governorate: string
  trips: FeaturedTrip[]
}

export const fetchFeaturedTrips = () =>
  api.get<FeaturedGroup[]>('/api/mobile/trips/featured')

export interface TripSearchParams {
  from: string
  to: string
  date: string
  passengers: number
}

/** Trip rows vary by backend version — keep display fields defensive. */
export interface TripResult {
  scheduleId?: number
  id?: number | string
  route?: string
  from?: string
  to?: string
  fromStopId?: number | null
  toStopId?: number | null
  departureTime?: string
  arrivalTime?: string | null
  startTime?: string
  priceEgp?: number
  ticketPrice?: number
  serviceType?: string
  seatsLeft?: number
  capacity?: number
  distanceKm?: number | null
  [key: string]: unknown
}

export const searchTrips = (params: TripSearchParams) =>
  api.get<TripResult[]>('/api/mobile/trips/search', {
    from: params.from,
    to: params.to,
    date: params.date,
    passengers: params.passengers,
  })

export interface TripSeat {
  id: number
  seatNumber: number
  status: string
}

export interface TripSeatsResult {
  scheduleId: number
  date: string
  capacity: number
  seats: TripSeat[]
}

export const fetchTripSeats = (
  scheduleId: number,
  params: { date: string; fromStopId?: number | null; toStopId?: number | null },
) =>
  api.get<TripSeatsResult>(`/api/mobile/trips/${scheduleId}/seats`, {
    date: params.date,
    fromStopId: params.fromStopId ?? undefined,
    toStopId: params.toStopId ?? undefined,
  })

/* ------------------------------ booking/tickets ----------------------------- */

export interface CreateBookingPayload {
  scheduleId: number
  travelDate: string
  fromStopId: number
  toStopId: number
  seatNumbers: number[]
  couponCode?: string
  paymentMethod: 'wallet' | 'card' | 'cash'
}

export interface BookingTicket {
  id: number
  ticketNumber: string
  status: string
  travelDate: string
  seatId: number | null
  finalPrice: string
}

export interface BookingResult {
  bookingId: number
  tickets: BookingTicket[]
  total: number
  status: string
}

export const createBooking = (payload: CreateBookingPayload) =>
  api.post<BookingResult>('/api/mobile/bookings', payload)

export interface MyTicket {
  id: number
  ticketNumber: string | null
  status: string
  travelDate: string
  price: string | number
  from: string | null
  to: string | null
  fromStopId: number | null
  toStopId: number | null
  scheduleId: number
  seatId: number | null
  createdAt: string
}

export const fetchMyTickets = () => api.get<MyTicket[]>('/api/mobile/tickets')
export const fetchMyTicket = (id: number) => api.get<MyTicket>(`/api/mobile/tickets/${id}`)

/* ---------------------------------- wallet ---------------------------------- */

export interface WalletTransaction {
  id: string
  type: 'credit' | 'debit'
  amountEgp: number
  title: string
  date: string
  ticketId: number | null
}

export interface WalletResult {
  currency: string
  balanceEgp: number
  availableBalance: number
  transactions: WalletTransaction[]
}

export const fetchWallet = () => api.get<WalletResult>('/api/mobile/wallet')

/* ---------------------------------- offers ---------------------------------- */

export interface OfferCoupon {
  id: number
  code: string
  title: string
  description: string | null
  discountType: string
  discountValue: string | number
  maxDiscountAmount: string | null
  minTicketAmount?: string | null
  validFrom: string | null
  validUntil: string | null
}

export const fetchOffers = () => api.get<OfferCoupon[]>('/api/mobile/offers')

export interface ValidateOfferResult {
  valid: boolean
  message?: string
  code?: string
  discountAmount?: number
}

export const validateOffer = (code: string, scheduleId?: number, price?: number) =>
  api.post<ValidateOfferResult>('/api/mobile/offers/validate', {
    code,
    ...(scheduleId !== undefined ? { scheduleId } : {}),
    ...(price !== undefined ? { price } : {}),
  })
