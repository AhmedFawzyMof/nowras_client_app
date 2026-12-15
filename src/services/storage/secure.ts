/**
 * Secure token storage (native way).
 *
 * Android: @aparajita/capacitor-secure-storage — AES-GCM with a key held in the
 * Android Keystore, ciphertext in app-private SharedPreferences.
 * iOS: Keychain. Web (browser dev only): in-memory only — never localStorage,
 * so a page reload simply starts a fresh guest session during development.
 */
import { Capacitor } from '@capacitor/core'
import { SecureStorage } from '@aparajita/capacitor-secure-storage'

export interface TokenPair {
  accessToken: string
  refreshToken: string
}

const ACCESS_KEY = 'nowrasbus.accessToken'
const REFRESH_KEY = 'nowrasbus.refreshToken'

const memory = new Map<string, string>()
const isNative = () => Capacitor.isNativePlatform()

async function secureGet(key: string): Promise<string | null> {
  if (!isNative()) return memory.get(key) ?? null
  try {
    const value = await SecureStorage.getItem(key)
    return typeof value === 'string' && value.length > 0 ? value : null
  } catch {
    return null
  }
}

async function secureSet(key: string, value: string): Promise<void> {
  if (!isNative()) {
    memory.set(key, value)
    return
  }
  await SecureStorage.setItem(key, value)
}

async function secureRemove(key: string): Promise<void> {
  if (!isNative()) {
    memory.delete(key)
    return
  }
  await SecureStorage.removeItem(key).catch(() => undefined)
}

export async function loadTokens(): Promise<TokenPair | null> {
  const [accessToken, refreshToken] = await Promise.all([
    secureGet(ACCESS_KEY),
    secureGet(REFRESH_KEY),
  ])
  if (!accessToken || !refreshToken) return null
  return { accessToken, refreshToken }
}

export async function saveTokens(pair: TokenPair): Promise<void> {
  await Promise.all([
    secureSet(ACCESS_KEY, pair.accessToken),
    secureSet(REFRESH_KEY, pair.refreshToken),
  ])
}

export async function clearTokens(): Promise<void> {
  await Promise.all([secureRemove(ACCESS_KEY), secureRemove(REFRESH_KEY)])
}

/** One-time migration: drop pre-native-storage localStorage keys (mock sessions). */
export function clearLegacyLocalStorage(): void {
  try {
    for (const key of [
      'nowrasbus.accessToken',
      'nowrasbus.user',
      'nowrasbus.users',
      'nowrasbus.registeredEmails',
      'nowrasbus.theme',
    ]) {
      localStorage.removeItem(key)
    }
  } catch {
    /* storage unavailable (tests/native webview quirks) — nothing to clean */
  }
}
