<script setup lang="ts">
withDefaults(
  defineProps<{ name: string; size?: number; filled?: boolean; flip?: boolean }>(),
  { size: 24, filled: false, flip: false },
)
</script>

<template>
  <span
    class="ms"
    :class="{ 'ms-filled': filled, 'rtl-flip': flip }"
    :style="{ fontSize: `${size}px`, width: `${size}px`, height: `${size}px` }"
    aria-hidden="true"
    >{{ name }}</span
  >
</template>
