import { defineStore } from 'pinia'
import { ref } from 'vue'
import { prefGet, prefSet } from '@/services/storage/prefs'

const KEY = 'nowrasbus.theme'

export const useThemeStore = defineStore('theme', () => {
  const dark = ref<boolean>(
    window.matchMedia?.('(prefers-color-scheme: dark)').matches ?? false,
  )

  let hydrated = false

  /** Load the persisted preference (native SharedPreferences on Android). */
  async function hydrate(): Promise<void> {
    if (hydrated) return
    hydrated = true
    const stored = await prefGet(KEY)
    if (stored) dark.value = stored === 'dark'
    apply()
  }

  function apply(): void {
    document.documentElement.dataset.theme = dark.value ? 'dark' : 'light'
    const meta = document.querySelector<HTMLMetaElement>('meta[name="theme-color"]')
    if (meta) meta.content = dark.value ? '#111318' : '#003468'
  }

  function toggle(): void {
    dark.value = !dark.value
    void prefSet(KEY, dark.value ? 'dark' : 'light')
    apply()
  }

  apply()
  return { dark, toggle, apply, hydrate }
})
