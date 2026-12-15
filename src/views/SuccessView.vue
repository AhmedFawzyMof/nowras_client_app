<script setup lang="ts">
import { computed, onMounted } from 'vue'
import { useRouter } from 'vue-router'
import { useBookingStore } from '@/stores/booking'
import { addMinutesToTime, formatDateAr, formatPrice } from '@/utils/format'
import FlowHeader from '@/components/FlowHeader.vue'
import QrCode from '@/components/QrCode.vue'
import MsIcon from '@/components/MsIcon.vue'

const router = useRouter()
const booking = useBookingStore()

const isParcel = computed(() => booking.mode === 'parcel')
const trip = computed(() => booking.trip)
const paymentLabel = computed(() =>
  booking.paymentMethod === 'applepay' ? 'Apple Pay'
  : booking.paymentMethod === 'wallet' ? 'محفظة النورس'
  : booking.paymentMethod === 'cash' ? 'كاش بالمحطة (غير مدفوع بعد)'
  : 'بطاقة •••• 7500',
)

onMounted(() => {
  if (!booking.lastTicketId) void router.replace('/')
})
</script>

<template>
  <main class="page page-flush success">
    <FlowHeader title="تأكيد الحجز" />
    <div class="hero-ok">
      <span class="check-badge"><MsIcon name="check" :size="44" /></span>
      <h1>{{ isParcel ? 'تم استلام الطرد بنجاح' : 'تم الحجز بنجاح' }}</h1>
      <p>تم الدفع وإصدار تذكرتك وتأكيد مقعدك بنجاح</p>
    </div>

    <section class="card ticket-card">
      <div class="row-between">
        <strong>
          <MsIcon name="confirmation_number" :size="20" />
          {{ isParcel ? 'إيصال شحن' : 'تذكرة ذهاب • النورس باص' }}
        </strong>
        <span class="ticket-id tnum">#{{ booking.lastTicketId }}</span>
      </div>

      <template v-if="!isParcel && trip">
        <div class="route-line">
          <div class="endpoint"><b>{{ trip.from }}</b><span class="tnum">{{ addMinutesToTime(trip.departTime, 0) }}</span></div>
          <span class="bus-mid"><MsIcon name="directions_bus" :size="26" /></span>
          <div class="endpoint end"><b>{{ trip.to }}</b><span class="tnum">{{ trip.arriveTime }}</span></div>
        </div>
        <dl class="rows">
          <div><dt>موعد الرحلة</dt><dd>{{ formatDateAr(trip.date) }}</dd></div>
          <div><dt>محطة الإركاب</dt><dd>{{ trip.stops[0]?.name ?? trip.fromStation }}</dd></div>
          <div><dt>المقاعد</dt><dd class="tnum">{{ booking.selectedSeatIds.length }} مقعد ({{ booking.selectedSeatIds.join(', ') }})</dd></div>
          <div><dt>وسيلة الدفع</dt><dd>{{ paymentLabel }}</dd></div>
          <div class="total-row"><dt>الإجمالي المدفوع</dt><dd class="tnum">{{ formatPrice(booking.lastTotal ?? booking.total) }}</dd></div>
        </dl>
      </template>
      <template v-else>
        <dl class="rows">
          <div><dt>شركة الشحن</dt><dd>{{ booking.parcel.carrier?.nameAr }} ({{ booking.parcel.carrier?.nameEn }})</dd></div>
          <div><dt>المسار</dt><dd>{{ booking.parcel.from }} ← {{ booking.parcel.to }}</dd></div>
          <div><dt>نوع الطرد</dt><dd>{{ booking.parcel.type }} • {{ booking.parcel.count }} طرد</dd></div>
          <div><dt>موعد التوصيل</dt><dd>{{ booking.parcel.carrier?.etaLabel }}</dd></div>
          <div class="total-row"><dt>إجمالي الشحن</dt><dd class="tnum">{{ formatPrice(booking.lastTotal ?? booking.total) }}</dd></div>
        </dl>
      </template>

      <div class="qr-wrap">
        <QrCode :value="booking.lastTicketId" :size="168" />
        <p class="muted">امسح رمز التذكرة عند الصعود للحافلة</p>
      </div>
    </section>

    <div class="actions">
      <button class="btn btn-block" type="button" @click="router.push('/')">
        <MsIcon name="home" :size="20" /> الرجوع للصفحة الرئيسية
      </button>
      <button v-if="!isParcel" class="btn btn-outline btn-block" type="button" @click="router.push('/tickets')">
        <MsIcon name="confirmation_number" :size="20" /> عرض تذاكري
      </button>
    </div>
  </main>
</template>

<style scoped>
.hero-ok { text-align: center; padding: 22px 0 6px; }
.check-badge {
  width: 84px; height: 84px; border-radius: 50%; margin: 0 auto 14px;
  display: flex; align-items: center; justify-content: center;
  background: var(--success); color: #fff;
  box-shadow: 0 12px 28px rgba(14, 122, 77, 0.35);
  animation: pop 320ms cubic-bezier(0.2, 0, 0, 1);
}
@keyframes pop { from { transform: scale(0.6); opacity: 0; } }
.hero-ok h1 { font-size: 25px; font-weight: 800; color: var(--success); }
.hero-ok p { margin: 6px 0 0; color: var(--on-surface-variant); font-size: 14px; }
.ticket-card { margin-top: 18px; border-radius: 24px; }
.ticket-card strong { display: inline-flex; align-items: center; gap: 7px; font-size: 15px; }
.ticket-id { font-weight: 800; color: var(--primary); }
.route-line { display: flex; align-items: center; gap: 12px; margin: 18px 0 6px; }
.endpoint { display: grid; gap: 2px; }
.endpoint.end { text-align: end; margin-inline-start: auto; }
.endpoint b { font-size: 18px; }
.endpoint span { color: var(--on-surface-variant); font-weight: 700; }
.bus-mid { color: var(--primary); margin-inline-start: auto; }
.rows { margin: 10px 0 0; display: grid; gap: 10px; font-size: 14px; }
.rows > div { display: flex; justify-content: space-between; gap: 12px; }
.rows dt { color: var(--on-surface-variant); }
.rows dd { margin: 0; font-weight: 700; text-align: end; }
.total-row { border-top: 1px dashed var(--outline-variant); padding-top: 10px; }
.total-row dd { color: var(--primary); font-size: 17px; font-weight: 800 !important; }
.qr-wrap { display: grid; justify-items: center; gap: 10px; margin-top: 18px; }
.qr-wrap p { margin: 0; font-size: 13px; }
.actions { display: grid; gap: 10px; margin-top: 18px; }
</style>
