<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useBookingStore } from '@/stores/booking'
import { useToastStore } from '@/stores/toast'
import { USE_MOCK_FALLBACK, fetchTripSeats, type TripSeat } from '@/services/api'
import { mockSeats, type SeatInfo } from '@/services/mock'

const COLS = ['A', 'B', 'C', 'D'] as const

function mapSeat(s: TripSeat): SeatInfo {
  const row = Math.ceil(s.seatNumber / 4)
  const col = COLS[(s.seatNumber - 1) % 4] ?? 'A'
  return {
    id: `${row}${col}`,
    row,
    col,
    seatNumber: s.seatNumber,
    status: s.status === 'booked' ? 'occupied' : row <= 2 ? 'premium' : 'available',
  }
}
import { addMinutesToTime, formatPrice } from '@/utils/format'
import FlowHeader from '@/components/FlowHeader.vue'
import BookingStepper from '@/components/BookingStepper.vue'
import MsIcon from '@/components/MsIcon.vue'

const route = useRoute()
const router = useRouter()
const booking = useBookingStore()
const toast = useToastStore()

const maxSeats = computed(() => Number(route.query.passengers ?? 1) || 1)
const trip = computed(() => booking.trip)
const rows = computed(() => {
  const map = new Map<number, SeatInfo[]>()
  for (const s of booking.seats) {
    const r = map.get(s.row) ?? []
    r.push(s)
    map.set(s.row, r)
  }
  return [...map.entries()].sort((a, b) => a[0] - b[0])
})

const loadingSeats = ref(true)
const seatsError = ref(false)

async function loadSeats(): Promise<void> {
  const trip = booking.trip
  if (!trip) return
  loadingSeats.value = true
  seatsError.value = false
  try {
    const res = await fetchTripSeats(trip.scheduleId, {
      date: trip.date,
      fromStopId: trip.fromStopId,
      toStopId: trip.toStopId,
    })
    booking.seats = res.seats.map(mapSeat).sort((a, b) => a.seatNumber - b.seatNumber)
    booking.selectedSeatIds = []
  } catch {
    if (USE_MOCK_FALLBACK) {
      booking.seats = mockSeats(trip.key)
      booking.selectedSeatIds = []
    } else {
      seatsError.value = true
    }
  } finally {
    loadingSeats.value = false
  }
}

onMounted(() => {
  if (!booking.trip) {
    void router.replace('/')
    return
  }
  void loadSeats()
})

function seatClass(s: SeatInfo): string {
  if (booking.selectedSeatIds.includes(s.id)) return 'selected'
  return s.status
}

function tapSeat(s: SeatInfo): void {
  if (s.status === 'occupied') return
  const ok = booking.toggleSeat(s.id, maxSeats.value)
  if (!ok) toast.show(`يمكنك اختيار ${maxSeats.value} مقعد كحد أقصى`, 'event_seat')
}

function confirm(): void {
  if (!booking.selectedSeatIds.length) {
    toast.show('اختر مقعدك أولاً', 'event_seat')
    return
  }
  toast.show(`تم تأكيد اختيار المقعد ${booking.selectedSeatIds.join(', ')}! جاري الانتقال للمراجعة...`)
  void router.push({ name: 'review' })
}
</script>

<template>
  <main class="page page-flush">
    <FlowHeader
      title="اختيار المقاعد"
      :subtitle="trip ? `${trip.from} ← ${trip.to} • ${addMinutesToTime(trip.departTime, 0)} • ${trip.serviceType}` : ''"
    />
    <BookingStepper :current="2" />

    <ul class="legend" aria-label="دليل المقاعد">
      <li><span class="sw available" /> متاح</li>
      <li><span class="sw selected" /> اختيارك</li>
      <li><span class="sw premium" /> كراسي مميزة</li>
      <li><span class="sw occupied" /> محجوز</li>
    </ul>

    <div v-if="loadingSeats" class="card empty-box" style="margin-top: 14px">
      <span class="spinner" />
      <p class="muted" style="margin: 0">جاري تحميل خريطة المقاعد…</p>
    </div>
    <div v-else-if="seatsError" class="card empty-box" style="margin-top: 14px">
      <MsIcon name="event_seat" :size="36" />
      <p class="muted" style="margin: 0">تعذر تحميل المقاعد — تحقق من الاتصال</p>
      <button class="btn" type="button" @click="loadSeats">حاول مجدداً</button>
    </div>

    <section v-else class="card bus-card" aria-label="خريطة الحافلة">
      <div class="bus-front">
        <span class="front-start">
          <span class="steer-ic"><MsIcon name="directions_car" :size="20" /></span>
          <span class="front-text">
            <strong>مقدمة الأتوبيس</strong>
            <small class="muted">{{ trip?.captain.name ?? 'الكابتن' }}</small>
          </span>
        </span>
        <span class="door-pill"><MsIcon name="sensor_door" :size="16" /> باب الصعود</span>
      </div>

      <div v-for="[rowNum, rowSeats] in rows" :key="rowNum" class="seat-row">
        <div v-if="rowNum !== 6" class="seat-group">
          <button
            v-for="s in rowSeats.slice(0, 2)" :key="s.id" type="button"
            class="seat" :class="seatClass(s)" :disabled="s.status === 'occupied'"
            :aria-label="`مقعد ${s.id}`" :aria-pressed="booking.selectedSeatIds.includes(s.id)"
            @click="tapSeat(s)"
          >
            {{ s.id }}
          </button>
        </div>
        <span class="row-num tnum">{{ rowNum }}</span>
        <div class="seat-group">
          <button
            v-for="s in rowSeats.slice(2)" :key="s.id" type="button"
            class="seat" :class="seatClass(s)" :disabled="s.status === 'occupied'"
            :aria-label="`مقعد ${s.id}`" :aria-pressed="booking.selectedSeatIds.includes(s.id)"
            @click="tapSeat(s)"
          >
            {{ s.id }}
          </button>
        </div>
        <span v-if="rowNum === 6" class="mid-pill">
          <MsIcon name="wc" :size="16" /> حمام • <MsIcon name="sensor_door" :size="16" /> مخرج وسط
        </span>
      </div>
    </section>

    <div class="sticky-bar summary-bar">
      <div class="summary-top">
        <span>
          عدد المقاعد المختارة:
          <b>{{ booking.selectedSeatIds.join(', ') || '—' }}</b>
        </span>
        <span class="muted tnum">
          {{ booking.selectedSeatIds.length }} مقعد ({{ booking.premiumCount }} مميز)
        </span>
      </div>
      <div class="row-between summary-foot">
        <span>الإجمالي <b class="tnum price">{{ formatPrice(booking.total) }}</b></span>
        <button class="btn" type="button" :disabled="!booking.selectedSeatIds.length" @click="confirm">
          تأكيد الحجز <MsIcon name="arrow_back" flip :size="18" />
        </button>
      </div>
    </div>
  </main>
</template>

<style scoped>
.legend {
  list-style: none; display: flex; justify-content: space-between; gap: 8px;
  margin: 16px 0 12px; padding: 10px 16px;
  background: var(--surface-lowest); border: 1px solid var(--outline-variant);
  border-radius: 999px; box-shadow: var(--shadow-card);
  font-size: 12px; font-weight: 700; color: var(--on-surface-variant);
}
.legend li { display: inline-flex; align-items: center; gap: 6px; }
.sw { width: 18px; height: 18px; border-radius: 6px; border: 1.5px solid var(--outline-variant); background: var(--surface-lowest); display: inline-block; }
.sw.selected { background: var(--primary); border-color: var(--primary); }
.sw.premium { background: var(--premium-container); border-color: #c4b5fd; }
.sw.occupied { background: var(--tertiary-container); border-color: #f3a6a0; }

.bus-card { padding: 18px 14px 14px; border-radius: 32px; }
.bus-front {
  display: flex; align-items: center; justify-content: space-between; gap: 8px;
  padding-bottom: 14px; margin-bottom: 12px;
  border-bottom: 1px solid var(--surface-container);
}
.front-start { display: inline-flex; align-items: center; gap: 10px; }
.steer-ic {
  width: 40px; height: 40px; border-radius: 50%;
  display: inline-flex; align-items: center; justify-content: center;
  background: var(--surface-container); color: var(--on-surface-variant);
}
.front-text { display: grid; }
.front-text strong { font-size: 13px; font-weight: 800; }
.front-text small { font-size: 11px; }
.door-pill {
  display: inline-flex; align-items: center; gap: 5px;
  border: 1px solid var(--outline-variant); border-radius: 999px;
  padding: 5px 12px; font-size: 12px; font-weight: 700; color: var(--on-surface-variant);
}

.seat-row {
  display: grid; grid-template-columns: 1fr auto 1fr auto; align-items: center; gap: 8px;
  padding: 5px 0; position: relative;
}
.seat-group { display: flex; gap: 8px; }
.seat-group:last-of-type { justify-content: flex-start; }
.seat {
  flex: 1; max-width: 62px; height: 44px;
  display: inline-flex; align-items: center; justify-content: center;
  background: var(--surface-low); color: var(--on-surface);
  border: 1.5px solid var(--outline-variant); border-radius: 12px;
  font-size: 14px; font-weight: 800;
  transition: all 100ms ease-out;
}
.seat:active:not(:disabled) { transform: scale(0.93); }
.seat.premium { border-color: #c4b5fd; color: var(--on-premium-container); background: var(--premium-container); }
.seat.selected { background: var(--primary); border-color: var(--primary); color: var(--bg); }
[data-theme='dark'] .seat.selected { color: #003061; }
.seat.selected small { color: inherit; }
.seat.occupied { background: var(--tertiary-container); border-color: #f3a6a0; color: var(--tertiary); opacity: 0.9; cursor: not-allowed; }
.row-num {
  width: 26px; text-align: center;
  font-size: 12px; font-weight: 700; color: var(--on-surface-variant);
}
.mid-pill {
  grid-column: 1 / 3; justify-self: stretch;
  display: inline-flex; align-items: center; justify-content: center; gap: 5px;
  background: var(--surface-beige); color: var(--on-surface-variant);
  border: 1px solid var(--outline-variant); border-radius: 12px;
  font-size: 12px; font-weight: 700; padding: 10px 8px;
}
.wc {
  position: absolute; inset-inline-end: 0; top: -8px;
  display: inline-flex; align-items: center; gap: 3px;
  font-size: 10px; font-weight: 700; color: var(--on-surface-variant);
}
.mid-note {
  grid-column: 1 / -1; display: flex; align-items: center; gap: 5px;
  font-size: 11px; font-weight: 700; color: var(--on-surface-variant);
  border-block: 1px dashed var(--outline-variant); padding: 3px 0;
}
.summary-bar { border-radius: 20px 20px 0 0; }
.summary-top { display: flex; justify-content: space-between; gap: 10px; flex-wrap: wrap; font-size: 13px; margin-bottom: 8px; }
.summary-foot { font-size: 14px; }
.price { color: var(--primary); font-size: 17px; }
</style>
