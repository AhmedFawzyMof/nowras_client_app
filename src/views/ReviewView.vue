<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { useRouter } from 'vue-router'
import { useBookingStore } from '@/stores/booking'
import { useAuthStore } from '@/stores/auth'
import { useToastStore } from '@/stores/toast'
import { ApiError, validateOffer } from '@/services/api'
import { addMinutesToTime, formatDateAr, formatDuration, formatPrice } from '@/utils/format'
import FlowHeader from '@/components/FlowHeader.vue'
import BookingStepper from '@/components/BookingStepper.vue'
import MsIcon from '@/components/MsIcon.vue'

const router = useRouter()
const booking = useBookingStore()
const auth = useAuthStore()
const toast = useToastStore()

const promoInput = ref('')
const trip = computed(() => booking.trip)
const amenityLabels: Record<string, string> = { wifi: 'واي فاي', ac_unit: 'مكيف', usb: 'USB', tv: 'تلفزيون', restaurant: 'وجبة', airline_seat_recline_extra: 'كرسي ممتد' }

const timeline = computed(() => {
  const t = trip.value
  if (!t) return []
  const restMinutes = Math.round(t.durationMin / 2)
  return [
    { name: `${t.from} — محطة التحرك`, time: addMinutesToTime(t.departTime, 0), kind: 'محطة التحرك' },
    { name: 'استراحة زعفرانة', time: `+${restMinutes} د`, kind: 'استراحة 20 دقيقة' },
    { name: `${t.to} — محطة الوصول`, time: t.arriveTime, kind: 'محطة الوصول' },
  ]
})

onMounted(() => {
  if (!booking.trip) void router.replace('/')
  if (!booking.customer.name && auth.user) {
    booking.customer.name = auth.user.name
    booking.customer.phone = auth.user.phone
  }
})

const applyingPromo = ref(false)

async function applyPromo(): Promise<void> {
  const code = promoInput.value.trim().toUpperCase()
  if (!code || applyingPromo.value) return
  applyingPromo.value = true
  try {
    const res = await validateOffer(code, trip.value?.scheduleId, booking.ticketSubtotal)
    if (!res.valid) {
      booking.discount = 0
      booking.promoCode = ''
      toast.show(res.message ?? 'كود الخصم غير صالح', 'error')
      return
    }
    booking.promoCode = code
    booking.discount = res.discountAmount ?? 0
    toast.show('تم تطبيق كود الخصم بنجاح!')
  } catch (e) {
    booking.discount = 0
    booking.promoCode = ''
    toast.show(
      e instanceof ApiError && e.status === 0 ? e.message : 'تعذر التحقق من الكود — حاول مرة أخرى',
      'error',
    )
  } finally {
    applyingPromo.value = false
  }
}

function proceed(): void {
  if (!booking.customer.name.trim() || !booking.customer.phone.trim()) {
    toast.show('يرجى إدخال بيانات العميل للمتابعة', 'person')
    return
  }
  void router.push({ name: 'payment' })
}
</script>

<template>
  <main class="page page-flush">
    <FlowHeader title="مراجعة تفاصيل الحجز" :subtitle="trip ? `${trip.from} ← ${trip.to} • ${formatDateAr(trip.date)}` : ''" />
    <BookingStepper :current="3" />

    <section class="card block" aria-label="بيانات العميل">
      <h2><MsIcon name="person" :size="20" /> بيانات العميل</h2>
      <label class="field">
        <span>اسم العميل</span>
        <input v-model="booking.customer.name" type="text" placeholder="الاسم بالكامل" autocomplete="name" />
      </label>
      <label class="field" style="margin-bottom: 0">
        <span>رقم التليفون</span>
        <input v-model="booking.customer.phone" type="tel" dir="ltr" placeholder="01xxxxxxxxx" autocomplete="tel" />
      </label>
    </section>

    <section v-if="trip" class="card block" aria-label="تفاصيل الرحلة">
      <div class="row-between">
        <h2><MsIcon name="alt_route" :size="20" /> تفاصيل الرحلة</h2>
        <span class="badge badge-gold">{{ trip.serviceType }}</span>
      </div>
      <p class="muted trip-line">
        {{ formatDateAr(trip.date) }} • <span class="tnum">{{ addMinutesToTime(trip.departTime, 0) }}</span> •
        {{ trip.from }} • {{ formatDuration(trip.durationMin) }} • {{ trip.distanceKm }} كم
      </p>
      <ol class="timeline">
        <li v-for="(s, i) in timeline" :key="i">
          <span class="tl-dot" :class="s.kind.includes('استراحة') ? 'rest' : ''">
            <MsIcon :name="s.kind.includes('استراحة') ? 'local_cafe' : 'location_on'" :size="16" />
          </span>
          <span class="tl-body">
            <strong>{{ s.name }}</strong>
            <small class="muted">{{ s.kind }}</small>
          </span>
          <b class="tnum" dir="ltr">{{ s.time }}</b>
        </li>
      </ol>
      <div class="amenities">
        <span v-for="a in trip.amenities" :key="a"><MsIcon :name="a" :size="20" /> {{ amenityLabels[a] ?? a }}</span>
      </div>
    </section>

    <section v-if="trip" class="card block" aria-label="تفاصيل الحجز">
      <div class="row-between">
        <h2><MsIcon name="event_seat" :size="20" /> تفاصيل الحجز</h2>
        <small class="muted">{{ booking.selectedSeatIds.length }} تذكرة • {{ booking.selectedSeatIds.length }} مقعد</small>
      </div>
      <div class="row-between seat-line">
        <span>المقاعد المختارة</span>
        <span>
          <span v-for="id in booking.selectedSeatIds" :key="id" class="seat-chip tnum">{{ id }}</span>
          <button class="linklike" type="button" @click="router.push({ name: 'seats' })">تعديل المقاعد</button>
        </span>
      </div>

      <dl class="prices">
        <div><dt>سعر التذكرة الواحدة</dt><dd class="tnum">{{ formatPrice(trip.priceEgp) }}</dd></div>
        <div v-if="booking.discount"><dt class="discount">خصم ({{ booking.promoCode }})</dt><dd class="discount tnum">− {{ formatPrice(booking.discount) }}</dd></div>
      </dl>

      <form class="promo-row" @submit.prevent="applyPromo">
        <MsIcon name="sell" :size="20" class="muted" />
        <input v-model="promoInput" dir="ltr" placeholder="كود الخصم" aria-label="كود الخصم" />
        <button class="btn mini" type="submit" :disabled="!promoInput.trim() || applyingPromo">تطبيق</button>
      </form>

      <div class="row-between total-line">
        <span>الإجمالي المطلوب دفعه</span>
        <b class="tnum">{{ formatPrice(booking.total) }}</b>
      </div>
    </section>

    <div class="sticky-cta">
      <button class="btn btn-block" type="button" @click="proceed">
        المتابعة للدفع <MsIcon name="arrow_back" flip :size="20" />
      </button>
    </div>
  </main>
</template>

<style scoped>
.block { margin-top: 14px; }
.block h2 { display: flex; align-items: center; gap: 8px; font-size: 16px; font-weight: 800; margin-bottom: 12px; color: var(--primary); }
.trip-line { font-size: 13px; margin: 0 0 14px; }
.timeline { list-style: none; margin: 0; padding: 0; display: grid; }
.timeline li { display: flex; align-items: flex-start; gap: 12px; padding: 7px 0; position: relative; }
.timeline li:not(:last-child)::before {
  content: ''; position: absolute; inset-inline-start: 13px; top: 34px; bottom: -6px;
  width: 2px; background: var(--outline-variant);
}
.tl-dot {
  width: 28px; height: 28px; border-radius: 50%; flex: none; z-index: 1;
  display: inline-flex; align-items: center; justify-content: center;
  background: var(--primary-container); color: #fff;
}
.tl-dot.rest { background: var(--secondary-container); color: var(--on-secondary-container); }
.tl-body { flex: 1; display: grid; }
.tl-body strong { font-size: 14px; }
.tl-body small { font-size: 12px; }
.amenities { display: flex; flex-wrap: wrap; gap: 14px; margin-top: 12px; font-size: 13px; font-weight: 700; color: var(--on-surface-variant); }
.amenities span { display: inline-flex; align-items: center; gap: 5px; }
.seat-line { font-size: 14px; padding-bottom: 8px; }
.seat-chip {
  display: inline-block; padding: 3px 10px; margin-inline-end: 6px; border-radius: 8px;
  background: var(--primary); color: var(--bg); font-weight: 800; font-size: 13px;
}
[data-theme='dark'] .seat-chip { color: #003061; }
.linklike { background: none; border: 0; color: var(--primary); font-weight: 800; font-size: 13px; padding: 4px; }
.prices { margin: 8px 0 0; display: grid; gap: 8px; font-size: 14px; }
.prices > div { display: flex; justify-content: space-between; }
.prices dd { margin: 0; font-weight: 700; }
.discount { color: var(--success) !important; font-weight: 800 !important; }
.promo-row {
  display: flex; align-items: center; gap: 8px; margin-top: 16px;
  border: 1.5px dashed var(--outline-variant); border-radius: var(--radius-lg); padding: 8px 12px;
}
.promo-row input { flex: 1; border: 0; background: transparent; font-weight: 800; min-width: 0; text-transform: uppercase; }
.promo-row input:focus { outline: none; }
.btn.mini { padding: 8px 16px; font-size: 13px; }
.total-line {
  margin-top: 16px; padding-top: 14px; border-top: 1px solid var(--outline-variant);
  font-size: 15px; font-weight: 800;
}
.total-line b { font-size: 21px; color: var(--primary); }
</style>
