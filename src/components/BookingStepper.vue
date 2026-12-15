<script setup lang="ts">
import MsIcon from './MsIcon.vue'

defineProps<{ current: number }>()
const steps = ['الرحلة', 'المقاعد', 'المراجعة', 'الدفع']
</script>

<template>
  <ol class="stepper" aria-label="خطوات الحجز">
    <template v-for="(label, i) in steps" :key="label">
      <li class="step" :class="{ done: current > i + 1, now: current === i + 1 }">
        <span class="dot">
          <MsIcon v-if="current > i + 1" name="check" :size="16" />
          <template v-else>{{ i + 1 }}</template>
        </span>
        <span class="lbl">{{ label }}</span>
      </li>
      <span v-if="i < steps.length - 1" class="bar" :class="{ done: current > i + 1 }" aria-hidden="true" />
    </template>
  </ol>
</template>

<style scoped>
.stepper {
  display: flex; align-items: center; list-style: none;
  margin: 14px 0 4px; padding: 0;
}
.step { display: flex; align-items: center; gap: 6px; flex: none; }
.dot {
  display: inline-flex; align-items: center; justify-content: center;
  width: 26px; height: 26px; border-radius: 50%;
  background: var(--surface-container); color: var(--on-surface-variant);
  font-size: 13px; font-weight: 800;
}
.step.now .dot { background: var(--primary); color: var(--bg); }
[data-theme='dark'] .step.now .dot { color: #003061; }
.step.done .dot { background: var(--success); color: #fff; }
.lbl { font-size: 12px; font-weight: 700; color: var(--on-surface-variant); }
.step.now .lbl { color: var(--primary); }
.bar { flex: 1; height: 2px; margin-inline: 8px; border-radius: 2px; background: var(--outline-variant); }
.bar.done { background: var(--success); }
</style>
