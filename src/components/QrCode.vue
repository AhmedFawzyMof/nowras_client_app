<script setup lang="ts">
import { computed } from 'vue'

const props = withDefaults(defineProps<{ value: string; size?: number }>(), { size: 168 })
const N = 21

const cells = computed<boolean[]>(() => {
  let seed = 7
  for (const ch of props.value) seed = (seed * 31 + ch.charCodeAt(0)) >>> 0
  const rand = () => {
    seed = (seed * 1664525 + 1013904223) >>> 0
    return seed / 4294967296
  }
  const finder = (x: number, y: number) =>
    (x < 7 && y < 7) || (x >= N - 7 && y < 7) || (x < 7 && y >= N - 7)
  const inFinder = (x: number, y: number) => {
    const local = (lx: number, ly: number) =>
      lx >= 0 && lx < 7 && ly >= 0 && ly < 7 && (lx === 0 || lx === 6 || ly === 0 || ly === 6 || (lx >= 2 && lx <= 4 && ly >= 2 && ly <= 4))
    return (
      local(x, y) ||
      local(x - (N - 7), y) ||
      local(x, y - (N - 7))
    )
  }
  return Array.from({ length: N * N }, (_, i) => {
    const x = i % N
    const y = Math.floor(i / N)
    if (finder(x, y)) return inFinder(x, y)
    return rand() > 0.52
  })
})
</script>

<template>
  <div
    class="qr"
    :style="{ width: `${size}px`, height: `${size}px` }"
    role="img"
    :aria-label="`QR: ${value}`"
  >
    <span
      v-for="(on, i) in cells"
      :key="i"
      class="qr-cell"
      :class="{ on }"
    />
  </div>
</template>

<style scoped>
.qr {
  display: grid;
  grid-template-columns: repeat(21, 1fr);
  background: #fff;
  padding: 10px;
  border-radius: 12px;
  border: 1px solid var(--outline-variant);
}
.qr-cell { aspect-ratio: 1; }
.qr-cell.on { background: #111318; border-radius: 1px; }
</style>
