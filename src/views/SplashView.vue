<script setup lang="ts">
import { onMounted } from 'vue'
import { useRouter } from 'vue-router'
import logoUrl from '@/assets/logo.png'
import heroBusUrl from '@/assets/images/hero-bus.jpg'
import buspassUrl from '@/assets/images/buspass-light.png'

const router = useRouter()

onMounted(() => {
  const t = setTimeout(() => {
    // Onboarding always follows the splash on every app load.
    void router.replace({ name: 'onboarding' })
  }, 1700)
  return () => clearTimeout(t)
})
</script>

<template>
  <main class="splash">
    <img class="bg" :src="heroBusUrl" alt="" />
    <div class="glow" aria-hidden="true" />
    <div class="center">
      <img :src="logoUrl" alt="النورس باص" class="logo" />
      <p class="tagline">تجربة سفر فاخرة ومريحة في كل رحلة</p>
      <div class="loader" aria-hidden="true"><span /></div>
    </div>
    <div class="powered">
      <span class="powered-by" dir="ltr">POWERED BY</span>
      <img class="buspass-logo" :src="buspassUrl" alt="BusPass" />
    </div>
  </main>
</template>

<style scoped>
.splash {
  min-height: 100dvh;
  background: var(--hero-grad);
  color: #fff;
  display: flex; flex-direction: column; align-items: center; justify-content: center;
  position: relative; overflow: hidden;
  padding: 24px;
}
.bg {
  position: absolute; inset: 0; width: 100%; height: 100%;
  object-fit: cover; object-position: 32% 42%;
}
.splash::after {
  content: ''; position: absolute; inset: 0;
  background: linear-gradient(180deg, rgba(0, 52, 104, 0.62) 0%, rgba(0, 52, 104, 0.78) 55%, rgba(0, 34, 66, 0.95) 100%);
}
.glow { z-index: 1; pointer-events: none;
  position: absolute; width: 420px; height: 420px; border-radius: 50%;
  background: radial-gradient(circle, rgba(254, 196, 126, 0.28), transparent 65%);
  top: -120px; inset-inline-end: -120px;
}
.center { display: grid; justify-items: center; gap: 18px; animation: page-in 500ms cubic-bezier(0.2,0,0,1); text-align: center; position: relative; z-index: 2; }
.logo {
  width: 168px; height: 168px; object-fit: contain;
  background: #fff; border-radius: 36px; padding: 14px;
  box-shadow: 0 18px 44px rgba(0, 0, 0, 0.3);
}
.tagline { font-size: 18px; font-weight: 700; margin: 0; max-width: 280px; line-height: 1.6; }
.loader { width: 120px; height: 4px; border-radius: 99px; background: rgba(255,255,255,.25); overflow: hidden; }
.loader span { display: block; height: 100%; width: 40%; border-radius: 99px; background: var(--secondary-container); animation: load 1.1s ease-in-out infinite; }
@keyframes load { 0% { transform: translateX(160%);} 100% { transform: translateX(-320%);} }
.powered {
  position: absolute; z-index: 2; bottom: calc(22px + env(safe-area-inset-bottom));
  display: grid; justify-items: center; gap: 5px;
}
.powered-by { font-size: 9px; font-weight: 700; letter-spacing: 3px; color: #9db8d8; }
.buspass-logo { height: 27px; width: auto; display: block; }
</style>
