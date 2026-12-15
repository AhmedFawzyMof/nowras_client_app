<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { useRouter } from 'vue-router'
import { storeToRefs } from 'pinia'
import { useAppStore } from '@/stores/app'
import { useAuthStore } from '@/stores/auth'
import { useAccountStore } from '@/stores/account'
import { useToastStore } from '@/stores/toast'
import { USE_MOCK_FALLBACK, fetchFeaturedTrips, fetchStations } from '@/services/api'
import {
  featuredDestinations,
  governorates,
  mockStations,
  todaysDepartures,
  type DepartureRow,
  type UiStation,
} from '@/services/mock'
import { formatDateShort, formatDuration, formatPrice } from '@/utils/format'
import AppHeader from '@/components/AppHeader.vue'
import MsIcon from '@/components/MsIcon.vue'
import heroBusUrl from '@/assets/images/hero-bus.jpg'

const router = useRouter()
const store = useAppStore()
const { search } = storeToRefs(store)
const auth = useAuthStore()
const account = useAccountStore()
const toast = useToastStore()

const stations = ref<UiStation[]>(USE_MOCK_FALLBACK ? [...mockStations] : [])
const departures = ref<DepartureRow[]>(USE_MOCK_FALLBACK ? [...todaysDepartures] : [])
const gov = ref('القاهرة')
const rating = ref(0)
const ratingTags = ref<string[]>([])
const rated = ref(false)

const cities = computed(() => [...new Set(stations.value.map((s) => s.city))])

function stationShortLabel(city: string): string {
  const st = stations.value.find((s) => s.city === city)
  const name = st ? st.name.replace(' الرئيسية', '') : city
  return `${city} — ${name}`
}
const fromLabel = computed(() => stationShortLabel(search.value.from))
const toLabel = computed(() => stationShortLabel(search.value.to))
const weekdayFmt = new Intl.DateTimeFormat('ar-EG-u-nu-latn', { weekday: 'long' })
function dateLabel(iso: string): string {
  const d = new Date(iso + 'T00:00:00')
  return Number.isNaN(d.getTime()) ? iso : `${weekdayFmt.format(d)}، ${formatDateShort(iso)}`
}
function scrollToDestinations(): void {
  document.getElementById('destinations')?.scrollIntoView({ behavior: 'smooth', block: 'start' })
}
const firstName = computed(() => (auth.signedIn ? auth.user?.name.split(' ')[0] : null))
const upcomingTicket = computed(() => account.tickets.find((t) => t.status === 'upcoming'))
const filteredDepartures = computed(() =>
  departures.value.filter((d) => !gov.value || d.from === gov.value),
)
const parcelTypes = ['مستندات ظرف أوراق A4 صغير حتى 500 جم', 'متوسط A4 (حتى 850 جم)', 'كبير +1.5 كجم']
const ratingOptions = ['موعد دقيق', 'نظافة ممتازة', 'تعامل راقٍ', 'قيادة آمنة']

async function load(): Promise<void> {
  try {
    const rows = await fetchStations()
    if (rows.length) {
      stations.value = rows.map((s, i) => ({
        id: s.id,
        name: s.name,
        city: s.city || s.nameEn || s.name,
        address: s.address ?? '',
        phone: s.phone ?? '',
        tripsPerDay: 3,
        // keep index deterministic
        ...(i === 0 ? {} : {}),
      }))
    }
  } catch {
    /* no live data: mock only in dev-fallback mode */
  }
  try {
    const groups = await fetchFeaturedTrips()
    const trips = groups.flatMap((g) => g.trips)
    if (trips.length) {
      departures.value = trips.slice(0, 6).map((t) => ({
        time: String(t.departureTime ?? ''),
        from: t.from,
        to: t.to,
        station: t.from,
        serviceType: t.serviceType ?? 'النورس باص',
        seatsLeft: 9,
        priceEgp: t.priceEgp,
      }))
    }
  } catch {
    /* no live data: mock only in dev-fallback mode */
  }
  if (auth.signedIn) void account.loadAll()
}

function submit(): void {
  if (search.value.mode === 'parcel') {
    void router.push({
      name: 'parcels',
      query: { from: search.value.from, to: search.value.to, type: search.value.parcelType, count: String(search.value.parcelCount) },
    })
    return
  }
  void router.push({
    name: 'trips',
    query: {
      from: search.value.from,
      to: search.value.to,
      date: search.value.date,
      passengers: String(search.value.passengers),
    },
  })
}

function goDestination(city: string): void {
  store.setRoute(search.value.from, city)
  toast.show(`تم اختيار ${city} كوجهة — ابحث عن رحلتك`, 'location_on')
}

function bookDeparture(d: DepartureRow): void {
  store.setRoute(d.from, d.to)
  search.value.date = new Date().toISOString().slice(0, 10)
  void router.push({ name: 'trips', query: { from: d.from, to: d.to, date: search.value.date, passengers: '1' } })
}

function submitRating(): void {
  if (!rating.value) {
    toast.show('اختر عدد النجوم أولاً', 'star')
    return
  }
  rated.value = true
  toast.show('شكراً لك! تم تسجيل تقييمك بنجاح')
}

function toggleTag(tag: string): void {
  ratingTags.value = ratingTags.value.includes(tag)
    ? ratingTags.value.filter((t) => t !== tag)
    : [...ratingTags.value, tag]
}

onMounted(load)
</script>

<template>
  <main class="page home">
    <section class="hero">
      <img class="hero-img" :src="heroBusUrl" alt="" />
      <AppHeader />
      <div class="hero-text">
        <p class="greet">أهلاً بك{{ firstName ? `، ${firstName}` : '' }}</p>
        <div class="row-between">
          <h1>إلى أين رحلتك القادمة؟</h1>
          <span class="badge routes-badge"><span class="gold-dot" /> 14 خط مباشر</span>
        </div>
      </div>
    </section>

    <!-- Search -->
    <form class="card search-card" @submit.prevent="submit">
      <div class="seg" role="tablist" aria-label="نوع الخدمة">
        <button
          type="button" class="seg-btn" :class="{ active: search.mode === 'trip' }"
          @click="search.mode = 'trip'"
        >
          <MsIcon name="confirmation_number" :size="18" /> التذاكر
        </button>
        <button
          type="button" class="seg-btn" :class="{ active: search.mode === 'parcel' }"
          @click="search.mode = 'parcel'"
        >
          <MsIcon name="inventory_2" :size="18" /> شحن طرود
        </button>
        <button
          type="button" class="seg-btn"
          @click="search.mode = 'trip'; scrollToDestinations()"
        >
          <MsIcon name="alt_route" :size="18" /> الخطوط
        </button>
      </div>

      <template v-if="search.mode === 'trip'">
        <div class="type-row" role="radiogroup" aria-label="نوع الرحلة">
          <button
            type="button" class="type-pill" role="radio" :aria-checked="search.tripType === 'oneway'"
            :class="{ active: search.tripType === 'oneway' }" @click="search.tripType = 'oneway'"
          >ذهاب فقط</button>
          <button
            type="button" class="type-pill" role="radio" :aria-checked="search.tripType === 'round'"
            :class="{ active: search.tripType === 'round' }" @click="search.tripType = 'round'"
          >ذهاب وعودة</button>
          <span class="pax-wrap">
            <MsIcon name="person" :size="16" /> {{ search.passengers }} راكب
            <select v-model.number="search.passengers" class="overlay-select" aria-label="عدد الركاب">
              <option v-for="n in 10" :key="n" :value="n">{{ n }} راكب</option>
            </select>
          </span>
        </div>

        <div class="route-box">
          <div class="route-block">
            <MsIcon name="trip_origin" :size="20" class="origin-ic" />
            <span class="rb-body">
              <small>السفر من</small>
              <b>{{ fromLabel }}</b>
            </span>
            <select v-model="search.from" class="overlay-select" required aria-label="السفر من">
              <option v-for="c in cities" :key="c" :value="c">{{ c }}</option>
            </select>
          </div>
          <div class="route-divider" />
          <button type="button" class="swap" aria-label="تبديل الاتجاه" @click="store.swap()">
            <MsIcon name="swap_vert" :size="18" />
          </button>
          <div class="route-block">
            <MsIcon name="location_on" :size="20" class="dest-ic" filled />
            <span class="rb-body">
              <small>الوصول إلى</small>
              <b>{{ toLabel }}</b>
            </span>
            <select v-model="search.to" class="overlay-select" required aria-label="الوصول إلى">
              <option v-for="c in cities" :key="c" :value="c">{{ c }}</option>
            </select>
          </div>
        </div>

        <div class="date-box">
          <MsIcon name="calendar_today" :size="20" class="date-ic" />
          <span class="rb-body">
            <small>تاريخ السفر</small>
            <b>{{ dateLabel(search.date) }}</b>
          </span>
          <span class="change-txt">تغيير</span>
          <input v-model="search.date" type="date" class="overlay-select" required aria-label="تاريخ السفر" />
        </div>
        <div v-if="search.tripType === 'round'" class="date-box">
          <MsIcon name="event_repeat" :size="20" class="date-ic" />
          <span class="rb-body">
            <small>تاريخ العودة</small>
            <b>{{ dateLabel(search.returnDate) }}</b>
          </span>
          <span class="change-txt">تغيير</span>
          <input v-model="search.returnDate" type="date" class="overlay-select" aria-label="تاريخ العودة" />
        </div>
      </template>

      <template v-else>
        <div class="route-fields">
          <label class="route-field">
            <MsIcon name="trip_origin" :size="22" class="origin-ic" />
            <span class="rf-body">
              <small>عنوان الاستلام</small>
              <select v-model="search.from" aria-label="عنوان الاستلام">
                <option v-for="c in cities" :key="c" :value="c">{{ c }}</option>
              </select>
            </span>
            <MsIcon name="expand_more" :size="20" class="muted" />
          </label>
          <label class="route-field">
            <MsIcon name="location_on" :size="22" class="dest-ic" />
            <span class="rf-body">
              <small>عنوان التسليم</small>
              <select v-model="search.to" aria-label="عنوان التسليم">
                <option v-for="c in cities" :key="c" :value="c">{{ c }}</option>
              </select>
            </span>
            <MsIcon name="expand_more" :size="20" class="muted" />
          </label>
        </div>
        <label class="field" style="margin-top: 12px">
          <span>نوع الطرد</span>
          <select v-model="search.parcelType" class="field-select">
            <option v-for="t in parcelTypes" :key="t" :value="t">{{ t }}</option>
          </select>
        </label>
        <div class="count-row">
          <span><MsIcon name="package_2" :size="20" /> العدد</span>
          <span class="stepper-ctl">
            <button type="button" aria-label="إنقاص" :disabled="search.parcelCount <= 1" @click="search.parcelCount--">−</button>
            <b class="tnum">{{ search.parcelCount }} طرد</b>
            <button type="button" aria-label="زيادة" :disabled="search.parcelCount >= 9" @click="search.parcelCount++">+</button>
          </span>
        </div>
      </template>

      <button class="btn btn-block search-btn" type="submit">
        <MsIcon name="search" :size="20" />
        {{ search.mode === 'trip' ? 'ابحث عن رحلات' : 'احسب تكلفة الشحن' }}
      </button>
    </form>

    <!-- Parcel banner -->
    <button class="parcel-banner" type="button" @click="search.mode = 'parcel'">
      <span class="pb-ic"><MsIcon name="local_shipping" :size="26" /></span>
      <span class="pb-text">
        <strong>شحن سريع بين المحافظات</strong>
        <small>تسليم في نفس اليوم عبر أسطول النورس باص</small>
      </span>
      <MsIcon name="chevron_left" :size="22" />
    </button>

    <!-- Featured destinations -->
    <div class="row-between head-row" id="destinations">
      <h2 class="section-title" style="margin-top: 0">وجهات مميزة</h2>
      <button class="btn btn-ghost small" type="button" @click="toast.show('كل الوجهات ظاهرة بالأسفل', 'location_on')">عرض الكل</button>
    </div>
    <div class="dest-row no-scrollbar">
      <button
        v-for="d in featuredDestinations" :key="d.city" type="button"
        class="dest-card" @click="goDestination(d.city)"
      >
        <img class="dest-photo" :src="d.image" :alt="d.city" loading="lazy" />
        <span class="dest-price">من {{ formatPrice(d.priceEgp) }}</span>
        <span class="dest-gradient">
          <small>{{ formatDuration(d.durationMin) }} • {{ d.note }}</small>
          <strong>{{ d.city }}</strong>
        </span>
      </button>
    </div>

    <!-- Upcoming ticket (_16) -->
    <template v-if="auth.signedIn && upcomingTicket">
      <div class="row-between head-row">
        <h2 class="section-title" style="margin-top: 0">رحلاتي القادمة</h2>
        <span class="badge badge-success"><MsIcon name="check_circle" :size="13" /> مدفوعة</span>
      </div>
      <article class="card up-card" @click="router.push('/tickets')">
        <div class="row-between up-top">
          <span class="up-pills">
            <span class="badge badge-primary tnum">#{{ upcomingTicket.id }}</span>
            <span class="muted up-date">{{ formatDateShort(upcomingTicket.date) }}</span>
          </span>
          <span class="badge badge-gold tnum">مقعد {{ upcomingTicket.seats.join(', ') }}</span>
        </div>
        <div class="route-line-up">
          <div class="endpoint">
            <b>{{ upcomingTicket.from }}</b>
            <small class="muted"><span class="tnum">{{ upcomingTicket.departTime }}</span> • {{ upcomingTicket.station }}</small>
          </div>
          <span class="dash-line" aria-hidden="true">
            <i class="dot start" /><MsIcon name="directions_bus" :size="20" filled /><i class="dot end" />
          </span>
          <div class="endpoint end">
            <b>{{ upcomingTicket.to }}</b>
            <small class="muted"><span class="tnum">{{ upcomingTicket.arriveTime }}</span> • المحطة المركزية</small>
          </div>
        </div>
        <div class="up-divider" />
        <div class="row-between up-foot">
          <span class="paid-ok"><MsIcon name="verified" :size="18" /> مدفوعة • <b class="tnum">{{ formatPrice(upcomingTicket.priceEgp) }}</b></span>
          <span class="board-btn"><MsIcon name="qr_code_2" :size="18" /> بطاقة الصعود</span>
        </div>
      </article>
    </template>

    <!-- Governorate departures (_16) -->
    <div class="row-between head-row">
      <h2 class="section-title" style="margin-top: 0">الرحلات المباشرة من كل محافظة</h2>
      <span class="today-link">انطلاق اليوم</span>
    </div>
    <div class="chip-row no-scrollbar" role="tablist" aria-label="المحافظات">
      <button
        v-for="g in governorates" :key="g" type="button" class="chip" role="tab"
        :aria-selected="gov === g" :class="{ active: gov === g }" @click="gov = g"
      >{{ g }}</button>
    </div>
    <div class="card dep-wrap">
      <button
        v-for="d in filteredDepartures" :key="d.time + d.to" type="button"
        class="dep-row" @click="bookDeparture(d)"
      >
        <span class="dep-ic"><MsIcon name="directions_bus" :size="22" filled /></span>
        <span class="dep-body">
          <strong><span class="tnum">{{ d.time }}</span> • {{ d.from }} ← {{ d.to }}</strong>
          <small class="muted">{{ d.station }} • {{ d.serviceType }} • متبقي {{ d.seatsLeft }} مقاعد</small>
        </span>
        <b class="price tnum">{{ formatPrice(d.priceEgp) }}</b>
      </button>
      <div v-if="!filteredDepartures.length" class="empty-box">
        <MsIcon name="directions_bus" :size="36" class="muted" />
        <p class="muted" style="margin: 0">لا توجد رحلات انطلاق اليوم من {{ gov }}</p>
      </div>
    </div>

    <!-- Live bus (_1 extra) -->
    <h2 class="section-title">أوتوبيسات النورس باص شغالة دلوقتي</h2>
    <p class="muted section-sub">اضغط على أي أتوبيس عشان تشوف تفاصيله وتحجز عليه</p>
    <article class="card live-card">
      <div class="row-between">
        <strong>حافلة النورس #104 <span class="badge badge-gold">VIP فاخرة</span></strong>
        <span class="rating"><MsIcon name="star" :size="16" filled /> 4.9</span>
      </div>
      <p class="live-route">القاهرة — محطة رمسيس ← الإسكندرية — محرم بك</p>
      <p class="muted live-meta">اليوم • الوصول خلال 45 دقيقة • <b class="price tnum">{{ formatPrice(190) }}</b></p>
      <div class="live-actions">
        <button class="btn grow" type="button" @click="bookDeparture(todaysDepartures[1]!)">
          <MsIcon name="confirmation_number" :size="18" /> احجز على هذه الرحلة — اليوم
        </button>
        <button class="icon-btn" type="button" aria-label="تنبيه بوصول الرحلة" @click="toast.show('هنبلّغك قبل وصول الرحلة للمحطة', 'notifications_active')">
          <MsIcon name="notifications_active" />
        </button>
      </div>
    </article>

    <!-- Rating widget (_1 extra) -->
    <section class="card rating-card" aria-label="قيّم رحلاتك السابقة">
      <h3><MsIcon name="qr_code_2" :size="20" /> قيّم رحلاتك السابقة</h3>
      <template v-if="!rated">
        <p class="muted" style="margin: 6px 0 4px; font-size: 13px">
          القاهرة ← الإسكندرية • حافلة VIP 204 • مكتملة — كيف كانت تجربتك؟
        </p>
        <div class="stars" role="radiogroup" aria-label="التقييم بالنجوم">
          <button
            v-for="n in 5" :key="n" type="button" class="star-btn" role="radio"
            :aria-checked="rating === n" :aria-label="`${n} نجوم`"
            @click="rating = n"
          >
            <MsIcon name="star" :size="34" :filled="rating >= n" />
          </button>
        </div>
        <div class="chip-row no-scrollbar">
          <button
            v-for="t in ratingOptions" :key="t" type="button" class="chip"
            :class="{ active: ratingTags.includes(t) }" @click="toggleTag(t)"
          >{{ t }}</button>
        </div>
        <button class="btn btn-block" type="button" style="margin-top: 14px" @click="submitRating">إرسال التقييم</button>
      </template>
      <p v-else class="thanks"><MsIcon name="check_circle" :size="22" /> شكراً لك! تم تسجيل تقييمك بنجاح.</p>
    </section>
  </main>
</template>

<style scoped>
.home { padding-top: 0; }
.hero {
  background: var(--hero-grad); color: #fff;
  margin: 0 -16px; padding: 6px 8px 84px;
  border-radius: 0 0 28px 28px;
  position: relative; overflow: hidden;
}
.hero-img {
  position: absolute; inset: 0; width: 100%; height: 100%;
  object-fit: cover; object-position: 32% 38%;
}
.hero::after {
  content: ''; position: absolute; inset: 0;
  background: linear-gradient(180deg, rgba(0, 52, 104, 0.66) 0%, rgba(0, 52, 104, 0.82) 58%, rgba(0, 34, 66, 0.94) 100%);
}
.hero > *:not(.hero-img) { position: relative; z-index: 1; }
.hero :deep(.brand-text strong) { color: #fff; }
.hero :deep(.brand-text small) { color: #b9d2f0; }
.hero :deep(.icon-btn.plain) {
  color: #fff;
  background: rgba(255, 255, 255, 0.12);
  border: 1px solid rgba(255, 255, 255, 0.2);
  border-radius: 50%;
}
.hero-text { padding: 14px 16px 0; }
.greet { margin: 0; color: #b9d2f0; font-size: 14px; font-weight: 700; }
.hero-text h1 { font-size: 27px; font-weight: 800; margin: 6px 0 10px; }
.routes-badge { background: rgba(255, 255, 255, 0.16); color: #fff; }

.quick-row { display: grid; grid-template-columns: repeat(3, 1fr); gap: 10px; margin-top: 18px; }
.quick {
  display: grid; justify-items: center; gap: 7px; padding: 14px 6px;
  color: var(--on-surface); text-decoration: none; font-size: 13px; font-weight: 800;
  border: 1px solid var(--outline-variant); cursor: pointer; font-family: inherit; background: var(--surface-lowest);
}
.q-ic {
  width: 46px; height: 46px; border-radius: 16px;
  display: inline-flex; align-items: center; justify-content: center;
  background: var(--surface-container); color: var(--primary);
}
.q-ic.gold { background: var(--secondary-container); color: var(--on-secondary-container); }

.search-card { margin-top: -58px; border-radius: 28px; position: relative; z-index: 2; }
.seg {
  display: flex; gap: 4px; padding: 4px; border-radius: 999px;
  background: var(--surface-container); margin-bottom: 12px;
}
.seg.soft { background: var(--surface-low); }
.seg-btn {
  flex: 1; display: inline-flex; align-items: center; justify-content: center; gap: 6px;
  border: 0; border-radius: 999px; padding: 9px 10px;
  background: transparent; color: var(--on-surface-variant);
  font-weight: 800; font-size: 13px; transition: all 100ms ease-out;
}
.seg-btn.active { background: var(--surface-lowest); color: var(--primary); box-shadow: var(--shadow-card); }
.pax-chip {
  display: inline-flex; align-items: center; gap: 4px; align-self: center;
  padding-inline: 6px; font-size: 12px; font-weight: 700; color: var(--on-surface-variant); flex: none;
}
.route-fields { display: grid; gap: 10px; position: relative; }
.route-field {
  display: flex; align-items: center; gap: 10px;
  background: var(--surface-low); border: 1px solid var(--outline-variant);
  border-radius: var(--radius-lg); padding: 10px 12px;
}
.origin-ic { color: var(--primary); flex: none; }
.dest-ic { color: var(--tertiary-container); color: #b12a2e; flex: none; }
[data-theme='dark'] .dest-ic { color: #ff8a80; }
.rf-body { flex: 1; min-width: 0; display: grid; }
.rf-body small { font-size: 11px; font-weight: 700; color: var(--on-surface-variant); }
.rf-body select {
  border: 0; background: transparent; font-weight: 800; font-size: 15px;
  padding: 2px 0; appearance: none; width: 100%;
}
.swap {
  position: absolute; inset-inline-end: 16px; top: 50%; transform: translateY(-50%);
  z-index: 2; width: 38px; height: 38px; border-radius: 50%;
  display: inline-flex; align-items: center; justify-content: center;
  background: var(--primary); color: var(--bg);
  border: 2px solid var(--surface-lowest); box-shadow: var(--shadow-card);
}
[data-theme='dark'] .swap { color: #003061; }
.date-row { display: grid; grid-template-columns: 1fr 1fr; gap: 10px; margin-top: 10px; }
.date-row.two { grid-template-columns: 1fr 1fr; }
.date-field {
  display: flex; align-items: center; gap: 8px;
  background: var(--surface-low); border: 1px solid var(--outline-variant);
  border-radius: var(--radius-lg); padding: 8px 12px; color: var(--primary);
}
.date-field span { flex: 1; min-width: 0; display: grid; }
.date-field small { font-size: 11px; font-weight: 700; color: var(--on-surface-variant); }
.date-field input, .date-field select {
  border: 0; background: transparent; font-weight: 700; font-size: 13px; padding: 1px 0; width: 100%;
  color: var(--on-surface); appearance: none;
}
.count-row { display: flex; align-items: center; justify-content: space-between; margin-bottom: 14px; font-weight: 800; }
.stepper-ctl { display: inline-flex; align-items: center; gap: 14px; }
.stepper-ctl button {
  width: 36px; height: 36px; border-radius: 50%; font-size: 18px; font-weight: 800;
  border: 1px solid var(--outline-variant); background: var(--surface-lowest); color: var(--primary);
}
.stepper-ctl button:disabled { opacity: .4; }
.search-btn { margin-top: 14px; }

.parcel-banner {
  width: 100%; margin-top: 14px; text-align: start;
  display: flex; align-items: center; gap: 12px;
  background: var(--surface-beige); color: var(--on-surface);
  border: 1px solid color-mix(in srgb, var(--secondary-container) 55%, var(--outline-variant));
  border-radius: var(--radius-xl); padding: 14px 16px; font-family: inherit;
}
.pb-ic {
  width: 48px; height: 48px; border-radius: 16px; flex: none;
  display: inline-flex; align-items: center; justify-content: center;
  background: var(--secondary-container); color: var(--on-secondary-container);
}
.pb-text { flex: 1; display: grid; }
.pb-text strong { font-size: 15px; }
.pb-text small { font-size: 12px; color: var(--on-surface-variant); margin-top: 2px; }
.head-row { margin-top: 26px; }
.small { padding: 6px 8px; font-size: 13px; }

.dest-row { display: flex; gap: 12px; overflow-x: auto; padding-bottom: 4px; }
.dest-card {
  flex: 0 0 150px; height: 210px; text-align: start; font-family: inherit;
  border: 0; border-radius: 24px; padding: 0; box-shadow: var(--shadow-card);
  position: relative; overflow: hidden; color: #fff; background: var(--surface-container);
}
.dest-photo {
  position: absolute; inset: 0; width: 100%; height: 100%;
  object-fit: cover; transition: transform 220ms cubic-bezier(0.2, 0, 0, 1);
}
.dest-card:active .dest-photo { transform: scale(1.05); }
.dest-price {
  position: absolute; top: 10px; inset-inline-start: 10px; z-index: 2;
  background: #fff; color: var(--primary);
  border-radius: 999px; padding: 4px 10px; font-size: 11px; font-weight: 800;
}
.dest-gradient {
  position: absolute; inset-inline: 0; bottom: 0; z-index: 1;
  padding: 36px 14px 13px;
  background: linear-gradient(to top, rgba(0, 34, 66, 0.88), rgba(0, 34, 66, 0.25) 55%, transparent);
  display: grid; gap: 2px;
}
.dest-card strong { font-size: 17px; font-weight: 800; color: #fff; }
.dest-card small { font-size: 11px; color: #bfdbfe; }
.price { color: var(--primary); font-weight: 800; }

.dep-list { list-style: none; margin: 12px 0 0; padding: 0; display: grid; gap: 10px; }
.dep-card { display: flex; align-items: center; gap: 12px; padding: 13px 14px; }
.dep-ic {
  width: 44px; height: 44px; border-radius: 14px; flex: none;
  display: inline-flex; align-items: center; justify-content: center;
  background: var(--primary-container); color: #fff; border-radius: 50%;
}
.dep-body { flex: 1; min-width: 0; display: grid; gap: 2px; }
.dep-body strong { font-size: 14px; }
.dep-body small { font-size: 12px; }
.dep-end { display: grid; justify-items: end; gap: 6px; flex: none; }
.btn.mini { padding: 7px 14px; font-size: 12px; }

.live-card { border-inline-start: 4px solid var(--secondary-container); }
.rating { display: inline-flex; align-items: center; gap: 3px; font-weight: 800; color: var(--secondary); }
[data-theme='dark'] .rating { color: var(--secondary-container); }
.live-route { font-weight: 800; margin: 8px 0 2px; font-size: 15px; }
.live-meta { margin: 0; font-size: 13px; }
.live-actions { display: flex; gap: 10px; margin-top: 12px; }
.grow { flex: 1; }

.up-card { cursor: pointer; }
.up-meta { margin: 6px 0 10px; font-size: 13px; }
.up-foot { font-size: 13px; font-weight: 700; }

.rating-card { margin-top: 26px; }
.rating-card h3 { display: flex; align-items: center; gap: 8px; font-size: 16px; font-weight: 800; color: var(--primary); }
.stars { display: flex; gap: 4px; margin: 8px 0 12px; }
.star-btn { background: none; border: 0; color: var(--outline-variant); padding: 2px; transition: transform 100ms ease-out; }
.star-btn:active { transform: scale(1.25); }
.star-btn .ms-filled { color: #d97706; }
[data-theme='dark'] .star-btn .ms-filled { color: var(--secondary-container); }
.thanks { display: flex; align-items: center; gap: 8px; font-weight: 800; color: var(--success); margin: 12px 0 0; }

/* _16 search card */
.gold-dot { width: 7px; height: 7px; border-radius: 50%; background: var(--secondary-container); display: inline-block; }
.type-row { display: flex; align-items: center; gap: 8px; margin-bottom: 12px; }
.type-pill {
  border: 0; border-radius: 999px; padding: 8px 16px;
  background: var(--surface-container); color: var(--on-surface-variant);
  font-weight: 800; font-size: 13px; transition: all 100ms ease-out;
}
.type-pill.active { background: var(--primary-container); color: #fff; }
[data-theme='dark'] .type-pill.active { color: var(--on-primary-container); }
.pax-wrap {
  margin-inline-start: auto; position: relative;
  display: inline-flex; align-items: center; gap: 4px;
  color: var(--on-surface-variant); font-size: 13px; font-weight: 700; padding: 6px 2px;
}
.overlay-select {
  position: absolute !important; inset: 0; width: 100%; height: 100%;
  opacity: 0; cursor: pointer; appearance: none; border: 0; padding: 0;
}
.route-box {
  background: var(--surface-low); border-radius: 20px;
  padding: 4px 0; position: relative;
}
.route-block {
  display: flex; align-items: center; gap: 10px;
  padding: 11px 16px; position: relative;
}
.rb-body { flex: 1; min-width: 0; display: grid; gap: 1px; }
.rb-body small { font-size: 11px; font-weight: 700; color: var(--on-surface-variant); }
.rb-body b { font-size: 15px; font-weight: 800; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.route-divider { height: 1px; background: var(--outline-variant); opacity: 0.55; margin-inline: 16px; }
.route-box .swap {
  position: absolute; inset-inline-end: 14px; top: 50%; transform: translateY(-50%);
  z-index: 3; width: 36px; height: 36px; border-radius: 50%;
  display: inline-flex; align-items: center; justify-content: center;
  background: var(--surface-lowest); color: var(--primary);
  border: 1px solid var(--outline-variant); box-shadow: var(--shadow-card);
}
.date-box {
  margin-top: 10px; background: var(--surface-low); border-radius: 20px;
  padding: 12px 16px; display: flex; align-items: center; gap: 10px; position: relative;
}
.date-ic { color: var(--primary); flex: none; }
.change-txt { color: var(--primary); font-size: 13px; font-weight: 800; flex: none; }

/* _16 upcoming ticket */
.up-card { cursor: pointer; margin-top: 12px; }
.up-top { margin-bottom: 12px; }
.up-pills { display: inline-flex; align-items: center; gap: 8px; }
.up-date { font-size: 12px; font-weight: 700; }
.route-line-up { display: flex; align-items: flex-start; gap: 10px; }
.route-line-up .endpoint { display: grid; gap: 2px; min-width: 0; }
.route-line-up .endpoint.end { margin-inline-start: auto; text-align: end; }
.route-line-up .endpoint b { font-size: 16px; }
.route-line-up .endpoint small { font-size: 11px; font-weight: 600; }
.dash-line {
  flex: 1; display: flex; align-items: center; gap: 5px;
  color: var(--primary); margin-top: 12px;
}
.dash-line::before, .dash-line::after {
  content: ''; flex: 1; border-top: 2px dashed var(--outline-variant);
}
.dash-line .dot { width: 8px; height: 8px; border-radius: 50%; flex: none; }
.dash-line .dot.start { background: var(--primary); }
.dash-line .dot.end { border: 2px solid #b12a2e; background: var(--surface-lowest); }
.up-divider { border-top: 1px dashed var(--outline-variant); margin: 14px -16px 12px; }
.paid-ok { display: inline-flex; align-items: center; gap: 6px; color: var(--success); font-weight: 800; font-size: 14px; }
.board-btn {
  display: inline-flex; align-items: center; gap: 6px;
  background: var(--primary-container); color: #fff;
  border-radius: 999px; padding: 8px 14px; font-size: 13px; font-weight: 800;
}
[data-theme='dark'] .board-btn { color: var(--on-primary-container); }

/* _16 departures in one card */
.today-link { color: var(--primary); font-size: 12px; font-weight: 800; }
.dep-wrap { padding: 10px; margin-top: 12px; display: grid; gap: 8px; }
.dep-row {
  width: 100%; display: flex; align-items: center; gap: 12px;
  background: var(--surface-low); border: 0; border-radius: 16px;
  padding: 12px; text-align: start; font-family: inherit; color: var(--on-surface);
  transition: transform 100ms ease-out;
}
.dep-row:active { transform: scale(0.99); }
.dep-row .price { margin-inline-start: auto; flex: none; }

</style>
