<script setup lang="ts">
import { computed } from 'vue'
import { RouterView, useRoute } from 'vue-router'
import { useToastStore } from '@/stores/toast'
import MsIcon from '@/components/MsIcon.vue'

const route = useRoute()
const toast = useToastStore()

const tabs = [
  { to: '/', label: 'الرحلات', icon: 'home' },
  { to: '/tickets', label: 'التذاكر', icon: 'confirmation_number' },
  { to: '/offers', label: 'العروض', icon: 'local_offer' },
  { to: '/stations', label: 'المحطات', icon: 'location_on' },
  { to: '/profile', label: 'حسابي', icon: 'person' },
] as const

const showTabbar = computed(() => !route.meta.hideTabbar)
</script>

<template>
  <div class="shell">
    <RouterView />
    <nav v-if="showTabbar" class="tabbar" aria-label="التنقل الرئيسي">
      <RouterLink
        v-for="tab in tabs"
        :key="tab.to"
        :to="tab.to"
        class="tab"
        exact-active-class="tab-active"
      >
        <MsIcon :name="tab.icon" :size="24" filled />
        <span>{{ tab.label }}</span>
      </RouterLink>
    </nav>
    <Transition name="toast">
      <div v-if="toast.message" class="toast" role="status">
        <MsIcon :name="toast.icon" :size="20" />
        <span>{{ toast.message }}</span>
      </div>
    </Transition>
  </div>
</template>

<style scoped>
.shell { min-height: 100dvh; }
.tabbar {
  position: fixed; left: 50%; transform: translateX(-50%);
  bottom: calc(10px + env(safe-area-inset-bottom));
  width: calc(100% - 24px); max-width: 528px;
  padding: 6px;
  display: grid; grid-template-columns: repeat(5, 1fr);
  background: var(--surface-lowest);
  border: 1px solid var(--outline-variant);
  border-radius: 999px;
  box-shadow: 0 10px 28px rgba(10, 25, 47, 0.16);
  z-index: 20;
}
.tab {
  display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 2px;
  color: var(--on-surface-variant); text-decoration: none;
  font-size: 10px; font-weight: 700;
  padding: 7px 2px 5px; border-radius: 999px;
  transition: color 100ms ease-out, background 100ms ease-out;
}
.tab-active { color: var(--primary); background: var(--surface-container); }
.toast {
  position: fixed; left: 50%; transform: translateX(-50%);
  bottom: calc(var(--tabbar-height) + 20px + env(safe-area-inset-bottom));
  z-index: 80; max-width: calc(100vw - 32px);
  display: flex; align-items: center; gap: 8px;
  background: var(--inverse-surface); color: var(--inverse-on-surface);
  padding: 12px 18px; border-radius: 999px;
  font-size: 14px; font-weight: 700; box-shadow: 0 8px 24px rgba(0,0,0,.25);
}
.toast-enter-active, .toast-leave-active { transition: all 200ms cubic-bezier(0.2,0,0,1); }
.toast-enter-from, .toast-leave-to { opacity: 0; transform: translate(-50%, 12px); }
</style>
