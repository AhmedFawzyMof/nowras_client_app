<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { useRouter } from 'vue-router'
import { USE_MOCK_FALLBACK, fetchOffers, type OfferCoupon } from '@/services/api'
import { mockOffers, type Offer } from '@/services/mock'
import { useBookingStore } from '@/stores/booking'
import { useToastStore } from '@/stores/toast'
import { formatDateShort } from '@/utils/format'
import AppHeader from '@/components/AppHeader.vue'
import MsIcon from '@/components/MsIcon.vue'

const router = useRouter()
const booking = useBookingStore()
const toast = useToastStore()

const GRADIENTS = [
  'linear-gradient(135deg,#70000e,#b12a2e)',
  'linear-gradient(135deg,#003468,#134b8a)',
  'linear-gradient(135deg,#80561a,#fec47e)',
  'linear-gradient(135deg,#6d28d9,#9333ea)',
]

function mapOffer(c: OfferCoupon, i: number): Offer {
  const value = Number(c.discountValue) || 0
  return {
    id: String(c.id),
    title: c.title || c.code,
    route: c.description ?? '',
    discountLabel: c.discountType === 'percentage' ? `خصم ${value}%` : `خصم ${value} ج.م`,
    detail: c.description ?? '',
    code: c.code,
    validUntil: c.validUntil ? String(c.validUntil).slice(0, 10) : '',
    category: 'العام',
    icon: 'local_offer',
    gradient: GRADIENTS[i % GRADIENTS.length] ?? GRADIENTS[0]!,
  }
}

const offers = ref<Offer[]>(USE_MOCK_FALLBACK ? [...mockOffers] : [])
const offersError = ref(false)

onMounted(async () => {
  try {
    const rows = await fetchOffers()
    offers.value = rows.map(mapOffer)
  } catch {
    if (!USE_MOCK_FALLBACK) offersError.value = true
  }
})

const category = ref('الكل')
const categories = computed(() => ['الكل', ...new Set(offers.value.map((o) => o.category))])
const visible = computed(() =>
  category.value === 'الكل' ? offers.value : offers.value.filter((o) => o.category === category.value),
)

async function copyCode(code: string): Promise<void> {
  try {
    await navigator.clipboard.writeText(code)
    toast.show(`تم نسخ الكود ${code} بنجاح`, 'content_copy')
  } catch {
    toast.show(`كود الخصم: ${code}`, 'sell')
  }
}

function applyOffer(code: string): void {
  booking.promoCode = code
  toast.show(`انسخ الكود ${code} والصقه عند مراجعة الحجز`, 'sell')
  void router.push('/')
}
</script>

<template>
  <main class="page">
    <AppHeader />
    <div class="head">
      <h1>العروض والخصومات</h1>
      <p class="muted sub"><span class="tnum">{{ offers.length }}</span> أكواد نشطة — انسخ كود الخط وأضفه في خانة كود الخصم عند حجز تذكرتك</p>
      <p v-if="offersError" class="muted sub">تعذر تحميل العروض — تحقق من الاتصال وحاول مجدداً</p>
    </div>

    <div class="chip-row no-scrollbar" role="tablist" aria-label="تصنيفات العروض">
      <button
        v-for="c in categories" :key="c" type="button" class="chip" role="tab"
        :aria-selected="category === c" :class="{ active: category === c }" @click="category = c"
      >{{ c }}<span v-if="c !== 'الكل'" class="tnum">({{ offers.filter((o) => o.category === c).length }})</span></button>
    </div>

    <article v-for="offer in visible" :key="offer.id" class="card offer-card">
      <div class="offer-hero" :style="{ background: offer.gradient }">
        <span class="offer-ic"><MsIcon :name="offer.icon" :size="30" filled /></span>
        <div class="offer-hero-text">
          <b>{{ offer.discountLabel }}</b>
          <small>{{ offer.route }}</small>
        </div>
        <span class="badge hero-badge">نشط</span>
      </div>
      <h2>{{ offer.title }}</h2>
      <p class="muted detail">{{ offer.detail }}</p>
      <div class="code-row">
        <span class="code-box" dir="ltr">{{ offer.code }}</span>
        <button class="btn btn-outline mini" type="button" @click="copyCode(offer.code)">
          <MsIcon name="content_copy" :size="17" /> نسخ الكود
        </button>
      </div>
      <div class="row-between offer-foot">
        <small class="muted">ساري حتى {{ formatDateShort(offer.validUntil) }}</small>
        <button class="btn btn-ghost mini" type="button" @click="applyOffer(offer.code)">
          احجز بهذا الكود <MsIcon name="arrow_back" flip :size="16" />
        </button>
      </div>
    </article>

    <div v-if="!visible.length" class="card empty-box" style="margin-top: 14px">
      <MsIcon name="local_offer" :size="36" class="muted" />
      <p class="muted" style="margin: 0">لا توجد عروض في هذا التصنيف حالياً</p>
    </div>
  </main>
</template>

<style scoped>
.head h1 { font-size: 26px; font-weight: 800; margin-top: 6px; }
.sub { font-size: 13px; margin: 6px 0 16px; line-height: 1.7; }
.offer-card { margin-top: 14px; padding: 0; overflow: hidden; }
.offer-hero {
  display: flex; align-items: center; gap: 12px;
  padding: 18px 16px; color: #fff;
}
.offer-ic {
  width: 52px; height: 52px; border-radius: 18px; flex: none;
  display: inline-flex; align-items: center; justify-content: center;
  background: rgba(255, 255, 255, 0.2);
}
.offer-hero-text { flex: 1; display: grid; min-width: 0; }
.offer-hero-text b { font-size: 19px; }
.offer-hero-text small { font-size: 12px; opacity: .9; }
.hero-badge { background: rgba(255,255,255,.25); color: #fff; }
.offer-card h2 { font-size: 16px; font-weight: 800; margin: 14px 16px 2px; }
.detail { font-size: 13px; margin: 2px 16px 0; }
.code-row { display: flex; gap: 10px; margin: 14px 16px 0; }
.code-box {
  flex: 1; display: flex; align-items: center; justify-content: center;
  border: 1.5px dashed var(--outline); border-radius: var(--radius-md);
  font-weight: 800; letter-spacing: 2px; font-size: 16px; padding: 10px;
  background: var(--surface-low);
}
.btn.mini { padding: 9px 16px; font-size: 13px; }
.offer-foot { padding: 12px 16px 14px; }
.offer-foot .btn-ghost { padding-inline: 6px; }
</style>
