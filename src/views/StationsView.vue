<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { useRouter } from 'vue-router'
import { USE_MOCK_FALLBACK, fetchStations } from '@/services/api'
import { mockStations, type UiStation } from '@/services/mock'
import { useAppStore } from '@/stores/app'
import { useToastStore } from '@/stores/toast'
import AppHeader from '@/components/AppHeader.vue'
import MsIcon from '@/components/MsIcon.vue'

const router = useRouter()
const appStore = useAppStore()
const toast = useToastStore()

const stations = ref<UiStation[]>(USE_MOCK_FALLBACK ? [...mockStations] : [])
const city = ref('الكل')

const cities = computed(() => ['الكل', ...new Set(stations.value.map((s) => s.city))])
const visible = computed(() =>
  city.value === 'الكل' ? stations.value : stations.value.filter((s) => s.city === city.value),
)

onMounted(async () => {
  try {
    const rows = await fetchStations()
    if (rows.length) {
      stations.value = rows.map((s) => ({
        id: s.id,
        name: s.name,
        city: s.city || s.nameEn || s.name,
        address: s.address ?? '',
        phone: s.phone ?? '',
        tripsPerDay: 3,
      }))
    }
  } catch {
    /* no live data: mock only in dev-fallback mode, empty state otherwise */
  }
})

function departuresFrom(s: UiStation): void {
  appStore.setRoute(s.city, '')
  toast.show(`ابحث عن وجهتك من ${s.name}`, 'directions_bus')
  void router.push('/')
}

function openMap(s: UiStation): void {
  const q = encodeURIComponent(`${s.name} ${s.address}`)
  window.open(`https://www.google.com/maps/search/?api=1&query=${q}`, '_blank', 'noopener')
}
</script>

<template>
  <main class="page">
    <AppHeader />
    <div class="head">
      <h1>محطات النورس باص</h1>
      <p class="muted sub"><span class="tnum">{{ stations.length }}</span> محطات رئيسية — اضغط على أي محطة لعرض جميع الرحلات المغادرة منها إلى المحافظات الأخرى</p>
    </div>

    <div class="chip-row no-scrollbar" role="tablist" aria-label="مدن المحطات">
      <button
        v-for="c in cities" :key="c" type="button" class="chip" role="tab"
        :aria-selected="city === c" :class="{ active: city === c }" @click="city = c"
      >{{ c }}<span v-if="c !== 'الكل'" class="tnum">({{ stations.filter((s) => s.city === c).length }})</span></button>
    </div>

    <article v-for="s in visible" :key="s.id" class="card station-card">
      <div class="row-between">
        <strong class="st-name"><MsIcon name="directions_bus" :size="22" /> {{ s.name }}</strong>
        <span class="badge badge-primary">{{ s.city }}</span>
      </div>
      <p class="muted trips-line"><span class="tnum">{{ s.tripsPerDay }}</span> رحلات يومياً</p>
      <p class="addr"><MsIcon name="location_on" :size="18" /> {{ s.address }}</p>
      <p v-if="s.phone" class="phone-row">
        <a :href="`tel:${s.phone}`" class="phone-link tnum" dir="ltr"><MsIcon name="call" :size="18" /> {{ s.phone }}</a>
      </p>
      <div class="station-actions">
        <button class="btn btn-outline grow" type="button" @click="departuresFrom(s)">
          <MsIcon name="directions_bus" :size="18" /> عرض الرحلات المغادرة <MsIcon name="arrow_back" flip :size="16" />
        </button>
        <button class="btn btn-gold mini-gold" type="button" @click="openMap(s)">
          <MsIcon name="map" :size="18" /> اللوكيشن
        </button>
      </div>
    </article>

    <div v-if="!visible.length" class="card empty-box" style="margin-top: 14px">
      <MsIcon name="location_on" :size="36" class="muted" />
      <p class="muted" style="margin: 0">لا توجد محطات في هذه المدينة حالياً</p>
    </div>
  </main>
</template>

<style scoped>
.head h1 { font-size: 26px; font-weight: 800; margin-top: 6px; }
.sub { font-size: 13px; margin: 6px 0 16px; line-height: 1.7; }
.station-card { margin-top: 12px; }
.st-name { display: inline-flex; align-items: center; gap: 8px; font-size: 16px; color: var(--primary); }
.trips-line { font-size: 12px; margin: 6px 0 0; }
.addr { display: flex; align-items: flex-start; gap: 6px; font-size: 13px; margin: 10px 0 0; color: var(--on-surface-variant); }
.addr .ms { flex: none; margin-top: 1px; }
.phone-row { margin: 8px 0 0; }
.phone-link {
  display: inline-flex; align-items: center; gap: 6px; text-decoration: none;
  font-weight: 800; font-size: 14px; color: var(--primary);
}
.station-actions { display: flex; gap: 10px; margin-top: 14px; }
.grow { flex: 1; }
.mini-gold { padding-inline: 16px; }
</style>
