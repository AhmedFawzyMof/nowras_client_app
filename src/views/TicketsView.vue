<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref } from 'vue'
import { useRouter } from 'vue-router'
import { useAccountStore } from '@/stores/account'
import { useAppStore } from '@/stores/app'
import { useAuthStore } from '@/stores/auth'
import { useToastStore } from '@/stores/toast'
import type { UiTicket } from '@/services/mock'
import { formatDateShort, formatPrice } from '@/utils/format'
import AppHeader from '@/components/AppHeader.vue'
import AppSheet from '@/components/AppSheet.vue'
import QrCode from '@/components/QrCode.vue'
import MsIcon from '@/components/MsIcon.vue'
import heroBusUrl from '@/assets/images/hero-bus.jpg'

const router = useRouter()
const account = useAccountStore()
const appStore = useAppStore()
const auth = useAuthStore()
const toast = useToastStore()

type Tab = 'all' | 'upcoming' | 'past' | 'unpaid'
const tab = ref<Tab>('all')
const nowTick = ref(Date.now())
let timer: ReturnType<typeof setInterval> | undefined

const qrTicket = ref<UiTicket | null>(null)
const cancelTicket = ref<UiTicket | null>(null)
const rescheduleTicket = ref<UiTicket | null>(null)
const newDate = ref('')

onMounted(() => {
  timer = setInterval(() => (nowTick.value = Date.now()), 1000)
})
onBeforeUnmount(() => clearInterval(timer))

const counts = computed(() => ({
  all: account.tickets.length,
  upcoming: account.tickets.filter((t) => t.status === 'upcoming').length,
  past: account.tickets.filter((t) => t.status === 'past').length,
  unpaid: account.tickets.filter((t) => t.status === 'unpaid').length,
}))

const visible = computed(() =>
  tab.value === 'all' ? account.tickets : account.tickets.filter((t) => t.status === tab.value),
)
const upcomingList = computed(() => visible.value.filter((t) => t.status === 'upcoming'))
const pastList = computed(() => visible.value.filter((t) => t.status === 'past'))
const unpaidList = computed(() => visible.value.filter((t) => t.status === 'unpaid'))

function countdown(t: UiTicket): string {
  void nowTick.value
  // departTime like "08:30 ص" — convert to 24h for a real countdown
  const m = /(\d+):(\d+)\s*(ص|م)/.exec(t.departTime)
  let iso = `${t.date}T08:30:00`
  if (m) {
    let h = Number(m[1]) % 12
    if (m[3] === 'م') h += 12
    iso = `${t.date}T${String(h).padStart(2, '0')}:${m[2]}:00`
  }
  const diff = Math.max(0, new Date(iso).getTime() - Date.now())
  const s = Math.floor(diff / 1000)
  const pad = (v: number) => String(v).padStart(2, '0')
  return `${pad(Math.floor(s / 3600))}:${pad(Math.floor((s % 3600) / 60))}:${pad(s % 60)}`
}

function openReschedule(t: UiTicket): void {
  rescheduleTicket.value = t
  newDate.value = t.date
}

function confirmReschedule(): void {
  const t = rescheduleTicket.value
  if (!t || !newDate.value) return
  t.date = newDate.value
  rescheduleTicket.value = null
  toast.show('تم تغيير موعد الرحلة بنجاح', 'event_repeat')
}

function confirmCancel(): void {
  const t = cancelTicket.value
  if (!t) return
  const removed = account.removeTicket(t.id)
  cancelTicket.value = null
  if (removed && removed.status === 'upcoming') {
    account.addTx({
      id: `w-${Date.now()}`, kind: 'refund',
      title: `استرداد تذكرة #${removed.id}`,
      subtitle: `${removed.from} ← ${removed.to}`,
      amount: removed.priceEgp, date: new Date().toISOString().slice(0, 10),
    })
    toast.show('تم إلغاء الحجز وتحويل المبلغ إلى محفظتك', 'account_balance_wallet')
  } else {
    toast.show('تم إلغاء الحجز', 'cancel')
  }
}

function payUnpaid(t: UiTicket): void {
  t.status = 'upcoming'
  t.paymentLabel = 'بطاقة •••• 7500'
  toast.show('تم دفع التذكرة بنجاح', 'payments')
}

function rebook(t: UiTicket): void {
  appStore.setRoute(t.from, t.to)
  void router.push({ name: 'trips', query: { from: t.from, to: t.to, date: t.date, passengers: '1' } })
}
</script>

<template>
  <main class="page">
    <section class="t-hero">
      <img class="hero-img" :src="heroBusUrl" alt="" />
      <AppHeader />
      <div class="row-between t-title-row">
        <h1>تذاكري</h1>
        <span class="t-pills">
          <RouterLink class="wallet-pill" to="/wallet">
            <MsIcon name="account_balance_wallet" :size="16" /> المحفظة
          </RouterLink>
          <span class="count-pill tnum">{{ counts.all }} تذاكر</span>
        </span>
      </div>
    </section>

    <div v-if="!auth.signedIn" class="card empty-box signin-box">
      <MsIcon name="confirmation_number" :size="36" />
      <p class="muted" style="margin: 0">سجّل دخولك لعرض تذاكرك ومحفظتك</p>
      <RouterLink class="btn" to="/login">تسجيل الدخول</RouterLink>
    </div>

    <template v-else>
      <div class="chip-row no-scrollbar" role="tablist" aria-label="تصفية التذاكر">
        <button class="chip" role="tab" :class="{ active: tab === 'all' }" @click="tab = 'all'">الكل ( <span class="tnum">{{ counts.all }}</span> )</button>
        <button class="chip" role="tab" :class="{ active: tab === 'upcoming' }" @click="tab = 'upcoming'">القادمة ( <span class="tnum">{{ counts.upcoming }}</span> )</button>
        <button class="chip" role="tab" :class="{ active: tab === 'past' }" @click="tab = 'past'">السابقة ( <span class="tnum">{{ counts.past }}</span> )</button>
        <button class="chip" role="tab" :class="{ active: tab === 'unpaid' }" @click="tab = 'unpaid'">لم تدفع ( <span class="tnum">{{ counts.unpaid }}</span> )</button>
      </div>

      <div v-if="!visible.length" class="card empty-box" style="margin-top: 14px">
        <MsIcon name="confirmation_number" :size="36" class="muted" />
        <p class="muted" style="margin: 0">لا توجد تذاكر هنا بعد</p>
        <button class="btn" type="button" @click="router.push('/')">احجز رحلتك الآن</button>
      </div>

      <template v-if="upcomingList.length">
        <h2 class="section-title">رحلات السفر القادمة <small class="muted tnum">({{ upcomingList.length }})</small></h2>
        <article v-for="t in upcomingList" :key="t.id" class="card ticket-card">
          <div class="ticket-band">
            <strong><MsIcon name="confirmation_number" :size="18" /> {{ t.typeLabel }} • {{ t.serviceType }}</strong>
            <span class="badge badge-success">مؤكدة</span>
          </div>
          <div class="ticket-body">
            <div class="route-line-up">
              <div class="endpoint">
                <b>{{ t.from }}</b>
                <small class="muted"><span class="tnum">{{ t.departTime }}</span></small>
              </div>
              <span class="dash-line" aria-hidden="true">
                <i class="dot start" /><MsIcon name="directions_bus" :size="20" filled /><i class="dot end" />
              </span>
              <div class="endpoint end">
                <b>{{ t.to }}</b>
                <small class="muted"><span class="tnum">{{ t.arriveTime }}</span></small>
              </div>
            </div>
            <div class="meta3">
              <div><span class="muted meta-lbl">التاريخ</span><b>{{ formatDateShort(t.date) }}</b></div>
              <div><span class="muted meta-lbl">الإركاب</span><b>{{ t.station }}</b></div>
              <div><span class="muted meta-lbl">المقعد</span><b class="tnum">{{ t.seats.join(', ') }}</b></div>
            </div>
            <div class="pay-row">
              <span class="muted pay-lbl"><MsIcon name="credit_card" :size="18" /> وسيلة الدفع</span>
              <b>{{ t.paymentLabel }}</b>
            </div>
            <div class="ticket-divider" />
            <div class="row-between ticket-foot2">
              <span class="tnum muted">#{{ t.id }} • {{ formatPrice(t.priceEgp) }}</span>
              <button class="btn qr-btn" type="button" @click="qrTicket = t">
                <MsIcon name="qr_code_2" :size="18" /> عرض التذكرة
              </button>
            </div>
            <div class="cd-row">
              <span class="cd-lbl"><MsIcon name="timer" :size="18" /> متاح لتغيير التذكرة خلال</span>
              <span class="time-pill tnum" dir="ltr">{{ countdown(t) }}</span>
            </div>
            <div class="ticket-actions">
              <button class="btn grow soft-change" type="button" @click="openReschedule(t)">
                <MsIcon name="event_repeat" :size="18" /> تغيير الموعد
              </button>
              <button class="btn grow soft-cancel" type="button" @click="cancelTicket = t">
                <MsIcon name="cancel" :size="18" /> إلغاء الحجز
              </button>
            </div>
          </div>
        </article>
      </template>

      <template v-if="unpaidList.length">
        <h2 class="section-title">بانتظار الدفع <small class="muted tnum">({{ unpaidList.length }})</small></h2>
        <article v-for="t in unpaidList" :key="t.id" class="card ticket-card unpaid">
          <div class="row-between">
            <strong>{{ t.from }} ← {{ t.to }}</strong>
            <span class="badge badge-error">لم تدفع</span>
          </div>
          <p class="muted meta">{{ formatDateShort(t.date) }} • <span class="tnum">{{ t.departTime }}</span> • {{ t.station }} • {{ t.serviceType }}</p>
          <div class="row-between">
            <span class="tnum muted">#{{ t.id }} • {{ formatPrice(t.priceEgp) }}</span>
            <button class="btn mini" type="button" @click="payUnpaid(t)">
              <MsIcon name="payments" :size="18" /> ادفع الآن
            </button>
          </div>
        </article>
      </template>

      <template v-if="pastList.length">
        <h2 class="section-title">الرحلات السابقة <small class="muted tnum">({{ pastList.length }})</small></h2>
        <article v-for="t in pastList" :key="t.id" class="card past-card">
          <div class="row-between">
            <strong>{{ t.from }} ← {{ t.to }}</strong>
            <span class="badge badge-primary">مكتملة</span>
          </div>
          <p class="muted meta">{{ formatDateShort(t.date) }} • <span class="tnum">{{ t.departTime }}</span> • {{ formatPrice(t.priceEgp) }} • مقعد <span class="tnum">{{ t.seats.join(', ') }}</span></p>
          <div class="row-between">
            <span class="tnum muted">#{{ t.id }}</span>
            <button class="btn btn-outline mini" type="button" @click="rebook(t)">
              <MsIcon name="replay" :size="16" /> إعادة الحجز
            </button>
          </div>
        </article>
      </template>
    </template>

    <!-- QR sheet -->
    <AppSheet :open="qrTicket !== null" :title="qrTicket ? `تذكرة #${qrTicket.id}` : ''" @close="qrTicket = null">
      <div v-if="qrTicket" class="qr-sheet">
        <QrCode :value="qrTicket.id" :size="196" />
        <strong>{{ qrTicket.from }} ← {{ qrTicket.to }}</strong>
        <p class="muted">{{ formatDateShort(qrTicket.date) }} • <span class="tnum">{{ qrTicket.departTime }}</span> • مقعد <span class="tnum">{{ qrTicket.seats.join(', ') }}</span> • {{ qrTicket.station }}</p>
        <p class="muted small">أبرز الرمز للمشرف عند البوابة قبل الإقلاع بـ 15 دقيقة</p>
      </div>
    </AppSheet>

    <!-- Reschedule sheet -->
    <AppSheet :open="rescheduleTicket !== null" title="تغيير موعد الرحلة" @close="rescheduleTicket = null">
      <div v-if="rescheduleTicket">
        <p class="muted sheet-route">{{ rescheduleTicket.from }} ← {{ rescheduleTicket.to }} • <span class="tnum">{{ rescheduleTicket.departTime }}</span></p>
        <label class="field">
          <span>اختر موعداً جديداً على نفس الخط</span>
          <input v-model="newDate" type="date" />
        </label>
        <button class="btn btn-block" type="button" @click="confirmReschedule">
          <MsIcon name="event_repeat" :size="18" /> تأكيد تغيير الموعد
        </button>
      </div>
    </AppSheet>

    <!-- Cancel confirm -->
    <AppSheet :open="cancelTicket !== null" title="إلغاء الحجز" @close="cancelTicket = null">
      <div v-if="cancelTicket" class="confirm-body">
        <MsIcon name="cancel" :size="44" class="danger-ic" />
        <p>هل أنت متأكد من إلغاء تذكرة <b class="tnum">#{{ cancelTicket.id }}</b>؟</p>
        <p class="muted">سيتم تحويل مبلغ التذكرة (<span class="tnum">{{ formatPrice(cancelTicket.priceEgp) }}</span>) فوراً إلى محفظتك.</p>
        <div class="confirm-actions">
          <button class="btn btn-outline grow" type="button" @click="cancelTicket = null">تراجع</button>
          <button class="btn btn-danger grow" type="button" @click="confirmCancel">
            <MsIcon name="cancel" :size="18" /> نعم، إلغِ الحجز
          </button>
        </div>
      </div>
    </AppSheet>
  </main>
</template>

<style scoped>
.head { margin: 8px 0 14px; }
.head h1 { font-size: 26px; font-weight: 800; }
.sub { margin: 4px 0 0; font-size: 13px; }
.wallet-chip {
  display: inline-flex; align-items: center; gap: 7px; text-decoration: none;
  background: var(--surface-lowest); color: var(--on-surface);
  border: 1px solid var(--outline-variant); border-radius: 999px; padding: 9px 14px;
  font-size: 13px; font-weight: 700; box-shadow: var(--shadow-card);
}
.wallet-chip b { color: var(--primary); }
.signin-box { margin-top: 16px; }
.ticket-card { margin-top: 12px; }
.ticket-card strong { display: inline-flex; align-items: center; gap: 7px; font-size: 15px; }
.route-line { display: flex; align-items: center; gap: 12px; margin: 14px 0 10px; }
.endpoint { display: grid; gap: 1px; }
.endpoint.end { margin-inline-start: auto; text-align: end; }
.endpoint b { font-size: 17px; }
.endpoint span { font-size: 13px; color: var(--on-surface-variant); font-weight: 700; }
.bus-mid { color: var(--primary); margin-inline-start: auto; }
.rows { margin: 0; display: grid; gap: 7px; font-size: 13px; }
.rows > div { display: flex; justify-content: space-between; }
.rows dt { color: var(--on-surface-variant); }
.rows dd { margin: 0; font-weight: 700; }
.ticket-foot { margin-top: 12px; padding-top: 12px; border-top: 1px dashed var(--outline-variant); font-size: 13px; }
.btn.mini { padding: 8px 14px; font-size: 13px; }
.countdown {
  display: flex; align-items: center; gap: 6px;
  background: var(--surface-beige); color: var(--on-secondary-container);
  border-radius: var(--radius-md); padding: 9px 12px; font-size: 13px; font-weight: 700; margin: 12px 0 0;
}
[data-theme='dark'] .countdown { color: var(--secondary-container); }
.ticket-actions { display: flex; gap: 10px; margin-top: 12px; }
.grow { flex: 1; }
.btn-danger-outline {
  display: inline-flex; align-items: center; justify-content: center; gap: 8px;
  background: var(--surface-lowest); color: var(--error);
  border: 1px solid var(--error-container); border-radius: 999px;
  padding: 14px 22px; font-weight: 700; font-size: 15px;
}
.past-card, .ticket-card.unpaid { margin-top: 12px; }
.unpaid { border-inline-start: 4px solid var(--error); }
.meta { font-size: 13px; margin: 8px 0 10px; }
.qr-sheet { display: grid; justify-items: center; gap: 8px; text-align: center; padding-bottom: 4px; }
.qr-sheet strong { font-size: 17px; }
.qr-sheet p { margin: 0; font-size: 13px; }
.qr-sheet .small { font-size: 12px; }
.sheet-route { font-size: 14px; font-weight: 700; margin: 0 0 14px; }
.confirm-body { display: grid; justify-items: center; gap: 8px; text-align: center; }
.confirm-body p { margin: 0; font-size: 14px; }
.danger-ic { color: var(--error); }
.confirm-actions { display: flex; gap: 10px; width: 100%; margin-top: 12px; }

/* _4 hero + navy-band ticket */
.t-hero {
  background: var(--hero-grad); color: #fff;
  margin: -16px -16px 0; padding: 2px 8px 18px;
  position: relative; overflow: hidden;
}
.t-hero .hero-img {
  position: absolute; inset: 0; width: 100%; height: 100%;
  object-fit: cover; object-position: 32% 38%;
}
.t-hero::after {
  content: ''; position: absolute; inset: 0;
  background: linear-gradient(180deg, rgba(0, 52, 104, 0.66), rgba(0, 34, 66, 0.94));
}
.t-hero > *:not(.hero-img) { position: relative; z-index: 1; }
.t-hero :deep(.brand-text strong) { color: #fff; }
.t-hero :deep(.brand-text small) { color: #b9d2f0; }
.t-hero :deep(.icon-btn.plain) {
  color: #fff; background: rgba(255, 255, 255, 0.12);
  border: 1px solid rgba(255, 255, 255, 0.2); border-radius: 50%;
}
.t-title-row { margin-top: 14px; padding-inline: 8px; }
.t-title-row h1 { font-size: 24px; font-weight: 800; color: #fff; }
.t-pills { display: inline-flex; gap: 8px; align-items: center; }
.wallet-pill {
  display: inline-flex; align-items: center; gap: 6px; text-decoration: none;
  background: var(--secondary-container); color: var(--on-secondary-container);
  border-radius: 999px; padding: 7px 14px; font-size: 12px; font-weight: 800;
}
.count-pill {
  border: 1px solid rgba(255, 255, 255, 0.35); background: rgba(255, 255, 255, 0.12);
  color: #fff; border-radius: 999px; padding: 6px 12px; font-size: 12px; font-weight: 800;
}
.ticket-card { padding: 0; overflow: hidden; margin-top: 12px; }
.ticket-band {
  background: var(--primary-container); color: #fff;
  display: flex; align-items: center; justify-content: space-between;
  padding: 12px 16px;
}
.ticket-band strong { display: inline-flex; align-items: center; gap: 7px; font-size: 14px; color: #fff; }
.ticket-band .badge-success { background: var(--success-container); color: var(--on-success-container); }
.ticket-body { padding: 16px; }
.route-line-up { display: flex; align-items: flex-start; gap: 10px; }
.route-line-up .endpoint { display: grid; gap: 2px; min-width: 0; }
.route-line-up .endpoint.end { margin-inline-start: auto; text-align: end; }
.route-line-up .endpoint b { font-size: 16px; }
.route-line-up .endpoint small { font-size: 12px; font-weight: 700; }
.dash-line { flex: 1; display: flex; align-items: center; gap: 5px; color: var(--primary); margin-top: 14px; }
.dash-line::before, .dash-line::after { content: ''; flex: 1; border-top: 2px dashed var(--outline-variant); }
.dash-line .dot { width: 8px; height: 8px; border-radius: 50%; flex: none; }
.dash-line .dot.start { background: var(--primary); }
.dash-line .dot.end { border: 2px solid var(--primary); background: var(--surface-lowest); }
.meta3 {
  display: grid; grid-template-columns: 1fr 1fr 1fr;
  margin-top: 14px; padding-top: 12px;
  border-top: 1px solid var(--surface-container);
}
.meta3 > div { display: grid; gap: 3px; }
.meta3 > div + div { border-inline-start: 1px solid var(--surface-container); padding-inline-start: 12px; }
.meta-lbl { font-size: 11px; font-weight: 600; }
.meta3 b { font-size: 14px; font-weight: 800; }
.pay-row { display: flex; align-items: center; justify-content: space-between; margin-top: 12px; font-size: 13px; }
.pay-lbl { display: inline-flex; align-items: center; gap: 6px; font-weight: 600; }
.ticket-divider { border-top: 1px dashed var(--outline-variant); margin: 14px -16px 12px; }
.ticket-foot2 { font-size: 13px; }
.btn.qr-btn {
  background: var(--surface-container); color: var(--on-surface);
  padding: 8px 14px; font-size: 13px;
}
.cd-row {
  display: flex; align-items: center; justify-content: space-between;
  background: var(--surface-beige); border-radius: 12px;
  padding: 9px 12px; margin-top: 12px; font-size: 13px; font-weight: 700;
  color: var(--on-secondary-container);
}
[data-theme='dark'] .cd-row { color: var(--secondary-container); }
.cd-lbl { display: inline-flex; align-items: center; gap: 6px; }
.time-pill {
  background: var(--surface-lowest); color: var(--primary);
  border-radius: 8px; padding: 3px 10px; font-weight: 800;
  border: 1px solid var(--outline-variant);
}
.btn.soft-change { background: var(--surface-container); color: var(--primary); }
.btn.soft-cancel {
  background: color-mix(in srgb, var(--error-container) 55%, var(--surface-lowest));
  color: var(--error);
}

</style>
