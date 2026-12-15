/**
 * Non-sensitive native preferences.
 *
 * Android: @capacitor/preferences → SharedPreferences. iOS: UserDefaults.
 * Web (browser dev only): in-memory — keeps localStorage out of the app entirely.
 * NEVER store tokens here (plaintext at rest); tokens belong in ./secure.
 */
import { Capacitor } from '@capacitor/core'
import { Preferences } from '@capacitor/preferences'

const memory = new Map<string, string>()
const isNative = () => Capacitor.isNativePlatform()

export async function prefGet(key: string): Promise<string | null> {
  if (!isNative()) return memory.get(key) ?? null
  try {
    const { value } = await Preferences.get({ key })
    return value ?? null
  } catch {
    return null
  }
}

export async function prefSet(key: string, value: string): Promise<void> {
  if (!isNative()) {
    memory.set(key, value)
    return
  }
  try {
    await Preferences.set({ key, value })
  } catch {
    /* best-effort convenience storage */
  }
}

export async function prefRemove(key: string): Promise<void> {
  if (!isNative()) {
    memory.delete(key)
    return
  }
  try {
    await Preferences.remove({ key })
  } catch {
    /* best-effort */
  }
}
