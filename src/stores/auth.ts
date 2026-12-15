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

const EMAILS_KEY = 'nowrasbus.registeredEmails'
const USERS_KEY = 'nowrasbus.users'

export interface StoredUser extends AuthUser {
  password: string
}

function loadUsers(): StoredUser[] {
  try {
    const raw = localStorage.getItem(USERS_KEY)
    if (raw) return JSON.parse(raw) as StoredUser[]
  } catch {
    /* fall through to seed */
  }
  const seed: StoredUser[] = [
    {
      name: 'أحمد محمود',
      phone: '+201002458810',
      email: 'ahmed@example.com',
      gender: 'ذكر',
      tier: 'عضو ذهبي',
      password: '123456',
    },
  ]
  localStorage.setItem(USERS_KEY, JSON.stringify(seed))
  return seed
}

function loadEmails(): string[] {
  try {
    const raw = localStorage.getItem(EMAILS_KEY)
    return raw ? (JSON.parse(raw) as string[]) : []
  } catch {
    return []
  }
}

export const useAuthStore = defineStore('auth', () => {
  const user = ref<AuthUser | null>(loadUser())
  const registeredEmails = ref<string[]>(loadEmails())
  const signedIn = computed(() => Boolean(user.value && getToken()))

  function isRegistered(email: string): boolean {
    const e = email.trim().toLowerCase()
    return registeredEmails.value.includes(e) || user.value?.email.trim().toLowerCase() === e
  }

  function rememberEmail(email: string): void {
    const e = email.trim().toLowerCase()
    if (e && !registeredEmails.value.includes(e)) {
      registeredEmails.value = [...registeredEmails.value, e]
      localStorage.setItem(EMAILS_KEY, JSON.stringify(registeredEmails.value))
    }
  }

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
    if (u.email) rememberEmail(u.email)
    return u
  }

  /** Mock email-OTP login (real endpoint swap-in point). */
  function mockEmailLogin(email: string, profile: { name: string; phone: string; gender: string }): AuthUser {
    const u: AuthUser = {
      name: profile.name.trim(),
      phone: profile.phone,
      email: email.trim(),
      gender: profile.gender,
      tier: 'عضو ذهبي',
    }
    setToken('mock-email-token')
    persist(u)
    rememberEmail(u.email)
    return u
  }

  /** Returning-user login after OTP: reuse stored profile when email matches. */
  function mockReturningLogin(email: string): AuthUser {
    const e = email.trim().toLowerCase()
    if (user.value && user.value.email.trim().toLowerCase() === e) {
      setToken('mock-email-token')
      persist(user.value)
      return user.value
    }
    const local = e.split('@')[0]?.replace(/[._-]+/g, ' ').trim() || 'مستخدم النورس'
    const u: AuthUser = {
      name: local,
      phone: '',
      email: email.trim(),
      gender: 'ذكر',
      tier: 'عضو ذهبي',
    }
    setToken('mock-email-token')
    persist(u)
    rememberEmail(u.email)
    return u
  }

  const storedUsers = ref<StoredUser[]>(loadUsers())

  function saveUsers(): void {
    localStorage.setItem(USERS_KEY, JSON.stringify(storedUsers.value))
  }

  function findUser(email: string): StoredUser | undefined {
    const e = email.trim().toLowerCase()
    return storedUsers.value.find((u) => u.email.trim().toLowerCase() === e)
  }

  function toAuthUser(u: StoredUser): AuthUser {
    const { password: _pw, ...rest } = u
    return rest
  }

  /** Normal email + password login. Throws Error with user-facing Arabic message. */
  function loginWithPassword(email: string, password: string): AuthUser {
    const found = findUser(email)
    if (!found) throw new Error('لا يوجد حساب بهذا البريد الإلكتروني — أنشئ حساباً جديداً أولاً')
    if (found.password !== password) throw new Error('كلمة المرور غير صحيحة — تحقق ثم حاول مرة أخرى')
    const u = toAuthUser(found)
    setToken('mock-email-token')
    persist(u)
    rememberEmail(u.email)
    return u
  }

  /** Normal registration with email + password. Throws if email already taken. */
  function registerWithPassword(input: {
    name: string
    email: string
    phone: string
    gender: string
    password: string
  }): AuthUser {
    if (findUser(input.email)) throw new Error('يوجد حساب بهذا البريد الإلكتروني بالفعل — سجّل دخولك')
    const created: StoredUser = {
      name: input.name.trim(),
      email: input.email.trim(),
      phone: input.phone,
      gender: input.gender,
      tier: 'عضو ذهبي',
      password: input.password,
    }
    storedUsers.value = [...storedUsers.value, created]
    saveUsers()
    const u = toAuthUser(created)
    setToken('mock-email-token')
    persist(u)
    rememberEmail(u.email)
    return u
  }

  function signOut(): void {
    setToken(null)
    user.value = null
    localStorage.removeItem(USER_KEY)
  }

  return { user, signedIn, registeredEmails, isRegistered, mockOtpLogin, mockEmailLogin, mockReturningLogin, loginWithPassword, registerWithPassword, signOut, persist }
})
