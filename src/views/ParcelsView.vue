<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { mockCarriers, mockStations, type Carrier } from '@/services/mock'
import { useBookingStore } from '@/stores/booking'
import { formatPrice } from '@/utils/format'
import FlowHeader from '@/components/FlowHeader.vue'
import AppSheet from '@/components/AppSheet.vue'
import MsIcon from '@/components/MsIcon.vue'

const route = useRoute()
const router = useRouter()
const booking = useBookingStore()

const from = ref('القاهرة')
const to = ref('الغردقة')
const type = ref('متوسط A4 (حتى 850 جم)')
const count = ref(1)
const editing = ref(true)
const filter = ref<'all' | 'same-day' | 'fastest' | 'cheapest'>('all')
const selected = ref<Carrier | null>(null)
const sheetOpen = ref(false)

const cities = [...new Set(mockStations.map((s) => s.city))]
const parcelTypes = ['مستندات ظرف أوراق A4 صغير حتى 500 جم', 'متوسط A4 (حتى 850 جم)', 'كبير +1.5 كجم']
const minPrice = computed(() => Math.min(...mockCarriers.map((c) => c.priceEgp)))

const visible = computed(() =>
  mockCarriers.filter((c) => {
    if (filter.value === 'same-day') return c.etaIcon === 'bolt'
    if (filter.value === 'fastest') return c.id === 'c1'
    if (filter.value === 'cheapest') return c.priceEgp === minPrice.value
    return true
  }),
)

onMounted(() => {
  const q = route.query
  if (typeof q.from === 'string' && q.from) from.value = q.from
  if (typeof q.to === 'string' && q.to) to.value = q.to
  if (typeof q.type === 'string' && q.type) type.value = q.type
  if (typeof q.count === 'string') count.value = Math.max(1, Number(q.count) || 1)
})

function carrierColor(id: string): string {
  return { c1: '#003468', c2: '#e31837', c3: '#0e7a4d', c4: '#d97706', c5: '#b12a2e' }[id] ?? '#003468'
}

function trackingSteps(c: Carrier) {
  return [
    { title: 'من باب العميل (المرسل)', sub: 'استلام الطرد من عنوان العميل والتوجه به إلى المحطة', tag: 'استلام', icon: 'person' },
    { title: `إلى محطة ${from.value}`, sub: `تجميع الطرد في نقطة شحن النورس باص بمحطة ${from.value}`, tag: 'تجميع', icon: 'inventory_2' },
    { title: `من محطة ${from.value} ← محطة ${to.value}`, sub: `نقل الطرد بأتوبيس النورس باص السريع من ${from.value} إلى ${to.value}`, tag: 'أسطول النورس باص', icon: 'directions_bus' },
    { title: `من محطة ${to.value} ← إلى باب العميل`, sub: `تستلم ${c.nameAr} الطرد من محطة ${to.value} وتوصله إلى باب العميل`, tag: 'التسليم', icon: 'home' },
  ]
}

function choose(c: Carrier): void {
  selected.value = c
  sheetOpen.value = true
}

function proceedToPayment(): void {
  if (!selected.value) return
  booking.mode = 'parcel'
  booking.parcel = { from: from.value, to: to.value, type: type.value, count: count.value, carrier: selected.value }
  booking.discount = 0
  booking.promoCode = ''
  sheetOpen.value = false
  void router.push({ name: 'payment' })
}
</script>

<template>
  <main class="page page-flush">
    <FlowHeader
      title="شركات شحن الطرود"
      :subtitle="`${from} ← ${to} • ${type} • ${count} طرد`"
    />
    <p class="muted" style="margin: 10px 16px 0; font-size: 12px">معاينة تجريبية — خدمة شحن الطرود عبر التطبيق قيد التجهيز ولم تُفعَّل بعد.</p>

    <section class="card quote">
      <div class="row-between quote-head">
        <strong><MsIcon name="inventory_2" :size="20" /> {{ from }} ← {{ to }} — من الباب للباب</strong>
        <button class="btn btn-ghost mini" type="button" @click="editing = !editing">
          {{ editing ? 'تم' : 'تعديل' }}
        </button>
      </div>
      <template v-if="editing">
        <div class="quote-fields">
          <label class="field" style="margin: 0">
            <span>من مدينة</span>
            <select v-model="from" class="field-select">
              <option v-for="c in cities" :key="c" :value="c">{{ c }}</option>
            </select>
          </label>
          <label class="field" style="margin: 0">
            <span>إلى مدينة</span>
            <select v-model="to" class="field-select">
              <option v-for="c in cities" :key="c" :value="c">{{ c }}</option>
            </select>
          </label>
        </div>
        <label class="field" style="margin-top: 12px">
          <span>نوع الطرد</span>
          <select v-model="type" class="field-select">
            <option v-for="t in parcelTypes" :key="t" :value="t">{{ t }}</option>
          </select>
        </label>
        <div class="count-row">
          <span>العدد</span>
          <span class="stepper-ctl">
            <button type="button" aria-label="إنقاص" :disabled="count <= 1" @click="count--">−</button>
            <b class="tnum">{{ count }} طرد</b>
            <button type="button" aria-label="زيادة" :disabled="count >= 9" @click="count++">+</button>
          </span>
        </div>
      </template>
      <p v-else class="muted quote-summary">
        {{ type }} • العدد: {{ count }} طرد — الأسعار شاملة الضريبة
      </p>
    </section>

    <div class="chip-row no-scrollbar filters" role="tablist" aria-label="تصفية شركات الشحن">
      <button class="chip" role="tab" :class="{ active: filter === 'all' }" @click="filter = 'all'">الكل ( <span class="tnum">{{ mockCarriers.length }}</span> )</button>
      <button class="chip" role="tab" :class="{ active: filter === 'same-day' }" @click="filter = 'same-day'">توصيل نفس اليوم</button>
      <button class="chip" role="tab" :class="{ active: filter === 'fastest' }" @click="filter = 'fastest'">الأسرع توصيلاً</button>
      <button class="chip" role="tab" :class="{ active: filter === 'cheapest' }" @click="filter = 'cheapest'">الأقل سعراً</button>
    </div>

    <ul class="carrier-list">
      <li
        v-for="c in visible" :key="c.id" class="card carrier-card"
        :class="{ chosen: selected?.id === c.id }"
      >
        <div class="row-between carrier-top">
          <span class="carrier-logo" :style="{ background: carrierColor(c.id) }" dir="ltr">{{ c.nameEn }}</span>
          <span v-if="c.badge" class="badge badge-gold">{{ c.badge }}</span>
          <span v-else class="badge badge-primary">{{ c.tag }}</span>
        </div>
        <strong class="carrier-name">{{ c.nameAr }} <small class="muted" dir="ltr">({{ c.nameEn }})</small></strong>
        <p class="muted carrier-note">
          <span class="rating"><MsIcon name="star" :size="15" filled /> <span class="tnum">{{ c.rating }}</span></span>
          • {{ c.note }}
        </p>
        <div class="row-between carrier-foot">
          <span class="eta"><MsIcon :name="c.etaIcon" :size="18" /> {{ c.etaLabel }}</span>
          <b class="price tnum">{{ formatPrice(c.priceEgp) }} <small class="muted">شامل الضريبة</small></b>
        </div>
        <button
          class="btn btn-block carrier-btn"
          :class="selected?.id === c.id ? 'btn-gold' : ''"
          type="button" @click="choose(c)"
        >
          <template v-if="selected?.id === c.id">
            <MsIcon name="check_circle" :size="19" /> تم اختيار شركة الشحن
          </template>
          <template v-else>
            اختر للشحن بـ{{ c.nameAr }}
          </template>
        </button>
      </li>
    </ul>

    <AppSheet :open="sheetOpen && !!selected" :title="selected ? `خط سير الطرد — ${selected.nameAr}` : ''" @close="sheetOpen = false">
      <div v-if="selected" class="tracking">
        <p class="muted tracking-sub"><MsIcon name="local_shipping" :size="18" /> {{ from }} ← {{ to }} • {{ selected.etaLabel }}</p>
        <ol class="steps">
          <li v-for="(s, i) in trackingSteps(selected)" :key="i">
            <span class="step-num tnum">{{ i + 1 }}</span>
            <span class="step-body">
              <strong>{{ s.title }}</strong>
              <small class="muted">{{ s.sub }}</small>
            </span>
            <span class="badge badge-primary">{{ s.tag }}</span>
          </li>
        </ol>
        <div class="row-between sheet-total">
          <span>إجمالي الشحن</span>
          <b class="tnum">{{ formatPrice(selected.priceEgp) }}</b>
        </div>
        <button class="btn btn-block" type="button" @click="proceedToPayment">
          تأكيد ومتابعة للدفع <MsIcon name="arrow_back" flip :size="18" />
        </button>
      </div>
    </AppSheet>
  </main>
</template>

<style scoped>
.quote { margin-top: 14px; }
.quote-head strong { display: inline-flex; align-items: center; gap: 7px; font-size: 14px; }
.btn.mini { padding: 6px 10px; font-size: 13px; }
.quote-fields { display: grid; grid-template-columns: 1fr 1fr; gap: 10px; margin-top: 12px; }
.count-row { display: flex; align-items: center; justify-content: space-between; font-weight: 800; margin-top: 4px; }
.stepper-ctl { display: inline-flex; align-items: center; gap: 14px; }
.stepper-ctl button {
  width: 36px; height: 36px; border-radius: 50%; font-size: 18px; font-weight: 800;
  border: 1px solid var(--outline-variant); background: var(--surface-lowest); color: var(--primary);
}
.stepper-ctl button:disabled { opacity: .4; }
.quote-summary { font-size: 13px; margin: 8px 0 0; }
.filters { margin-top: 16px; }
.carrier-list { list-style: none; margin: 14px 0 0; padding: 0; display: grid; gap: 12px; }
.carrier-card.chosen { border: 2px solid var(--primary); }
.carrier-top { margin-bottom: 10px; }
.carrier-logo {
  display: inline-flex; align-items: center; padding: 6px 12px; border-radius: 10px;
  color: #fff; font-weight: 800; font-size: 13px; letter-spacing: .5px;
}
.carrier-name { font-size: 17px; }
.carrier-note { font-size: 13px; margin: 4px 0 0; display: flex; align-items: center; gap: 5px; flex-wrap: wrap; }
.rating { display: inline-flex; align-items: center; gap: 3px; font-weight: 800; color: #d97706; }
[data-theme='dark'] .rating { color: var(--secondary-container); }
.carrier-foot { margin: 12px 0 14px; }
.eta { display: inline-flex; align-items: center; gap: 6px; font-size: 13px; font-weight: 700; color: var(--on-surface-variant); }
.price { color: var(--primary); font-size: 17px; }
.price small { font-size: 11px; font-weight: 500; }
.carrier-btn { margin-top: 2px; }

.tracking-sub { display: flex; align-items: center; gap: 6px; font-size: 13px; font-weight: 700; margin: 0 0 14px; }
.steps { list-style: none; margin: 0; padding: 0; display: grid; gap: 12px; }
.steps li { display: flex; gap: 12px; align-items: flex-start; }
.step-num {
  width: 28px; height: 28px; border-radius: 50%; flex: none;
  display: inline-flex; align-items: center; justify-content: center;
  background: var(--primary); color: var(--bg); font-weight: 800; font-size: 13px;
}
[data-theme='dark'] .step-num { color: #003061; }
.step-body { flex: 1; display: grid; gap: 2px; }
.step-body strong { font-size: 14px; }
.step-body small { font-size: 12px; line-height: 1.6; }
.sheet-total { margin-top: 18px; padding-top: 14px; border-top: 1px solid var(--outline-variant); font-weight: 800; font-size: 15px; }
.sheet-total b { color: var(--primary); font-size: 19px; }
.tracking .btn { margin-top: 14px; }
</style>
