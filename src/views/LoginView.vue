<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useAuthStore } from '@/stores/auth'
import { useToastStore } from '@/stores/toast'
import { useThemeStore } from '@/stores/theme'
import MsIcon from '@/components/MsIcon.vue'
import logoUrl from '@/assets/logo.png'
import heroBusUrl from '@/assets/images/hero-bus.jpg'

const router = useRouter()
const route = useRoute()
const auth = useAuthStore()
const toast = useToastStore()
const theme = useThemeStore()

const step = ref<1 | 2 | 3>(1)
const phone = ref('')
const otp = ref<string[]>(['', '', '', ''])
const otpRefs = ref<HTMLInputElement[]>([])
const profile = ref({ name: '', email: '', gender: 'ذكر' })
const error = ref('')
const resendIn = ref(0)
let timer: ReturnType<typeof setInterval> | undefined

const fullPhoneE164 = computed(() => `+20 ${phone.value}`)

function startResendTimer(): void {
  resendIn.value = 30
  clearInterval(timer)
  timer = setInterval(() => {
    resendIn.value--
    if (resendIn.value <= 0) clearInterval(timer)
  }, 1000)
}
onBeforeUnmount(() => clearInterval(timer))

function sendOtp(): void {
  error.value = ''
  const digits = phone.value.replace(/\D/g, '')
  if (!/^01\d{9}$/.test(digits)) {
    error.value = 'يرجى إدخال رقم موبايل صحيح مكون من 11 رقم'
    return
  }
  phone.value = digits
  step.value = 2
  startResendTimer()
  toast.show('تم إرسال رمز التحقق بنجاح')
  void nextTick(() => otpRefs.value[0]?.focus())
}

function onOtpInput(i: number, e: Event): void {
  const v = (e.target as HTMLInputElement).value.replace(/\D/g, '').slice(-1)
  otp.value[i] = v
  if (v && i < 3) otpRefs.value[i + 1]?.focus()
}
function onOtpKey(i: number, e: KeyboardEvent): void {
  if (e.key === 'Backspace' && !otp.value[i] && i > 0) otpRefs.value[i - 1]?.focus()
}

function confirmOtp(): void {
  error.value = ''
  if (otp.value.some((d) => !d)) {
    error.value = 'يرجى إدخال الرمز المكون من 4 أرقام'
    return
  }
  step.value = 3
}

function finish(): void {
  error.value = ''
  if (!profile.value.name.trim() || !profile.value.email.trim()) {
    error.value = 'يرجى إدخال الاسم والبريد الإلكتروني للمتابعة'
    return
  }
  auth.mockOtpLogin(fullPhoneE164.value.replace(' ', ''), {
    name: profile.value.name,
    email: profile.value.email,
    gender: profile.value.gender,
  })
  toast.show('تم إنشاء الحساب والدخول بنجاح')
  const next = typeof route.query.next === 'string' ? route.query.next : '/'
  void router.replace(next === '/login' ? '/' : next)
}

function biometric(): void {
  toast.show('البصمة غير مفعّلة على هذا الجهاز بعد', 'face')
}
</script>

<template>
  <main class="page page-flush login">
    <section class="hero">
      <img class="hero-bg" :src="heroBusUrl" alt="" />
      <div class="hero-head">
        <span class="brand-mini">
          <img :src="logoUrl" alt="النورس باص" class="logo-sm" />
          <span class="brand-text"><strong>النورس باص</strong><small dir="ltr">AL-NOURAS BUS</small></span>
        </span>
        <button class="icon-btn glass-btn" type="button" :aria-label="theme.dark ? 'الوضع الفاتح' : 'الوضع الداكن'" @click="theme.toggle()">
          <MsIcon :name="theme.dark ? 'light_mode' : 'dark_mode'" :size="20" />
        </button>
      </div>
      <h1>سافر براحة وأمان مع النورس باص</h1>
      <p>احجز مقعدك في ثوانٍ وتابع تذاكرك من مكان واحد</p>
    </section>

    <div class="progress-block">
      <div class="progress-row">
        <small>الخطوة {{ step }} من 3 • {{ ['رقم الموبايل', 'رمز التحقق', 'البيانات الشخصية'][step - 1] }}</small>
        <small class="tnum">{{ step * 33 + (step === 3 ? 1 : 0) }}%</small>
      </div>
      <div class="segs" aria-hidden="true">
        <span v-for="i in 3" :key="i" :class="{ on: i <= step }" />
      </div>
    </div>

    <!-- Step 1: phone -->
    <form v-if="step === 1" class="card form-card" @submit.prevent="sendOtp">
      <h2>تسجيل الدخول برقم الموبايل</h2>
      <p class="muted sub">أدخل رقمك لإرسال رمز التحقق الفوري</p>
      <p v-if="error" class="error-box">{{ error }}</p>
      <label class="field">
        <span>رقم التليفون</span>
        <span class="phone-wrap">
          <span class="prefix" dir="ltr">EG +20</span>
          <input
            v-model="phone"
            type="tel"
            inputmode="numeric"
            dir="ltr"
            placeholder="01xxxxxxxxx"
            autocomplete="tel"
          />
        </span>
      </label>
      <button class="btn btn-block" type="submit">
        إرسال رمز التحقق (OTP) <MsIcon name="arrow_back" flip :size="20" />
      </button>
      <div class="divider"><span>أو الدخول السريع</span></div>
      <button class="btn btn-outline btn-block" type="button" @click="biometric">
        <MsIcon name="face" /> الدخول ببصمة الوجه
      </button>
    </form>

    <!-- Step 2: OTP -->
    <form v-else-if="step === 2" class="card form-card" @submit.prevent="confirmOtp">
      <h2>تأكيد رمز التحقق</h2>
      <p class="muted sub">
        أرسلنا الرمز إلى <bdi class="tnum" dir="ltr">{{ fullPhoneE164 }}</bdi>
        <button class="linklike" type="button" @click="step = 1">تعديل</button>
      </p>
      <p v-if="error" class="error-box">{{ error }}</p>
      <div class="otp-row" dir="ltr">
        <input
          v-for="(_, i) in 4"
          :key="i"
          :ref="(el) => { otpRefs[i] = el as HTMLInputElement }"
          :value="otp[i]"
          class="otp-box tnum"
          inputmode="numeric"
          maxlength="1"
          autocomplete="one-time-code"
          @input="onOtpInput(i, $event)"
          @keydown="onOtpKey(i, $event)"
        />
      </div>
      <p class="muted resend">
        لم يصلك الرمز؟
        <button class="linklike" type="button" :disabled="resendIn > 0" @click="startResendTimer">
          إعادة إرسال الرمز{{ resendIn > 0 ? ` (${resendIn})` : '' }}
        </button>
      </p>
      <button class="btn btn-block" type="submit">
        تأكيد الرمز والمتابعة <MsIcon name="arrow_back" flip :size="20" />
      </button>
    </form>

    <!-- Step 3: profile -->
    <form v-else class="card form-card" @submit.prevent="finish">
      <h2>استكمال بيانات الحساب</h2>
      <p class="muted sub">خطوة أخيرة لتخصيص رحلاتك وتذاكرك</p>
      <p v-if="error" class="error-box">{{ error }}</p>
      <label class="field">
        <span>الاسم بالكامل</span>
        <span class="input-wrap">
          <input v-model="profile.name" type="text" placeholder="مثال: أحمد محمود" autocomplete="name" />
          <MsIcon name="person" :size="20" class="input-ic" />
        </span>
      </label>
      <label class="field">
        <span>البريد الإلكتروني</span>
        <span class="input-wrap">
          <input v-model="profile.email" type="email" dir="ltr" placeholder="ahmed@example.com" autocomplete="email" />
          <MsIcon name="mail" :size="20" class="input-ic" />
        </span>
      </label>
      <div class="field">
        <span>النوع</span>
        <div class="gender-row" role="radiogroup" aria-label="النوع">
          <button
            v-for="g in ['ذكر', 'أنثى']"
            :key="g"
            type="button"
            class="chip grow-chip"
            :class="{ active: profile.gender === g }"
            role="radio"
            :aria-checked="profile.gender === g"
            @click="profile.gender = g"
          >
            <MsIcon :name="g === 'ذكر' ? 'male' : 'female'" :size="18" /> {{ g }}
          </button>
        </div>
      </div>
      <button class="btn btn-block" type="submit">
        <MsIcon name="check_circle" :size="20" /> إنشاء الحساب والدخول
      </button>
    </form>

    <footer class="trust">
      <span class="trust-card"><MsIcon name="airline_seat_recline_extra" :size="22" /> حافلات VIP</span>
      <span class="trust-card"><MsIcon name="verified_user" :size="22" /> دفع آمن</span>
      <span class="trust-card"><MsIcon name="support_agent" :size="22" /> دعم 19404</span>
    </footer>
  </main>
</template>

<style scoped>
.hero {
  background: var(--hero-grad); color: #fff;
  margin: -16px -16px 0; padding: 28px 20px 22px;
  border-radius: 0 0 28px 28px; text-align: start;
  position: relative; overflow: hidden;
}
.hero-head { display: flex; align-items: center; justify-content: space-between; position: relative; z-index: 1; }
.brand-mini { display: flex; align-items: center; gap: 9px; }
.logo-sm { width: 42px; height: 34px; object-fit: cover; object-position: top center; border-radius: 10px; background: #fff; padding: 2px; }
.brand-text { display: grid; line-height: 1.2; }
.brand-text strong { color: #fff; font-size: 15px; font-weight: 800; }
.brand-text small { color: #b9d2f0; font-size: 8px; font-weight: 700; letter-spacing: 1.6px; }
.glass-btn {
  width: 38px; height: 38px; box-shadow: none;
  background: rgba(255, 255, 255, 0.14); border: 1px solid rgba(255, 255, 255, 0.22); color: #fff;
}
.progress-block { padding: 16px 4px 0; }
.progress-row { display: flex; justify-content: space-between; font-size: 12px; font-weight: 800; color: var(--primary); }
.segs { display: flex; gap: 6px; margin-top: 8px; }
.segs span { flex: 1; height: 5px; border-radius: 99px; background: var(--surface-container); transition: background 200ms ease-out; }
.segs span.on { background: var(--primary); }
.hero-bg {
  position: absolute; inset: 0; width: 100%; height: 100%;
  object-fit: cover; object-position: 32% 40%;
}
.hero::after {
  content: ''; position: absolute; inset: 0;
  background: linear-gradient(180deg, rgba(0, 52, 104, 0.62) 0%, rgba(0, 52, 104, 0.86) 100%);
}
.hero > *:not(.hero-bg) { position: relative; z-index: 1; }
.logo { width: 92px; height: 92px; object-fit: contain; background: #fff; border-radius: 24px; padding: 8px; }
.hero h1 { font-size: 23px; font-weight: 800; margin-top: 52px; line-height: 1.5; position: relative; z-index: 1; }
.hero p { margin: 6px 0 0; color: var(--secondary-container); font-size: 14px; font-weight: 700; position: relative; z-index: 1; }
.progress-row { display: flex; justify-content: space-between; margin-top: 18px; font-size: 12px; font-weight: 700; }
.bar { height: 6px; border-radius: 99px; background: rgba(255,255,255,.25); margin-top: 6px; overflow: hidden; }
.bar span { display: block; height: 100%; background: var(--secondary-container); border-radius: 99px; transition: width 220ms ease-out; }
.form-card { margin-top: 14px; }
.form-card h2 { font-size: 18px; font-weight: 800; }
.sub { font-size: 13px; margin: 6px 0 16px; }
.phone-wrap { display: flex; align-items: stretch; border: 1px solid var(--outline-variant); border-radius: var(--radius-md); background: var(--surface-low); overflow: hidden; }
.phone-wrap input { border: 0 !important; border-radius: 0 !important; flex: 1; text-align: left; }
.prefix { display: flex; align-items: center; padding-inline: 12px; font-weight: 800; font-size: 13px; background: var(--surface-container); color: var(--on-surface-variant); }
.divider { display: flex; align-items: center; gap: 12px; margin: 18px 0 12px; color: var(--on-surface-variant); font-size: 12px; font-weight: 700; }
.divider::before, .divider::after { content: ''; flex: 1; height: 1px; background: var(--outline-variant); }
.otp-row { display: flex; gap: 12px; justify-content: center; margin: 8px 0 14px; }
.otp-box {
  width: 58px; height: 64px; text-align: center; font-size: 26px; font-weight: 800;
  border: 1.5px solid var(--outline-variant); border-radius: var(--radius-lg);
  background: var(--surface-lowest); color: var(--on-surface);
}
.resend { text-align: center; font-size: 13px; margin: 0 0 16px; }
.linklike { background: none; border: 0; color: var(--primary); font-weight: 800; padding: 0 2px; }
.linklike:disabled { color: var(--outline); }
.gender-row { display: flex; gap: 10px; }
.grow-chip { flex: 1; justify-content: center; padding: 12px; }
.trust {
  display: flex; justify-content: space-between; gap: 8px;
  margin-top: 20px; padding: 0 4px;
  color: var(--on-surface-variant); font-size: 12px; font-weight: 700;
}
.trust > span:not(.trust-card) { display: inline-flex; align-items: center; gap: 5px; }

.field .input-wrap { position: relative; display: block; }
.field .input-wrap input { background: var(--surface-low); padding-inline-end: 42px; border-color: transparent; }
.input-ic {
  position: absolute; inset-inline-end: 14px; top: 50%; transform: translateY(-50%);
  color: var(--on-surface-variant); pointer-events: none;
}
.gender-row .chip { background: var(--surface-low); border-color: transparent; }
.gender-row .chip.active {
  background: var(--surface-lowest); color: var(--primary);
  border: 1.5px solid var(--primary);
}
.trust { display: grid !important; grid-template-columns: repeat(3, 1fr); gap: 10px; margin-top: 18px; padding: 0 !important; }
.trust-card {
  display: grid; justify-items: center; gap: 7px;
  background: var(--surface-lowest); border: 1px solid var(--outline-variant);
  border-radius: 16px; padding: 13px 6px;
  color: var(--primary); font-size: 12px; font-weight: 800; text-align: center;
  box-shadow: var(--shadow-card);
}

</style>
