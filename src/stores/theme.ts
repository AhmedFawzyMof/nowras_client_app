import { defineStore } from 'pinia'
import { ref } from 'vue'

const KEY = 'nowrasbus.theme'

export const useThemeStore = defineStore('theme', () => {
  const stored = localStorage.getItem(KEY)
  const dark = ref<boolean>(
    stored ? stored === 'dark' : window.matchMedia?.('(prefers-color-scheme: dark)').matches ?? false,
  )

  function apply(): void {
    document.documentElement.dataset.theme = dark.value ? 'dark' : 'light'
    const meta = document.querySelector<HTMLMetaElement>('meta[name="theme-color"]')
    if (meta) meta.content = dark.value ? '#111318' : '#003468'
  }

  function toggle(): void {
    dark.value = !dark.value
    localStorage.setItem(KEY, dark.value ? 'dark' : 'light')
    apply()
  }

  apply()
  return { dark, toggle, apply }
})
