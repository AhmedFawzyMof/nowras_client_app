/**
 * BusPass backend client.
 *
 * Base URL comes from VITE_API_URL (see .env.example). On a physical phone,
 * `localhost` points at the phone itself — point it at your dev machine's LAN
 * IP instead, and for the Android emulator use http://10.0.2.2:5000.
 */
export const API_URL: string = import.meta.env.VITE_API_URL ?? 'http://localhost:5000'

const TOKEN_KEY = 'nowrasbus.accessToken'

export interface ApiResponse<T> {
  success: boolean
  data: T
  message?: string
}

export function getToken(): string | null {
  return localStorage.getItem(TOKEN_KEY)
}

export function setToken(token: string | null): void {
  if (token) localStorage.setItem(TOKEN_KEY, token)
  else localStorage.removeItem(TOKEN_KEY)
}

async function request<T>(path: string, init: RequestInit = {}): Promise<T> {
  const token = getToken()
  const res = await fetch(`${API_URL}${path}`, {
    ...init,
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...init.headers,
    },
  })
  const body = (await res.json().catch(() => null)) as ApiResponse<T> | null
  if (!res.ok || !body?.success) {
    throw new Error(body?.message ?? `Request failed (${res.status})`)
  }
  return body.data
}

export const api = {
  get: <T>(path: string) => request<T>(path),
  post: <T>(path: string, payload: unknown) =>
    request<T>(path, { method: 'POST', body: JSON.stringify(payload) }),
}

/** GET /health — used to show backend reachability on the home screen. */
export const checkHealth = () => api.get<unknown>('/health')

export interface Station {
  id: number
  name: string
  nameEn: string
  city: string
  address: string
  phone?: string
  stopId?: number | null
}

export const fetchStations = () => api.get<Station[]>('/api/mobile/stations')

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
  departureTime?: string
  startTime?: string
  priceEgp?: number
  ticketPrice?: number
  serviceType?: string
  [key: string]: unknown
}

export const searchTrips = (params: TripSearchParams) => {
  const qs = new URLSearchParams({
    from: params.from,
    to: params.to,
    date: params.date,
    passengers: String(params.passengers),
  })
  return api.get<TripResult[]>(`/api/mobile/trips/search?${qs.toString()}`)
}

export const fetchMyTickets = () => api.get<unknown>('/api/mobile/tickets')

export interface LoginResponse {
  accessToken?: string
  token?: string
  [key: string]: unknown
}

export async function login(email: string, password: string): Promise<LoginResponse> {
  const data = await api.post<LoginResponse>('/api/mobile/auth/login', { email, password })
  const token = data.accessToken ?? data.token
  if (token) setToken(token)
  return data
}

export const fetchMe = () => api.get<Record<string, unknown>>('/api/mobile/auth/me')

export function logout(): void {
  setToken(null)
}
