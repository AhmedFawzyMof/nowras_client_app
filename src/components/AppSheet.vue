<script setup lang="ts">
import MsIcon from './MsIcon.vue'

defineProps<{ open: boolean; title?: string }>()
const emit = defineEmits<{ close: [] }>()
</script>

<template>
  <Teleport to="body">
    <div v-if="open" class="overlay" role="dialog" aria-modal="true" @click.self="emit('close')">
      <div class="sheet">
        <div class="grab" aria-hidden="true" />
        <header v-if="title || $slots.header" class="sheet-head">
          <slot name="header"><h3>{{ title }}</h3></slot>
          <button class="icon-btn plain" type="button" aria-label="إغلاق" @click="emit('close')">
            <MsIcon name="close" />
          </button>
        </header>
        <slot />
      </div>
    </div>
  </Teleport>
</template>

<style scoped>
.overlay {
  position: fixed; inset: 0; z-index: 60;
  background: rgba(10, 15, 25, 0.5);
  display: flex; align-items: flex-end; justify-content: center;
  animation: fade 180ms ease-out;
}
.sheet {
  width: 100%; max-width: 560px; max-height: 88dvh; overflow-y: auto;
  background: var(--surface-lowest); color: var(--on-surface);
  border-radius: 24px 24px 0 0; padding: 10px 20px calc(22px + env(safe-area-inset-bottom));
  animation: up 220ms cubic-bezier(0.2, 0, 0, 1);
}
.grab { width: 42px; height: 5px; border-radius: 99px; background: var(--outline-variant); margin: 4px auto 10px; }
.sheet-head { display: flex; align-items: center; justify-content: space-between; margin-bottom: 10px; }
.sheet-head h3 { font-size: 18px; font-weight: 800; }
@keyframes fade { from { opacity: 0; } }
@keyframes up { from { transform: translateY(48px); opacity: 0.4; } }
</style>
