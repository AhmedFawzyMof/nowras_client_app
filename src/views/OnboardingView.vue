<script setup lang="ts">
import { ref } from 'vue'
import { useRouter } from 'vue-router'
import MsIcon from '@/components/MsIcon.vue'
import { useThemeStore } from '@/stores/theme'
import logoUrl from '@/assets/logo.png'
import heroBusUrl from '@/assets/images/hero-bus.jpg'
import destSharmUrl from '@/assets/images/dest-sharm.jpg'
import destHurghadaUrl from '@/assets/images/dest-hurghada.jpg'

const router = useRouter()
const theme = useThemeStore()
const idx = ref(0)

interface Slide {
  kicker: string; title: string; body: string; icon: string;
  cardTitle: string; cardMeta: string; cardIcon: string; cardBadge?: string;
  points: { icon: string; title: string; body: string }[];
}

const slides: Slide[] = [
  {
    kicker: 'حجز التذاكر',
    title: 'اختر رحلتك واحجز تذكرتك بسهولة',
    body: 'اختر رحلتك وموعد السفر، ثم حدد الكرسي المفضل لك على خريطة الحافلة واحجز تذكرتك في ثوانٍ.',
    icon: 'directions_bus',
    cardTitle: 'القاهرة ← الغردقة',
    cardMeta: 'النورس VIP • 09:00 ص',
    cardIcon: 'directions_bus',
    cardBadge: 'كرسي 4A',
    points: [
      { icon: 'route', title: '1. اختر رحلتك', body: '' },
      { icon: 'event_seat', title: '2. اختر الكرسي', body: '' },
      { icon: 'confirmation_number', title: '3. احجز تذكرتك', body: '' },
    ],
  },
  {
    kicker: 'مرونة كاملة',
    title: 'حصلت ظروف؟ غيّر ميعادك بمرونة',
    body: 'من صفحة التذاكر تقدر تعدّل ميعاد وتاريخ رحلتك في أي وقت، أو تلغي وتحوّل المبلغ فوراً لمحفظتك.',
    icon: 'edit_calendar',
    cardTitle: 'تغيير الميعاد والتاريخ',
    cardMeta: 'اختر موعداً جديداً على نفس الخط بسهولة',
    cardIcon: 'event_repeat',
    cardBadge: 'استرداد فوري',
    points: [
      { icon: 'edit_calendar', title: 'تغيير الميعاد والتاريخ', body: 'اختر موعداً جديداً على نفس الخط بسهولة' },
      { icon: 'account_balance_wallet', title: 'استرداد فوري للمحفظة', body: 'رصيدك محفوظ لتستخدمه في أي رحلة أخرى' },
    ],
  },
  {
    kicker: 'العروض',
    title: 'عروض وخصومات حصرية على رحلاتك',
    body: 'استفد من أكواد الخصم المتجددة ووفّر على تذاكرك لجميع محافظات مصر بضغطة واحدة.',
    icon: 'local_offer',
    cardTitle: 'خصم فوري على رحلتك',
    cardMeta: 'خصم 20% عند استخدام الكود',
    cardIcon: 'redeem',
    cardBadge: 'NOURAS20',
    points: [
      { icon: 'local_offer', title: 'خصم فوري على رحلتك', body: 'خصم 20% عند استخدام كود NOURAS20' },
      { icon: 'confirmation_number', title: 'تذاكرك في مكان واحد', body: 'تابع رحلاتك القادمة والسابقة من المحفظة' },
    ],
  },
]

const slideImages = [heroBusUrl, destSharmUrl, destHurghadaUrl]

function finish(): void {
  localStorage.setItem('nowrasbus.onboardingSeen', '1')
  void router.replace('/')
}
function next(): void {
  if (idx.value < slides.length - 1) idx.value++
  else finish()
}
function prev(): void {
  if (idx.value > 0) idx.value--
}
</script>

<template>
  <main class="ob">
    <section class="photo-top">
      <img class="photo" :src="slideImages[idx]" :alt="slides[idx]!.title" />
      <div class="photo-overlay" aria-hidden="true" />
      <header class="photo-head">
        <div class="brand-mini">
          <img :src="logoUrl" alt="" class="brand-bird" />
          <span class="brand-text">
            <strong>النورس باص</strong>
            <small dir="ltr">AL-NOURAS BUS</small>
          </span>
        </div>
        <div class="head-actions">
          <button class="icon-btn glass" type="button" :aria-label="theme.dark ? 'الوضع الفاتح' : 'الوضع الداكن'" @click="theme.toggle()">
            <MsIcon :name="theme.dark ? 'light_mode' : 'dark_mode'" :size="20" />
          </button>
          <button class="skip-pill" type="button" @click="finish">تخطي</button>
        </div>
      </header>
      <div class="photo-bottom">
        <span class="counter-pill">
          <bdi dir="ltr" class="tnum">{{ String(idx + 1).padStart(2, '0') }} / 03</bdi> • {{ slides[idx]!.kicker }}
        </span>
        <span class="dots" aria-hidden="true">
          <i v-for="i in slides.length" :key="i" class="dot" :class="{ on: idx === i - 1 }" />
        </span>
      </div>
    </section>

    <section class="sheet">
      <Transition name="slide" mode="out-in">
        <div :key="idx" class="slide-body">
          <h1>{{ slides[idx]!.title }}</h1>
          <p class="muted body">{{ slides[idx]!.body }}</p>

          <div class="card demo-card">
            <div class="demo-top">
              <span class="demo-ic"><MsIcon :name="slides[idx]!.cardIcon" :size="22" filled /></span>
              <span class="demo-text">
                <strong>{{ slides[idx]!.cardTitle }}</strong>
                <small class="muted">{{ slides[idx]!.cardMeta }}</small>
              </span>
              <span v-if="slides[idx]!.cardBadge" class="badge badge-success" :dir="slides[idx]!.cardBadge === 'NOURAS20' ? 'ltr' : undefined">
                {{ slides[idx]!.cardBadge }}
              </span>
            </div>
            <div class="demo-divider" />
            <div v-if="idx === 0" class="steps-row">
              <span v-for="p in slides[idx]!.points" :key="p.title" class="step-mini">
                <MsIcon :name="p.icon" :size="22" />
                <small>{{ p.title }}</small>
              </span>
            </div>
            <ul v-else class="points">
              <li v-for="p in slides[idx]!.points" :key="p.title">
                <span class="point-ic"><MsIcon :name="p.icon" :size="20" /></span>
                <span><strong>{{ p.title }}</strong><small v-if="p.body" class="muted">{{ p.body }}</small></span>
              </li>
            </ul>
          </div>
        </div>
      </Transition>

      <footer class="ob-foot">
        <button v-if="idx > 0" class="btn btn-ghost" type="button" @click="prev">
          <MsIcon name="arrow_forward" flip :size="20" /> السابق
        </button>
        <button class="btn next-btn" type="button" @click="next">
          <template v-if="idx < slides.length - 1">
            التالي <MsIcon name="arrow_back" flip :size="20" />
          </template>
          <template v-else>
            ابدأ رحلتك الآن <MsIcon name="rocket_launch" :size="20" />
          </template>
        </button>
      </footer>
    </section>
  </main>
</template>

<style scoped>
.ob { display: flex; flex-direction: column; min-height: 100dvh; background: var(--bg); }
.photo-top {
  position: relative; height: 44dvh; min-height: 300px; flex: none; overflow: hidden;
  background: var(--hero-grad);
}
.photo { position: absolute; inset: 0; width: 100%; height: 100%; object-fit: cover; object-position: center 42%; }
.photo-overlay {
  position: absolute; inset: 0;
  background: linear-gradient(180deg, rgba(0, 34, 66, 0.45) 0%, rgba(0, 34, 66, 0.12) 40%, rgba(0, 34, 66, 0.5) 100%);
}
.photo-head {
  position: relative; z-index: 2;
  display: flex; align-items: center; justify-content: space-between;
  padding: calc(14px + env(safe-area-inset-top)) 16px 0;
}
.brand-mini { display: flex; align-items: center; gap: 9px; color: #fff; }
.brand-bird {
  width: 44px; height: 36px; object-fit: cover; object-position: top center;
  border-radius: 10px; background: #fff; padding: 2px;
}
.brand-text { display: grid; line-height: 1.2; }
.brand-text strong { font-size: 16px; font-weight: 800; color: #fff; }
.brand-text small { font-size: 8px; font-weight: 700; letter-spacing: 1.6px; color: #b9d2f0; }
.head-actions { display: flex; align-items: center; gap: 8px; }
.icon-btn.glass {
  width: 38px; height: 38px;
  background: rgba(255, 255, 255, 0.14); border: 1px solid rgba(255, 255, 255, 0.22);
  color: #fff; box-shadow: none;
}
.skip-pill {
  border: 1px solid rgba(255, 255, 255, 0.35); background: rgba(255, 255, 255, 0.12);
  color: #fff; border-radius: 999px; padding: 8px 16px; font-weight: 800; font-size: 13px;
}
.photo-bottom {
  position: absolute; inset-inline: 16px; bottom: 38px; z-index: 2;
  display: flex; align-items: center; justify-content: space-between;
}
.counter-pill {
  border: 1px solid rgba(255, 255, 255, 0.4); background: rgba(0, 34, 66, 0.35);
  color: #fff; border-radius: 999px; padding: 6px 14px;
  font-size: 12px; font-weight: 800;
}
.dots { display: flex; gap: 6px; }
.dot { width: 8px; height: 8px; border-radius: 99px; background: rgba(255, 255, 255, 0.45); transition: all 200ms ease-out; }
.dot.on { width: 26px; background: var(--secondary-container); }

.sheet {
  flex: 1; margin-top: -24px; position: relative; z-index: 3;
  background: var(--surface-lowest);
  border-radius: 28px 28px 0 0;
  padding: 24px 20px calc(20px + env(safe-area-inset-bottom));
  display: flex; flex-direction: column;
}
.slide-body { flex: 1; }
h1 { font-size: 23px; font-weight: 800; line-height: 1.5; }
.body { font-size: 14px; line-height: 1.85; margin: 8px 0 18px; }
.demo-card { padding: 16px; }
.demo-top { display: flex; align-items: center; gap: 12px; }
.demo-text { flex: 1; min-width: 0; display: grid; }
.demo-text strong { font-size: 15px; }
.demo-text small { font-size: 12px; margin-top: 2px; }
.demo-ic {
  width: 46px; height: 46px; border-radius: 50%; flex: none;
  display: inline-flex; align-items: center; justify-content: center;
  background: var(--primary-container); color: #fff;
}
.demo-divider { border-top: 1px dashed var(--outline-variant); margin: 14px 0; }
.steps-row { display: grid; grid-template-columns: repeat(3, 1fr); text-align: center; }
.step-mini { display: grid; justify-items: center; gap: 5px; color: var(--primary); }
.step-mini small { font-size: 12px; font-weight: 700; color: var(--on-surface-variant); }
.points { list-style: none; margin: 0; padding: 0; display: grid; gap: 12px; }
.points li { display: flex; align-items: center; gap: 12px; }
.point-ic {
  width: 40px; height: 40px; border-radius: 13px; flex: none;
  display: inline-flex; align-items: center; justify-content: center;
  background: var(--surface-container); color: var(--primary);
}
.points strong { display: block; font-size: 14px; }
.points small { display: block; font-size: 12px; margin-top: 1px; line-height: 1.6; }
.ob-foot { display: flex; align-items: center; gap: 10px; margin-top: 20px; }
.next-btn { flex: 1; margin-inline: 6px; }
.slide-enter-active, .slide-leave-active { transition: all 220ms cubic-bezier(0.2,0,0,1); }
.slide-enter-from { opacity: 0; transform: translateY(14px); }
.slide-leave-to { opacity: 0; transform: translateY(-10px); }
</style>
