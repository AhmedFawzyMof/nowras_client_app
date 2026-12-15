import type { CapacitorConfig } from '@capacitor/cli'

const config: CapacitorConfig = {
  appId: 'com.nowrasbus.app',
  appName: 'Nowras Bus',
  webDir: 'dist',
  server: {
    androidScheme: 'https',
  },
  plugins: {
    SplashScreen: {
      launchShowDuration: 800,
      backgroundColor: '#003468',
      showSpinner: false,
    },
    StatusBar: {
      backgroundColor: '#003468',
      style: 'DARK',
    },
  },
}

export default config
