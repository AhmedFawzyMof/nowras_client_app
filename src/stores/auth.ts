import { defineStore } from 'pinia'
import { computed, ref } from 'vue'
import { getToken, setToken } from '@/services/api'

export interface AuthUser {
  name: string
  phone: string
  email: string
  gender: string
  tier: string
}

const USER_KEY = 'nowrasbus.user'

function loadUser(): AuthUser | null {
  try {
    const raw = localStorage.getItem(USER_KEY)
    return raw ? (JSON.parse(raw) as AuthUser) : null
  } catch {
    return null
  }
}

export const useAuthStore = defineStore('auth', () => {
  const user = ref<AuthUser | null>(loadUser())
  const signedIn = computed(() => Boolean(user.value && getToken()))

  function persist(u: AuthUser): void {
    user.value = u
    localStorage.setItem(USER_KEY, JSON.stringify(u))
  }

  /** Mock OTP login (real endpoint swap-in point). */
  function mockOtpLogin(phone: string, profile?: Partial<AuthUser>): AuthUser {
    const u: AuthUser = {
      name: profile?.name?.trim() || 'أحمد محمود',
      phone,
      email: profile?.email?.trim() || '',
      gender: profile?.gender || 'ذكر',
      tier: 'عضو ذهبي',
    }
    setToken('mock-otp-token')
    persist(u)
    return u
  }

  function signOut(): void {
    setToken(null)
    user.value = null
    localStorage.removeItem(USER_KEY)
  }

  return { user, signedIn, mockOtpLogin, signOut, persist }
})
