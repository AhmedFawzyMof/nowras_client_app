<script setup lang="ts">
import { nextTick, onBeforeUnmount, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useAuthStore, toArabicAuthError } from '@/stores/auth'
import { ApiError } from '@/services/api'
import { useThemeStore } from '@/stores/theme'
import { useToastStore } from '@/stores/toast'
import MsIcon from '@/components/MsIcon.vue'
import logoUrl from '@/assets/logo.png'
import heroBusUrl from '@/assets/images/hero-bus.jpg'

const router = useRouter()
const route = useRoute()
const auth = useAuthStore()
const theme = useThemeStore()
const toast = useToastStore()

type Mode = 'login' | 'register'
const mode = ref<Mode>('login')

const loginForm = ref({ email: '', password: '', remember: true })
const loginErrors = ref({ email: '', password: '', form: '' })
const loggingIn = ref(false)
const showLoginPw = ref(false)

const regForm = ref({ name: '', email: '', phone: '', password: '', gender: 'ذكر' })
const regErrors = ref({ name: '', email: '', phone: '', password: '', form: '' })
const registering = ref(false)
const showRegPw = ref(false)

// Register OTP gate: account is only created after email code verification.
const regView = ref<'form' | 'otp'>('form')
const otpBoxes = ref<string[]>(['', '', '', '', '', ''])
const otpRefs = ref<HTMLInputElement[]>([])
const otpError = ref('')
const verifyingReg = ref(false)
const resendIn = ref(0)
let otpTimer: ReturnType<typeof setInterval> | undefined

function startResendTimer(): void {
  resendIn.value = 30
  clearInterval(otpTimer)
  otpTimer = setInterval(() => {
    resendIn.value--
    if (resendIn.value <= 0) clearInterval(otpTimer)
  }, 1000)
}
onBeforeUnmount(() => clearInterval(otpTimer))

function onOtpInput(i: number, e: Event): void {
  otpError.value = ''
  const v = (e.target as HTMLInputElement).value.replace(/\D/g, '').slice(-1)
  otpBoxes.value[i] = v
  if (v && i < 5) otpRefs.value[i + 1]?.focus()
}
function onOtpKey(i: number, e: KeyboardEvent): void {
  if (e.key === 'Backspace' && !otpBoxes.value[i] && i > 0) otpRefs.value[i - 1]?.focus()
}
function onOtpPaste(e: ClipboardEvent): void {
  const text = (e.clipboardData?.getData('text') ?? '').replace(/\D/g, '').slice(0, 6)
  if (!text) return
  e.preventDefault()
  otpError.value = ''
  otpBoxes.value = text.padEnd(6, otpBoxes.value.join('')).split('').slice(0, 6)
  otpRefs.value[Math.min(text.length, 5)]?.focus()
}

async function resendOtp(): Promise<void> {
  otpError.value = ''
  try {
    await auth.resendOtp(regForm.value.email)
    otpBoxes.value = ['', '', '', '', '', '']
    startResendTimer()
    toast.show('تم إرسال رمز تحقق جديد إلى بريدك الإلكتروني', 'mail')
    void nextTick(() => otpRefs.value[0]?.focus())
  } catch (e) {
    otpError.value = toArabicAuthError(e, 'تعذر إرسال رمز جديد — حاول مرة أخرى')
    if (otpError.value.includes('انتظر')) startResendTimer()
  }
}

function validEmail(v: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v.trim())
}

function goHome(): void {
  const next = typeof route.query.next === 'string' ? route.query.next : '/'
  void router.replace(next === '/login' ? '/' : next)
}

async function submitLogin(): Promise<void> {
  loginErrors.value = { email: '', password: '', form: '' }
  let valid = true
  if (!validEmail(loginForm.value.email)) {
    loginErrors.value.email = 'يرجى إدخال بريد إلكتروني صحيح'
    valid = false
  }
  if (!loginForm.value.password) {
    loginErrors.value.password = 'يرجى إدخال كلمة المرور'
    valid = false
  }
  if (!valid) return
  loggingIn.value = true
  try {
    await auth.signIn(loginForm.value.email, loginForm.value.password)
    toast.show('تم تسجيل الدخول بنجاح')
    goHome()
  } catch (e) {
    if (e instanceof ApiError && e.status === 403) {
      // Registered but email not verified yet → straight to the OTP step.
      regForm.value.email = loginForm.value.email
      mode.value = 'register'
      regView.value = 'otp'
      otpBoxes.value = ['', '', '', '', '', '']
      otpError.value = ''
      startResendTimer()
      toast.show('أدخل رمز التحقق المرسل إلى بريدك لإتمام التسجيل', 'mail')
      void nextTick(() => otpRefs.value[0]?.focus())
      return
    }
    loginErrors.value.form = toArabicAuthError(e, 'تعذر تسجيل الدخول — حاول مرة أخرى')
  } finally {
    loggingIn.value = false
  }
}

async function submitRegister(): Promise<void> {
  regErrors.value = { name: '', email: '', phone: '', password: '', form: '' }
  let valid = true
  if (!regForm.value.name.trim()) {
    regErrors.value.name = 'يرجى إدخال الاسم بالكامل'
    valid = false
  }
  if (!validEmail(regForm.value.email)) {
    regErrors.value.email = 'يرجى إدخال بريد إلكتروني صحيح'
    valid = false
  }
  const digits = regForm.value.phone.replace(/\D/g, '')
  if (!/^01\d{9}$/.test(digits)) {
    regErrors.value.phone = 'يرجى إدخال رقم موبايل صحيح مكوّن من 11 رقم'
    valid = false
  }
  if (regForm.value.password.length < 8) {
    regErrors.value.password = 'كلمة المرور يجب أن تكون 8 أحرف على الأقل'
    valid = false
  }
  if (!valid) return
  registering.value = true
  try {
    const digits = regForm.value.phone.replace(/\D/g, '')
    await auth.register({
      name: regForm.value.name,
      email: regForm.value.email,
      phone: `+20${digits.slice(1)}`,
      gender: regForm.value.gender === 'أنثى' ? 'female' : 'male',
      password: regForm.value.password,
    })
    otpBoxes.value = ['', '', '', '', '', '']
    otpError.value = ''
    regView.value = 'otp'
    startResendTimer()
    toast.show('تم إرسال رمز التحقق إلى بريدك الإلكتروني', 'mail')
    void nextTick(() => otpRefs.value[0]?.focus())
  } catch (e) {
    regErrors.value.form = toArabicAuthError(e, 'تعذر إنشاء الحساب — حاول مرة أخرى')
  } finally {
    registering.value = false
  }
}

async function verifyRegisterOtp(): Promise<void> {
  otpError.value = ''
  if (otpBoxes.value.some((d) => !d)) {
    otpError.value = 'يرجى إدخال الرمز المكوّن من 6 أرقام'
    return
  }
  verifyingReg.value = true
  try {
    await auth.verifyOtp(regForm.value.email, otpBoxes.value.join(''))
    toast.show('تم إنشاء حسابك والدخول بنجاح')
    goHome()
  } catch (e) {
    otpError.value = toArabicAuthError(e, 'تعذر التحقق — حاول مرة أخرى')
    otpBoxes.value = ['', '', '', '', '', '']
    void nextTick(() => otpRefs.value[0]?.focus())
  } finally {
    verifyingReg.value = false
  }
}

function forgotPassword(): void {
  // No mobile password-reset endpoint on the backend yet — don't fake success.
  toast.show('استعادة كلمة المرور غير متاحة حالياً — تواصل مع الدعم 19404', 'mail')
}

function switchMode(m: Mode): void {
  mode.value = m
  if (m === 'login') regView.value = 'form'
  if (m === 'register' && !regForm.value.email && loginForm.value.email) {
    regForm.value.email = loginForm.value.email
  }
  if (m === 'login' && !loginForm.value.email && regForm.value.email) {
    loginForm.value.email = regForm.value.email
  }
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

    <div class="tabs-wrap" role="tablist" aria-label="تسجيل الدخول أو حساب جديد">
      <button
        type="button" class="tab-btn" role="tab"
        :aria-selected="mode === 'login'" :class="{ active: mode === 'login' }"
        @click="switchMode('login')"
      >
        <MsIcon name="login" :size="19" /> تسجيل الدخول
      </button>
      <button
        type="button" class="tab-btn" role="tab"
        :aria-selected="mode === 'register'" :class="{ active: mode === 'register' }"
        @click="switchMode('register')"
      >
        <MsIcon name="person_add" :size="19" /> حساب جديد
      </button>
    </div>

    <!-- Login -->
    <form v-if="mode === 'login'" class="card form-card" novalidate @submit.prevent="submitLogin">
      <h2>مرحباً بعودتك</h2>
      <p class="muted sub">سجّل دخولك ببريدك الإلكتروني وكلمة المرور لمتابعة تذاكرك ومحفظتك</p>

      <p v-if="loginErrors.form" class="form-error" role="alert">
        <MsIcon name="error" :size="18" /> {{ loginErrors.form }}
      </p>

      <label class="field" for="login-email">
        <span>البريد الإلكتروني</span>
        <span class="input-wrap" :class="{ invalid: loginErrors.email }">
          <input
            id="login-email"
            v-model="loginForm.email"
            type="email"
            dir="ltr"
            placeholder="name@example.com"
            autocomplete="email"
            inputmode="email"
            :aria-invalid="Boolean(loginErrors.email)"
            aria-describedby="login-email-err"
            @input="loginErrors.email = ''"
          />
          <MsIcon name="mail" :size="21" class="input-ic" />
        </span>
      </label>
      <p v-if="loginErrors.email" id="login-email-err" class="field-error" role="alert">
        <MsIcon name="error" :size="16" /> {{ loginErrors.email }}
      </p>

      <label class="field" for="login-password">
        <span>كلمة المرور</span>
        <span class="input-wrap" :class="{ invalid: loginErrors.password }">
          <input
            id="login-password"
            v-model="loginForm.password"
            :type="showLoginPw ? 'text' : 'password'"
            dir="ltr"
            placeholder="••••••••"
            autocomplete="current-password"
            :aria-invalid="Boolean(loginErrors.password)"
            aria-describedby="login-pw-err"
            @input="loginErrors.password = ''"
          />
          <button
            class="eye-btn" type="button"
            :aria-label="showLoginPw ? 'إخفاء كلمة المرور' : 'إظهار كلمة المرور'"
            @click="showLoginPw = !showLoginPw"
          >
            <MsIcon :name="showLoginPw ? 'visibility_off' : 'visibility'" :size="21" />
          </button>
        </span>
      </label>
      <p v-if="loginErrors.password" id="login-pw-err" class="field-error" role="alert">
        <MsIcon name="error" :size="16" /> {{ loginErrors.password }}
      </p>

      <div class="row-between form-row">
        <label class="remember">
          <input v-model="loginForm.remember" type="checkbox" />
          <span>تذكرني</span>
        </label>
        <button class="linklike" type="button" @click="forgotPassword">نسيت كلمة المرور؟</button>
      </div>

      <button class="btn btn-block cta" type="submit" :disabled="loggingIn">
        <span v-if="loggingIn" class="spinner" />
        <template v-else>تسجيل الدخول <MsIcon name="arrow_back" flip :size="20" /></template>
        <span v-if="loggingIn">جاري تسجيل الدخول...</span>
      </button>

      <p class="muted switch-mode">
        ليس لديك حساب؟
        <button class="linklike" type="button" @click="switchMode('register')">إنشاء حساب جديد</button>
      </p>
    </form>

    <!-- Register -->
    <form v-else-if="regView === 'form'" class="card form-card" novalidate @submit.prevent="submitRegister">
      <h2>إنشاء حساب جديد</h2>
      <p class="muted sub">أنشئ حسابك في أقل من دقيقة واحجز رحلاتك من مكان واحد</p>

      <p v-if="regErrors.form" class="form-error" role="alert">
        <MsIcon name="error" :size="18" /> {{ regErrors.form }}
      </p>

      <label class="field" for="reg-name">
        <span>الاسم بالكامل</span>
        <span class="input-wrap pad-start" :class="{ invalid: regErrors.name }">
          <input
            id="reg-name"
            v-model="regForm.name"
            type="text"
            placeholder="مثال: أحمد محمود"
            autocomplete="name"
            :aria-invalid="Boolean(regErrors.name)"
            @input="regErrors.name = ''"
          />
          <MsIcon name="person" :size="21" class="input-ic start-ic" />
        </span>
      </label>
      <p v-if="regErrors.name" class="field-error" role="alert"><MsIcon name="error" :size="16" /> {{ regErrors.name }}</p>

      <label class="field" for="reg-email">
        <span>البريد الإلكتروني</span>
        <span class="input-wrap" :class="{ invalid: regErrors.email }">
          <input
            id="reg-email"
            v-model="regForm.email"
            type="email"
            dir="ltr"
            placeholder="name@example.com"
            autocomplete="email"
            inputmode="email"
            :aria-invalid="Boolean(regErrors.email)"
            @input="regErrors.email = ''"
          />
          <MsIcon name="mail" :size="21" class="input-ic" />
        </span>
      </label>
      <p v-if="regErrors.email" class="field-error" role="alert"><MsIcon name="error" :size="16" /> {{ regErrors.email }}</p>

      <label class="field" for="reg-phone">
        <span>رقم الموبايل</span>
        <span class="phone-wrap" :class="{ invalid: regErrors.phone }">
          <span class="prefix" dir="ltr">EG +20</span>
          <input
            id="reg-phone"
            v-model="regForm.phone"
            type="tel"
            dir="ltr"
            inputmode="numeric"
            placeholder="01xxxxxxxxx"
            autocomplete="tel"
            :aria-invalid="Boolean(regErrors.phone)"
            @input="regErrors.phone = ''"
          />
        </span>
      </label>
      <p v-if="regErrors.phone" class="field-error" role="alert"><MsIcon name="error" :size="16" /> {{ regErrors.phone }}</p>

      <label class="field" for="reg-password">
        <span>كلمة المرور</span>
        <span class="input-wrap" :class="{ invalid: regErrors.password }">
          <input
            id="reg-password"
            v-model="regForm.password"
            :type="showRegPw ? 'text' : 'password'"
            dir="ltr"
            placeholder="8 أحرف على الأقل"
            autocomplete="new-password"
            :aria-invalid="Boolean(regErrors.password)"
            @input="regErrors.password = ''"
          />
          <button
            class="eye-btn" type="button"
            :aria-label="showRegPw ? 'إخفاء كلمة المرور' : 'إظهار كلمة المرور'"
            @click="showRegPw = !showRegPw"
          >
            <MsIcon :name="showRegPw ? 'visibility_off' : 'visibility'" :size="21" />
          </button>
        </span>
      </label>
      <p v-if="regErrors.password" class="field-error" role="alert"><MsIcon name="error" :size="16" /> {{ regErrors.password }}</p>

      <div class="field gender-field">
        <span>النوع</span>
        <div class="gender-row" role="radiogroup" aria-label="النوع">
          <button
            v-for="g in ['ذكر', 'أنثى']"
            :key="g"
            type="button"
            class="gender-btn"
            :class="{ active: regForm.gender === g }"
            role="radio"
            :aria-checked="regForm.gender === g"
            @click="regForm.gender = g"
          >
            <MsIcon :name="g === 'ذكر' ? 'male' : 'female'" :size="20" /> {{ g }}
          </button>
        </div>
      </div>

      <button class="btn btn-block cta" type="submit" :disabled="registering">
        <span v-if="registering" class="spinner" />
        <template v-else>إرسال رمز التحقق <MsIcon name="arrow_back" flip :size="20" /></template>
        <span v-if="registering">جاري الإرسال...</span>
      </button>
      <p class="muted register-note">سنرسل رمز تحقق إلى بريدك الإلكتروني قبل إتمام إنشاء الحساب</p>

      <p class="muted switch-mode">
        لديك حساب بالفعل؟
        <button class="linklike" type="button" @click="switchMode('login')">تسجيل الدخول</button>
      </p>
    </form>

    <!-- Register OTP verification -->
    <form v-else class="card form-card" novalidate @submit.prevent="verifyRegisterOtp">
      <h2>تأكيد البريد الإلكتروني</h2>
      <p class="muted sub">
        أرسلنا رمز التحقق إلى <bdi class="email-echo" dir="ltr">{{ regForm.email.trim() }}</bdi>
        <button class="linklike" type="button" @click="regView = 'form'">تعديل</button>
      </p>
      <div class="otp-row" dir="ltr" @paste="onOtpPaste">
        <input
          v-for="(_, i) in 6"
          :key="i"
          :ref="(el) => { otpRefs[i] = el as HTMLInputElement }"
          :value="otpBoxes[i]"
          class="otp-box tnum"
          :class="{ invalid: otpError }"
          type="text"
          inputmode="numeric"
          maxlength="1"
          autocomplete="one-time-code"
          aria-label="خانة رمز التحقق"
          @input="onOtpInput(i, $event)"
          @keydown="onOtpKey(i, $event)"
        />
      </div>
      <p v-if="otpError" class="field-error center" role="alert">
        <MsIcon name="error" :size="16" /> {{ otpError }}
      </p>
      <p class="muted resend">
        لم يصلك الرمز؟
        <button class="linklike" type="button" :disabled="resendIn > 0" @click="resendOtp">
          إعادة إرسال الرمز{{ resendIn > 0 ? ` (${resendIn})` : '' }}
        </button>
      </p>
      <button class="btn btn-block cta" type="submit" :disabled="verifyingReg">
        <span v-if="verifyingReg" class="spinner" />
        <template v-else><MsIcon name="check_circle" :size="20" /> تأكيد وإنشاء الحساب</template>
        <span v-if="verifyingReg">جاري إنشاء الحساب...</span>
      </button>
    </form>

    <footer class="trust">
      <span class="trust-card"><MsIcon name="airline_seat_recline_extra" :size="24" /> حافلات VIP</span>
      <span class="trust-card"><MsIcon name="verified_user" :size="24" /> دفع آمن</span>
      <span class="trust-card"><MsIcon name="support_agent" :size="24" /> دعم 19404</span>
    </footer>
  </main>
</template>

<style scoped>
.hero {
  background: var(--hero-grad); color: #fff;
  margin: -16px -16px 0; padding: 18px 20px 26px;
  border-radius: 0 0 28px 28px; text-align: start;
  position: relative; overflow: hidden;
}
.hero-bg {
  position: absolute; inset: 0; width: 100%; height: 100%;
  object-fit: cover; object-position: 32% 40%;
}
.hero::after {
  content: ''; position: absolute; inset: 0;
  background: linear-gradient(180deg, rgba(0, 52, 104, 0.55) 0%, rgba(0, 52, 104, 0.72) 55%, rgba(0, 34, 66, 0.92) 100%);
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
.hero h1 { font-size: 24px; font-weight: 800; margin-top: 54px; line-height: 1.5; position: relative; z-index: 1; }
.hero p { margin: 6px 0 0; color: var(--secondary-container); font-size: 14px; font-weight: 700; position: relative; z-index: 1; }

.tabs-wrap {
  display: flex; gap: 4px; padding: 4px; margin-top: 18px;
  background: var(--surface-container); border-radius: 999px;
}
.tab-btn {
  flex: 1; display: inline-flex; align-items: center; justify-content: center; gap: 7px;
  border: 0; border-radius: 999px; padding: 11px 10px; min-height: 46px;
  background: transparent; color: var(--on-surface-variant);
  font-weight: 800; font-size: 14.5px; transition: all 120ms ease-out;
}
.tab-btn.active { background: var(--surface-lowest); color: var(--primary); box-shadow: var(--shadow-card); }

.form-card { margin-top: 14px; border-radius: 28px; padding: 22px 20px; }
.form-card h2 { font-size: 20px; font-weight: 800; }
.sub { font-size: 13.5px; margin: 7px 0 18px; line-height: 1.7; }

.field { margin-bottom: 6px; }
.field > span { font-size: 13px; margin-bottom: 8px; }
.input-wrap {
  position: relative; display: block;
  background: var(--surface-low);
  border: 1.5px solid transparent; border-radius: 16px;
  transition: border-color 150ms ease-out, background 150ms ease-out;
}
.input-wrap:focus-within { border-color: var(--primary); background: var(--surface-lowest); }
.input-wrap.invalid { border-color: var(--error); }
.input-wrap input {
  width: 100%; height: 54px; border: 0; background: transparent;
  padding: 0 16px; padding-inline-end: 48px; font-size: 15px;
}
.input-wrap input:focus { outline: none; }
.input-wrap input[dir='ltr'] { text-align: left; }
.input-ic {
  position: absolute; inset-inline-end: 14px; top: 50%; transform: translateY(-50%);
  color: var(--on-surface-variant); pointer-events: none;
}
.eye-btn {
  position: absolute; inset-inline-end: 6px; top: 50%; transform: translateY(-50%);
  width: 40px; height: 40px; border-radius: 12px;
  display: inline-flex; align-items: center; justify-content: center;
  background: transparent; border: 0; color: var(--on-surface-variant);
}
.eye-btn:active { transform: translateY(-50%) scale(0.94); }

.phone-wrap {
  display: flex; align-items: stretch; height: 54px;
  border: 1.5px solid transparent; border-radius: 16px;
  background: var(--surface-low); overflow: hidden;
  transition: border-color 150ms ease-out, background 150ms ease-out;
}
.phone-wrap:focus-within { border-color: var(--primary); background: var(--surface-lowest); }
.phone-wrap.invalid { border-color: var(--error); }
.phone-wrap input { flex: 1; min-width: 0; border: 0; background: transparent; padding: 0 14px; font-size: 15px; text-align: left; }
.phone-wrap input:focus { outline: none; }
.prefix {
  display: flex; align-items: center; padding-inline: 14px;
  font-weight: 800; font-size: 13px;
  background: var(--surface-container); color: var(--on-surface-variant);
  border-inline-end: 1px solid var(--outline-variant);
}

.field-error {
  display: flex; align-items: center; gap: 5px;
  color: var(--error); font-size: 12.5px; font-weight: 700; margin: 8px 2px 14px;
}
.form-error {
  display: flex; align-items: flex-start; gap: 7px;
  background: var(--error-container); color: var(--error);
  border-radius: 14px; padding: 11px 14px;
  font-size: 13px; font-weight: 700; line-height: 1.6; margin: 0 0 16px;
}
.form-row { margin: 4px 0 6px; }
.remember { display: inline-flex; align-items: center; gap: 8px; font-size: 13.5px; font-weight: 700; cursor: pointer; }
.remember input { width: 19px; height: 19px; accent-color: var(--primary); }
.linklike { background: none; border: 0; color: var(--primary); font-weight: 800; padding: 4px 2px; font-size: inherit; }

.cta { height: 54px; font-size: 16px; margin-top: 12px; }
.demo-hint {
  display: flex; align-items: center; justify-content: center; gap: 7px;
  background: var(--surface-low); border: 1px dashed var(--outline-variant);
  border-radius: 14px; padding: 10px 12px; margin-top: 16px;
  font-size: 12px; color: var(--on-surface-variant); text-align: center; line-height: 1.7;
}
.demo-hint bdi { font-weight: 800; color: var(--primary); }
.switch-mode { text-align: center; font-size: 13px; margin: 16px 0 0; }

.gender-field { margin-top: 14px; margin-bottom: 18px; }
.gender-row { display: flex; gap: 10px; }
.gender-btn {
  flex: 1; height: 52px; border-radius: 16px;
  display: inline-flex; align-items: center; justify-content: center; gap: 8px;
  background: var(--surface-low); border: 1.5px solid transparent;
  color: var(--on-surface-variant); font-weight: 800; font-size: 15px;
  transition: all 120ms ease-out;
}
.gender-btn.active {
  background: var(--surface-lowest); border-color: var(--primary); color: var(--primary);
}

.trust { display: grid; grid-template-columns: repeat(3, 1fr); gap: 10px; margin-top: 18px; }
.trust-card {
  display: flex; flex-direction: column; align-items: center; gap: 7px;
  background: var(--surface-lowest); border: 1px solid var(--outline-variant);
  border-radius: 18px; padding: 14px 6px;
  color: var(--primary); font-size: 12px; font-weight: 800; text-align: center;
  box-shadow: var(--shadow-card);
}

.register-note { text-align: center; font-size: 12px; margin: 10px 4px 0; }
.email-echo { font-weight: 800; color: var(--primary); }
.otp-row { display: flex; gap: 12px; justify-content: center; margin: 6px 0 4px; }
.otp-box {
  width: 62px; height: 68px; text-align: center; font-size: 27px; font-weight: 800;
  border: 1.5px solid var(--outline-variant); border-radius: 18px;
  background: var(--surface-low); color: var(--on-surface);
  transition: border-color 150ms ease-out, background 150ms ease-out;
}
.otp-box:focus { border-color: var(--primary); background: var(--surface-lowest); outline: none; }
.otp-box.invalid { border-color: var(--error); }
.otp-demo { margin-top: 14px; }
.resend { text-align: center; font-size: 13px; margin: 14px 0 18px; }
.field-error.center { justify-content: center; }

/* LTR fields (email/password): icon + eye sit at physical right, text pads right */
.input-wrap:has(input[dir='ltr']) .input-ic { inset-inline-end: auto; right: 14px; }
.input-wrap:has(input[dir='ltr']) .eye-btn { inset-inline-end: auto; right: 6px; }
.input-wrap input[dir='ltr'] { padding-left: 16px; padding-right: 48px; }
/* RTL name field: icon at start (right), text padded from start */
.pad-start input { padding-inline-start: 48px; }
.start-ic { inset-inline-end: auto; inset-inline-start: 14px; }

</style>
