import { defineStore } from 'pinia'
import { computed, ref } from 'vue'
import {
  ApiError,
  changePassword as apiChangePassword,
  clearSessionTokens,
  fetchMe,
  initTokensFromSecure,
  login as apiLogin,
  logout as apiLogout,
  register as apiRegister,
  resendOtp as apiResendOtp,
  setSessionExpiredHandler,
  updateMe as apiUpdateMe,
  verifyOtp as apiVerifyOtp,
  type AuthResponse,
  type MobileUser,
  type RegisterInput,
  type RegisterResponse,
} from '@/services/api'
import { prefGet, prefRemove, prefSet } from '@/services/storage/prefs'
import { clearLegacyLocalStorage } from '@/services/storage/secure'

export interface AuthUser {
  id: number
  name: string
  email: string
  phone: string
  gender: 'male' | 'female' | null
}

export type AuthStatus = 'unknown' | 'guest' | 'authenticated'

const PROFILE_CACHE_KEY = 'nowrasbus.profileCache'

function toAuthUser(u: MobileUser): AuthUser {
  return {
    id: u.id,
    name: u.name,
    email: u.email ?? '',
    phone: u.phone ?? '',
    gender: u.gender ?? null,
  }
}

/** Map backend (mostly English) auth errors to user-facing Arabic copy. */
export function toArabicAuthError(error: unknown, fallback: string): string {
  const message = error instanceof Error ? error.message : ''
  const status = error instanceof ApiError ? error.status : 0
  if (status === 0) return 'تعذر الاتصال بالخادم — تحقق من الإنترنت ثم حاول مرة أخرى'
  if (/invalid email or password/i.test(message)) return 'البريد الإلكتروني أو كلمة المرور غير صحيحة'
  if (/email already registered/i.test(message)) return 'يوجد حساب بهذا البريد الإلكتروني بالفعل — سجّل دخولك'
  if (/email not verified/i.test(message)) return 'بريدك الإلكتروني غير موثّق بعد — أدخل رمز التحقق أولاً'
  if (/invalid verification code/i.test(message)) return 'رمز التحقق غير صحيح — تحقق من الرمز ثم حاول مرة أخرى'
  if (/expired/i.test(message)) return 'انتهت صلاحية رمز التحقق — اطلب رمزاً جديداً'
  if (/too many/i.test(message)) return 'محاولات كثيرة — اطلب رمز تحقق جديد بعد قليل'
  if (/no pending verification/i.test(message)) return 'اطلب رمز تحقق جديد أولاً'
  if (/already verified/i.test(message)) return 'بريدك الإلكتروني موثّق بالفعل — سجّل دخولك'
  if (/account not found/i.test(message)) return 'لا يوجد حساب بهذا البريد الإلكتروني'
  if (/wait before/i.test(message)) return 'انتظر قليلاً قبل طلب رمز جديد'
  if (/current password/i.test(message)) return 'كلمة المرور الحالية غير صحيحة'
  if (/must be different/i.test(message)) return 'كلمة المرور الجديدة يجب أن تكون مختلفة عن الحالية'
  // Backend messages that are already Arabic (offers etc.) pass through as-is.
  if (/[؀-ۿ]/.test(message)) return message
  return message && message.length < 120 ? message : fallback
}

export const useAuthStore = defineStore('auth', () => {
  const user = ref<AuthUser | null>(null)
  const status = ref<AuthStatus>('unknown')
  const signedIn = computed(() => status.value === 'authenticated' && Boolean(user.value))

  let hydrated = false

  // Refresh-token death (revoked/expired on server) → drop to guest everywhere.
  setSessionExpiredHandler(() => {
    user.value = null
    status.value = 'guest'
    void prefRemove(PROFILE_CACHE_KEY)
  })

  async function cacheProfile(u: AuthUser): Promise<void> {
    await prefSet(PROFILE_CACHE_KEY, JSON.stringify(u))
  }

  async function applySession(resp: AuthResponse): Promise<AuthUser> {
    const u = toAuthUser(resp.user)
    user.value = u
    status.value = 'authenticated'
    await cacheProfile(u)
    return u
  }

  /** Boot hydration: secure tokens → /me (auto-refreshes via api client). Idempotent. */
  async function hydrate(): Promise<void> {
    if (hydrated) return
    hydrated = true
    clearLegacyLocalStorage()
    let hadTokens = false
    try {
      const pair = await initTokensFromSecure()
      hadTokens = Boolean(pair?.refreshToken)
      if (!pair) {
        status.value = 'guest'
        return
      }
      const me = await fetchMe()
      user.value = toAuthUser(me)
      status.value = 'authenticated'
      await cacheProfile(user.value)
    } catch (error) {
      if (error instanceof ApiError && error.status === 0 && hadTokens) {
        // Offline at boot: keep the cached profile usable, tokens stay secure.
        const cached = await prefGet(PROFILE_CACHE_KEY)
        if (cached) {
          try {
            user.value = JSON.parse(cached) as AuthUser
            status.value = 'authenticated'
            return
          } catch {
            /* fall through to guest */
          }
        }
      }
      user.value = null
      status.value = 'guest'
    }
  }

  async function signIn(email: string, password: string): Promise<AuthUser> {
    return applySession(await apiLogin(email.trim(), password))
  }

  async function register(input: RegisterInput): Promise<RegisterResponse> {
    return apiRegister({
      ...input,
      name: input.name.trim(),
      email: input.email.trim(),
      phone: input.phone?.trim() || undefined,
    })
  }

  async function verifyOtp(email: string, code: string): Promise<AuthUser> {
    return applySession(await apiVerifyOtp(email.trim(), code.trim()))
  }

  async function resendOtp(email: string): Promise<void> {
    await apiResendOtp(email.trim())
  }

  async function refreshUser(): Promise<AuthUser> {
    const u = toAuthUser(await fetchMe())
    user.value = u
    status.value = 'authenticated'
    await cacheProfile(u)
    return u
  }

  async function updateProfile(patch: {
    name?: string
    phone?: string | null
    gender?: 'male' | 'female' | null
  }): Promise<AuthUser> {
    const u = toAuthUser(await apiUpdateMe(patch))
    user.value = u
    await cacheProfile(u)
    return u
  }

  /** Backend nulls the refresh hash on password change → every session must re-login. */
  async function changePassword(currentPassword: string, newPassword: string): Promise<void> {
    await apiChangePassword(currentPassword, newPassword)
    await signOut()
  }

  async function signOut(): Promise<void> {
    try {
      await apiLogout()
    } catch {
      await clearSessionTokens()
    }
    user.value = null
    status.value = 'guest'
    await prefRemove(PROFILE_CACHE_KEY)
  }

  return {
    user,
    status,
    signedIn,
    hydrate,
    signIn,
    register,
    verifyOtp,
    resendOtp,
    refreshUser,
    updateProfile,
    changePassword,
    signOut,
  }
})
