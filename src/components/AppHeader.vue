<script setup lang="ts">
import { useThemeStore } from '@/stores/theme'
import { useToastStore } from '@/stores/toast'
import MsIcon from './MsIcon.vue'
import logoUrl from '@/assets/logo.png'

const theme = useThemeStore()
const toast = useToastStore()
</script>

<template>
  <header class="app-header">
    <div class="brand">
      <img :src="logoUrl" alt="النورس باص" class="brand-logo" />
      <div class="brand-text">
        <strong>النورس باص</strong>
        <small dir="ltr">AL-NOURAS BUS</small>
      </div>
    </div>
    <div class="actions">
      <button
        class="icon-btn plain"
        type="button"
        :aria-label="theme.dark ? 'الوضع الفاتح' : 'الوضع الداكن'"
        @click="theme.toggle()"
      >
        <MsIcon :name="theme.dark ? 'light_mode' : 'dark_mode'" />
      </button>
      <button
        class="icon-btn plain has-dot"
        type="button"
        aria-label="التنبيهات"
        @click="toast.show('لا توجد تنبيهات جديدة', 'notifications')"
      >
        <MsIcon name="notifications" />
      </button>
    </div>
  </header>
</template>

<style scoped>
.app-header {
  display: flex; align-items: center; justify-content: space-between;
  padding: 10px 16px 4px;
}
.brand { display: flex; align-items: center; gap: 10px; }
.brand-logo {
  width: 44px; height: 44px; object-fit: contain; border-radius: 12px;
  background: #fff; padding: 3px; flex: none;
}
.brand-text { display: grid; line-height: 1.15; }
.brand-text strong { font-size: 17px; font-weight: 800; color: var(--primary); }
.brand-text small { font-size: 9px; font-weight: 700; letter-spacing: 1.6px; color: var(--on-surface-variant); }
.actions { display: flex; gap: 2px; }
.has-dot { position: relative; }
.has-dot::after {
  content: ''; position: absolute; top: 9px; inset-inline-start: 10px;
  width: 8px; height: 8px; border-radius: 50%;
  background: var(--error); border: 2px solid var(--bg);
}
</style>
