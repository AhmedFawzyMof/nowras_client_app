<script setup lang="ts">
import { computed, onMounted, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { storeToRefs } from 'pinia'
import { USE_MOCK_FALLBACK, searchTrips, type TripResult } from '@/services/api'
import { mockTrips, type ServiceClass, type UiTrip } from '@/services/mock'
import { useAppStore } from '@/stores/app'
import { useBookingStore } from '@/stores/booking'
import { addMinutesToTime, formatDateAr, formatDuration, formatPrice } from '@/utils/format'
import FlowHeader from '@/components/FlowHeader.vue'
import BookingStepper from '@/components/BookingStepper.vue'
import MsIcon from '@/components/MsIcon.vue'
import captainUrl from '@/assets/images/captain-driver.jpg'

const route = useRoute()
const router = useRouter()
const appStore = useAppStore()
const { search } = storeToRefs(appStore)
const booking = useBookingStore()

const trips = ref<UiTrip[]>([])
const loading = ref(true)
const error = ref('')
const filter = ref<'all' | 'morning' | 'evening'>('all')
const expanded = ref<string[]>([])

const params = computed(() => ({
  from: String(route.query.from ?? search.value.from ?? ''),
  to: String(route.query.to ?? search.value.to ?? ''),
  date: String(route.query.date ?? search.value.date),
  passengers: Number(route.query.passengers ?? search.value.passengers ?? 1),
}))

const visible = computed(() =>
  trips.value.filter((t) =>
    filter.value === 'all' ? true : filter.value === 'morning' ? t.morning : !t.morning,
  ),
)

function durationBetween(depart: string, arrive: string | null | undefined): number {
  if (!arrive) return 360
  const toMin = (t: string) => {
    const [h, m] = t.split(':').map(Number)
    return (h ?? 0) * 60 + (m ?? 0)
  }
  const diff = toMin(arrive.slice(0, 5)) - toMin(depart)
  return diff > 0 ? diff : diff + 1440
}

function normalize(raw: TripResult, i: number): UiTrip {
  const from = raw.from ?? params.value.from
  const to = raw.to ?? params.value.to
  const depart = String(raw.departureTime ?? raw.startTime ?? '08:30').slice(0, 5)
  const arrive = raw.arrivalTime ? String(raw.arrivalTime).slice(0, 5) : null
  const price = raw.priceEgp ?? raw.ticketPrice ?? 0
  const knownClasses = ['Smart', 'Premium', 'VIP', 'Elite Plus', 'normal', 'NORMAL']
  const cls = knownClasses.includes(String(raw.serviceType ?? ''))
    ? (String(raw.serviceType) === 'normal' || String(raw.serviceType) === 'NORMAL'
        ? 'Smart'
        : (raw.serviceType as ServiceClass))
    : 'Smart'
  return {
    key: `r${i}-${raw.scheduleId ?? raw.id ?? i}`,
    scheduleId: Number(raw.scheduleId ?? raw.id ?? 0),
    fromStopId: raw.fromStopId ?? null,
    toStopId: raw.toStopId ?? null,
    from, to, fromStation: from, toStation: to,
    date: params.value.date,
    departTime: depart,
    arriveTime: arrive ?? addMinutesToTime(depart, 360),
    durationMin: durationBetween(depart, arrive),
    priceEgp: price,
    serviceType: cls,
    rating: 5.0,
    amenities: ['ac_unit', 'wifi', 'tv'],
    seatsAvailable: raw.seatsLeft ?? 12,
    premiumSeats: 4,
    stops: arrive
      ? [
          { name: from, time: depart, kind: 'depart' as const },
          { name: to, time: arrive, kind: 'arrive' as const },
        ]
      : [{ name: from, time: depart, kind: 'depart' as const }],
    captain: { name: 'كابتن أحمد محمود', rating: 4.9, trips: 342, years: 12 },
    vehicleNo: 'حافلة النورس #104',
    distanceKm: raw.distanceKm ?? 450,
    morning: Number(depart.slice(0, 2)) < 12,
  }
}

async function load(): Promise<void> {
  loading.value = true
  error.value = ''
  try {
    const rows = await searchTrips(params.value)
    trips.value = rows.length
      ? rows.map(normalize)
      : USE_MOCK_FALLBACK
        ? mockTrips(params.value.from, params.value.to, params.value.date)
        : []
  } catch {
    if (USE_MOCK_FALLBACK) {
      trips.value = mockTrips(params.value.from, params.value.to, params.value.date)
    } else {
      trips.value = []
      error.value = 'تعذر تحميل الرحلات — تحقق من الاتصال وحاول مجدداً'
    }
  } finally {
    loading.value = false
  }
}

function toggleDetails(key: string): void {
  expanded.value = expanded.value.includes(key)
    ? expanded.value.filter((k) => k !== key)
    : [...expanded.value, key]
}

function choose(trip: UiTrip): void {
  booking.mode = 'trip'
  booking.trip = trip
  booking.seats = [] // SeatsView fetches the live seat map
  booking.selectedSeatIds = []
  booking.discount = 0
  booking.promoCode = ''
  void router.push({ name: 'seats', query: { passengers: String(params.value.passengers) } })
}

onMounted(load)
watch(params, load)
</script>

<template>
  <main class="page page-flush">
    <FlowHeader
      title="اختر رحلتك"
      :subtitle="`${params.from} ← ${params.to} • ${formatDateAr(params.date)} • ${params.passengers} راكب`"
    />
    <BookingStepper :current="1" />

    <div class="chip-row no-scrollbar filters" role="tablist" aria-label="تصفية المواعيد">
      <button class="chip" role="tab" :aria-selected="filter === 'all'" :class="{ active: filter === 'all' }" @click="filter = 'all'">
        الكل ( <span class="tnum">{{ trips.length }}</span> )
      </button>
      <button class="chip" role="tab" :aria-selected="filter === 'morning'" :class="{ active: filter === 'morning' }" @click="filter = 'morning'">
        <MsIcon name="wb_sunny" :size="18" /> مواعيد صباحية
      </button>
      <button class="chip" role="tab" :aria-selected="filter === 'evening'" :class="{ active: filter === 'evening' }" @click="filter = 'evening'">
        <MsIcon name="bedtime" :size="18" /> مواعيد مسائية
      </button>
      <span class="chip static"><MsIcon name="tune" :size="18" /> تصفية</span>
    </div>

    <div v-if="loading" class="list">
      <div class="skeleton" /><div class="skeleton" /><div class="skeleton" />
    </div>
    <p v-else-if="error" class="error-box">{{ error }}</p>
    <div v-else-if="!visible.length" class="card empty-box">
      <MsIcon name="directions_bus" :size="40" class="muted" />
      <p class="muted" style="margin: 0">لا توجد رحلات في هذا التوقيت. جرّب يوماً آخر أو غيّر التصفية.</p>
      <button class="btn btn-outline" type="button" @click="router.push('/')">تغيير البحث</button>
    </div>

    <ul v-else class="list">
      <li v-for="trip in visible" :key="trip.key" class="card trip-card">
        <div class="row-between">
          <strong class="svc">
            {{ trip.serviceType }}
            <span v-if="trip.serviceType === 'VIP' || trip.serviceType === 'Elite Plus'" class="badge badge-premium">
              <MsIcon name="star" :size="12" filled /> مميزة
            </span>
          </strong>
          <span class="meta-end">
            <span class="rating"><MsIcon name="star" :size="16" filled /> <span class="tnum">{{ trip.rating.toFixed(1) }}</span></span>
            <small class="muted tnum">#{{ trip.scheduleId }}</small>
          </span>
        </div>

        <div class="route-line">
          <div class="endpoint">
            <b class="tnum">{{ addMinutesToTime(trip.departTime, 0) }}</b>
            <span>{{ trip.from }}</span>
          </div>
          <div class="mid-line" aria-hidden="true">
            <small class="muted tnum">← {{ formatDuration(trip.durationMin) }} ←</small>
            <span class="rail"><MsIcon name="directions_bus" :size="18" /></span>
          </div>
          <div class="endpoint end">
            <b class="tnum">{{ trip.arriveTime }}</b>
            <span>{{ trip.to }}</span>
          </div>
        </div>

        <div class="row-between">
          <b class="price tnum">{{ formatPrice(trip.priceEgp) }}</b>
          <span class="seats-avail" :class="{ low: trip.seatsAvailable <= 4 }">
            <MsIcon name="event_seat" :size="16" /> {{ trip.seatsAvailable }} مقاعد متاحة
          </span>
        </div>

        <p class="board-label">اختر محطة الركوب:</p>
        <div class="stops-row no-scrollbar">
          <span v-for="s in trip.stops" :key="s.name" class="stop-chip">
            <b class="tnum">{{ s.time }}</b> {{ s.name }}
          </span>
        </div>

        <div class="amenities muted">
          <MsIcon v-for="a in trip.amenities" :key="a" :name="a" :size="20" />
        </div>

        <div class="card-actions">
          <button class="btn btn-outline grow" type="button" @click="toggleDetails(trip.key)">
            <MsIcon name="info" :size="18" /> تفاصيل
          </button>
          <button class="btn grow" type="button" @click="choose(trip)">
            <MsIcon name="event_seat" :size="18" /> اختر مقعدك
          </button>
        </div>

        <div v-if="expanded.includes(trip.key)" class="details">
          <div class="row-between">
            <span><MsIcon name="badge" :size="18" /> بيانات الكابتن</span>
            <span class="muted captain-meta"><img class="captain-photo" :src="captainUrl" alt="" />{{ trip.captain.name }} • سائق معتمد • خبرة {{ trip.captain.years }} سنة</span>
          </div>
          <div class="row-between">
            <span><MsIcon name="directions_bus" :size="18" /> الحافلة</span>
            <span class="muted">{{ trip.vehicleNo }} • {{ trip.distanceKm }} كم • {{ formatDuration(trip.durationMin) }}</span>
          </div>
          <div class="row-between">
            <span><MsIcon name="star" :size="18" /> تقييم الكابتن</span>
            <span class="muted tnum">{{ trip.captain.rating }} • {{ trip.captain.trips }} رحلة</span>
          </div>
        </div>
      </li>
    </ul>

    <div class="sticky-cta">
      <button class="btn btn-outline btn-block" type="button" @click="router.push('/')">
        <MsIcon name="search" :size="18" /> تغيير البحث
      </button>
    </div>
  </main>
</template>

<style scoped>
.filters { margin-top: 16px; }
.chip.static { cursor: default; }
.list { list-style: none; margin: 14px 0 0; padding: 0; display: grid; gap: 12px; }
.svc { font-size: 17px; font-weight: 800; display: inline-flex; align-items: center; gap: 8px; }
.meta-end { display: flex; align-items: center; gap: 8px; }
.rating { display: inline-flex; align-items: center; gap: 3px; font-weight: 800; color: #d97706; }
[data-theme='dark'] .rating { color: var(--secondary-container); }
.route-line { display: flex; align-items: center; gap: 10px; margin: 14px 0 10px; }
.endpoint { display: grid; gap: 1px; min-width: 0; }
.endpoint.end { text-align: end; }
.endpoint b { font-size: 19px; }
.endpoint span { font-size: 13px; font-weight: 700; color: var(--on-surface-variant); }
.mid-line { flex: 1; display: grid; justify-items: center; gap: 2px; }
.mid-line small { font-size: 11px; }
.rail {
  width: 100%; display: flex; align-items: center; justify-content: center; gap: 6px;
  color: var(--primary);
}
.rail::before, .rail::after { content: ''; flex: 1; border-top: 2px dashed var(--outline-variant); }
.price { color: var(--primary); font-size: 19px; font-weight: 800; }
.seats-avail { display: inline-flex; align-items: center; gap: 5px; font-size: 13px; font-weight: 700; color: var(--success); }
.seats-avail.low { color: var(--warning); }
.board-label { margin: 12px 0 6px; font-size: 12px; font-weight: 700; color: var(--on-surface-variant); }
.stops-row { display: flex; gap: 6px; overflow-x: auto; padding-bottom: 2px; }
.stop-chip {
  flex: none; font-size: 12px; padding: 5px 10px; border-radius: 999px;
  background: var(--surface-container); color: var(--on-surface);
}
.amenities { display: flex; gap: 12px; margin-top: 10px; }
.card-actions { display: flex; gap: 10px; margin-top: 14px; }
.grow { flex: 1; }
.details {
  margin-top: 14px; padding-top: 12px; border-top: 1px dashed var(--outline-variant);
  display: grid; gap: 8px; font-size: 13px;
}
.details .row-between span:first-child { display: inline-flex; align-items: center; gap: 6px; font-weight: 700; }
.captain-meta { display: inline-flex; align-items: center; gap: 8px; }
.captain-photo { width: 36px; height: 36px; border-radius: 50%; object-fit: cover; flex: none; }
</style>
