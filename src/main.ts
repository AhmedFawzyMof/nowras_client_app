import './assets/main.css'

import { createApp } from 'vue'
import { createPinia } from 'pinia'
import { Capacitor } from '@capacitor/core'
import { SplashScreen } from '@capacitor/splash-screen'
import { StatusBar, Style } from '@capacitor/status-bar'

import App from './App.vue'
import router from './router'
import { useAuthStore } from './stores/auth'
import { useThemeStore } from './stores/theme'

async function bootstrap(): Promise<void> {
  const app = createApp(App)

  app.use(createPinia())
  // Hydrate persisted prefs + secure-storage session before first render so
  // the router guard and theme never flash a wrong initial state.
  await useThemeStore().hydrate()
  await useAuthStore().hydrate()
  app.use(router)
  app.mount('#app')

  if (Capacitor.isNativePlatform()) {
    void StatusBar.setStyle({ style: Style.Dark }).catch(() => undefined)
    void SplashScreen.hide().catch(() => undefined)
  }
}

void bootstrap()
