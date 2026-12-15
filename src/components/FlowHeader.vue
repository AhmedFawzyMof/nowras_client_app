<script setup lang="ts">
import { useRouter } from 'vue-router'
import MsIcon from './MsIcon.vue'
import logoUrl from '@/assets/logo.png'

withDefaults(defineProps<{ title: string; subtitle?: string; to?: string }>(), { subtitle: '' })
const router = useRouter()
function back(): void {
  if (window.history.length > 1) router.back()
  else void router.push('/')
}
</script>

<template>
  <header class="flow-hero">
    <div class="flow-row">
      <button class="icon-btn back-btn" type="button" aria-label="رجوع" @click="back">
        <MsIcon name="arrow_forward" flip />
      </button>
      <h1 class="flow-title">{{ title }}</h1>
      <img class="bird" :src="logoUrl" alt="النورس باص" />
    </div>
    <div v-if="subtitle" class="route-pill">{{ subtitle }}</div>
    <slot />
  </header>
</template>

<style scoped>
.flow-hero {
  background: var(--hero-grad);
  color: #fff;
  margin: -16px -16px 0;
  padding: 16px 16px 18px;
}
.flow-row { display: flex; align-items: center; gap: 10px; }
.back-btn {
  background: rgba(255, 255, 255, 0.14);
  border: 1px solid rgba(255, 255, 255, 0.22);
  color: #fff;
  box-shadow: none;
}
.flow-title { flex: 1; font-size: 20px; font-weight: 800; }
.bird {
  width: 42px; height: 34px; object-fit: cover; object-position: top center;
  border-radius: 10px; background: #fff; padding: 2px; flex: none;
}
.route-pill {
  margin-top: 14px;
  background: rgba(255, 255, 255, 0.13);
  border: 1px solid rgba(255, 255, 255, 0.16);
  border-radius: var(--radius-lg);
  padding: 11px 14px;
  font-size: 15px; font-weight: 800; color: #fff;
}
</style>
