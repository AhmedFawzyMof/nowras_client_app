<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { useRouter } from 'vue-router'
import { useBookingStore, type PaymentMethod } from '@/stores/booking'
import { useAccountStore } from '@/stores/account'
import { useToastStore } from '@/stores/toast'
import { ApiError, USE_MOCK_FALLBACK, createBooking } from '@/services/api'
import { addMinutesToTime, formatDateAr, formatPrice } from '@/utils/format'
import FlowHeader from '@/components/FlowHeader.vue'
import BookingStepper from '@/components/BookingStepper.vue'
import AppSheet from '@/components/AppSheet.vue'
import MsIcon from '@/components/MsIcon.vue'

const router = useRouter()
const booking = useBookingStore()
const account = useAccountStore()
const toast = useToastStore()

const processing = ref(false)
const appleSheet = ref(false)

const isParcel = computed(() => booking.mode === 'parcel')

// Wallet payment is not offered: the mobile booking API does not debit the
// wallet (see plan §6) — card/cash only until that path is verified.
// Apple Pay maps to `card` server-side (backend rejects apple_pay by default).
const methods: { id: PaymentMethod; icon: string; title: string; sub: string; badge?: string }[] = [
  { id: 'applepay', icon: 'smartphone', title: 'Apple Pay', sub: 'بطاقة •••• 7500', badge: 'محفظة إلكترونية' },
  { id: 'cash', icon: 'payments', title: 'الدفع بالمحطة — كاش', sub: 'ادفع نقداً في المحطة خلال ساعتين' },
  { id: 'card', icon: 'credit_card', title: 'بطاقات ووسائل دفع أخرى', sub: 'بطاقة •••• 7500' },
]

onMounted(() => {
  if (booking.mode === 'trip' && !booking.trip) void router.replace('/')
  if (booking.mode === 'parcel' && !booking.parcel.carrier) void router.replace({ name: 'parcels' })
})

function methodSub(id: PaymentMethod): string {
  return methods.find((m) => m.id === id)?.sub ?? ''
}

function confirm(): void {
  if (booking.paymentMethod === 'applepay') {
    appleSheet.value = true
    return
  }
  void completePayment()
}

function mockComplete(): void {
  // Dev/demo path only (VITE_USE_MOCK_FALLBACK=1 without real stop ids) + parcels,
  // which have no mobile backend endpoint yet.
  const ticketId = isParcel.value
    ? `PKG-${Math.floor(10000 + Math.random() * 90000)}`
    : `HRS-${Math.floor(10000 + Math.random() * 90000)}`
  booking.lastTicketId = ticketId
  booking.lastTicketIds = [ticketId]
  booking.lastTotal = booking.total
  void router.replace({ name: 'success' })
}

async function completePayment(): Promise<void> {
  appleSheet.value = false
  const trip = booking.trip

  if (isParcel.value || !trip) {
    processing.value = true
    await new Promise((r) => setTimeout(r, 600))
    processing.value = false
    mockComplete()
    return
  }

  if (trip.fromStopId == null || trip.toStopId == null) {
    if (USE_MOCK_FALLBACK) {
      processing.value = true
      await new Promise((r) => setTimeout(r, 600))
      processing.value = false
      mockComplete()
    } else {
      toast.show('بيانات الرحلة غير مكتملة — ارجع واختر رحلة أخرى', 'error')
    }
    return
  }

  processing.value = true
  try {
    const res = await createBooking({
      scheduleId: trip.scheduleId,
      travelDate: trip.date,
      fromStopId: trip.fromStopId,
      toStopId: trip.toStopId,
      seatNumbers: booking.selectedSeatNumbers,
      couponCode: booking.promoCode || undefined,
      paymentMethod: booking.paymentMethod === 'cash' ? 'cash' : 'card',
    })
    booking.lastTicketIds = res.tickets.map((t) => t.ticketNumber)
    booking.lastTicketId = res.tickets[0]?.ticketNumber ?? String(res.bookingId)
    booking.lastTotal = res.total
    void account.loadAll()
    void router.replace({ name: 'success' })
  } catch (e) {
    if (e instanceof ApiError && e.status === 409) {
      toast.show('المقاعد المختارة لم تعد متاحة — اختر مقاعد أخرى', 'event_seat')
      void router.replace({ name: 'seats' })
    } else if (e instanceof ApiError && e.status === 0) {
      toast.show(e.message, 'error')
    } else {
      toast.show(e instanceof Error ? e.message : 'تعذر إتمام الحجز — حاول مرة أخرى', 'error')
    }
  } finally {
    processing.value = false
  }
}
</script>

<template>
  <main class="page page-flush">
    <FlowHeader
      title="الدفع"
      :subtitle="isParcel
        ? `${booking.parcel.from} ← ${booking.parcel.to} • ${booking.parcel.type}`
        : booking.trip ? `${booking.trip.from} ← ${booking.trip.to} • ${formatDateAr(booking.trip.date)} • ${addMinutesToTime(booking.trip.departTime, 0)}` : ''"
    />
    <BookingStepper :current="4" />

    <section class="card summary-card">
      <div class="row-between">
        <div>
          <strong v-if="!isParcel && booking.trip">{{ booking.trip.from }} ← {{ booking.trip.to }}</strong>
          <strong v-else>شحن طرد — {{ booking.parcel.carrier?.nameAr }}</strong>
          <small class="muted block-small">
            <template v-if="!isParcel && booking.trip">
              {{ formatDateAr(booking.trip.date) }} • <span class="tnum">{{ addMinutesToTime(booking.trip.departTime, 0) }}</span> •
              {{ booking.selectedSeatIds.length }} مقعد ({{ booking.selectedSeatIds.join(', ') }})
            </template>
            <template v-else>
              {{ booking.parcel.type }} • {{ booking.parcel.count }} طرد
            </template>
          </small>
        </div>
        <b class="total tnum">{{ formatPrice(booking.total) }}</b>
      </div>
      <p v-if="!isParcel && booking.trip?.stops[0]" class="muted station-line">
        <MsIcon name="location_on" :size="18" /> محطة الإركاب: {{ booking.trip.stops[0].name }}
      </p>
      <div v-if="booking.discount" class="row-between discount-row">
        <span>خصم ({{ booking.promoCode }})</span><b class="tnum">− {{ formatPrice(booking.discount) }}</b>
      </div>
    </section>

    <h2 class="section-title small-title">طريقة الدفع</h2>
    <div class="methods" role="radiogroup" aria-label="طريقة الدفع">
      <button
        v-for="m in methods" :key="m.id" type="button" class="method card"
        :class="{ selected: booking.paymentMethod === m.id }"
        role="radio" :aria-checked="booking.paymentMethod === m.id"
        @click="booking.paymentMethod = m.id"
      >
        <span class="m-ic"><MsIcon :name="m.icon" :size="26" /></span>
        <span class="m-body">
          <strong>{{ m.title }}</strong>
          <small class="muted">{{ methodSub(m.id) }}</small>
          <small v-if="m.id === 'cash'" class="warn">
            لابد من التوجه إلى المحطة والدفع خلال ساعتين، وفي حالة عدم الدفع يتم إيقاف الحساب مؤقتاً
          </small>
        </span>
        <span v-if="m.badge" class="badge badge-gold">{{ m.badge }}</span>
        <span class="radio" :class="{ on: booking.paymentMethod === m.id }">
          <MsIcon v-if="booking.paymentMethod === m.id" name="check" :size="16" />
        </span>
      </button>
    </div>

    <div class="sticky-cta">
      <button class="btn btn-block" type="button" :disabled="processing" @click="confirm">
        <span v-if="processing" class="spinner" />
        <MsIcon v-else name="lock" :size="18" />
        {{ processing ? 'جاري إتمام الدفع...' : `إتمام الدفع • ${formatPrice(booking.total)}` }}
      </button>
    </div>

    <!-- Apple Pay mock sheet (mirrors stitch _3) -->
    <AppSheet :open="appleSheet" @close="appleSheet = false">
      <div class="apple-sheet">
        <div class="row-between">
          <span class="pay-logo"><MsIcon name="smartphone" :size="26" /> Pay</span>
          <b class="tnum">{{ formatPrice(booking.total) }}</b>
        </div>
        <p class="muted">تذكرة {{ !isParcel && booking.trip ? `${booking.trip.from} ← ${booking.trip.to}` : 'شحن طرد' }}</p>
        <div class="apple-card">
          <span><MsIcon name="credit_card" :size="20" /> بطاقة •••• 7500</span>
          <MsIcon name="check_circle" :size="22" class="ok" />
        </div>
        <dl class="apple-total">
          <div><dt>الإجمالي</dt><dd class="tnum">EGP {{ booking.total.toFixed(2) }}</dd></div>
        </dl>
        <p class="muted hint"><MsIcon name="smartphone" :size="18" /> أكّد بالزرار الجانبي</p>
        <button class="btn btn-block" type="button" :disabled="processing" @click="completePayment">
          <span v-if="processing" class="spinner" /> تأكيد الدفع بـ Apple Pay
        </button>
      </div>
    </AppSheet>
  </main>
</template>

<style scoped>
.summary-card { margin-top: 14px; }
.block-small { display: block; margin-top: 3px; font-size: 12px; }
.total { font-size: 22px; color: var(--primary); }
.station-line { display: flex; align-items: center; gap: 5px; font-size: 13px; margin: 10px 0 0; }
.discount-row { margin-top: 8px; color: var(--success); font-weight: 800; font-size: 14px; }
.small-title { font-size: 17px; margin-bottom: 10px; }
.methods { display: grid; gap: 10px; }
.method {
  display: flex; align-items: center; gap: 12px; text-align: start; width: 100%;
  font-family: inherit; color: var(--on-surface); padding: 14px;
  transition: border-color 100ms ease-out; cursor: pointer;
}
.method.selected { border: 2px solid var(--primary); padding: 13px; }
.method.disabled { opacity: .65; }
.m-ic {
  width: 50px; height: 50px; border-radius: 16px; flex: none;
  display: inline-flex; align-items: center; justify-content: center;
  background: var(--surface-container); color: var(--primary);
}
.m-body { flex: 1; display: grid; gap: 2px; min-width: 0; }
.m-body strong { font-size: 15px; }
.m-body small { font-size: 12px; }
.warn { color: var(--warning) !important; font-weight: 700; line-height: 1.6; }
.radio {
  width: 24px; height: 24px; border-radius: 50%; flex: none;
  border: 2px solid var(--outline-variant); color: #fff;
  display: inline-flex; align-items: center; justify-content: center;
}
.radio.on { background: var(--primary); border-color: var(--primary); }
.topup-link { margin-top: 12px; }

.apple-sheet { display: grid; gap: 10px; }
.pay-logo { display: inline-flex; align-items: center; gap: 4px; font-size: 22px; font-weight: 800; }
.apple-sheet p { margin: 0; font-size: 13px; }
.apple-card {
  display: flex; align-items: center; justify-content: space-between;
  background: var(--inverse-surface); color: var(--inverse-on-surface);
  border-radius: var(--radius-lg); padding: 16px; font-weight: 700;
}
.apple-card span { display: inline-flex; align-items: center; gap: 8px; }
.ok { color: #4ade80; }
.apple-total { margin: 0; font-size: 14px; }
.apple-total > div { display: flex; justify-content: space-between; }
.apple-total dd { margin: 0; font-weight: 800; }
.hint { display: flex; align-items: center; gap: 6px; justify-content: center; }
</style>
