<script setup lang="ts">
import { onMounted, ref } from 'vue'
import { useRouter } from 'vue-router'
import { useAccountStore } from '@/stores/account'
import { useAuthStore } from '@/stores/auth'
import { useThemeStore } from '@/stores/theme'
import { useToastStore } from '@/stores/toast'
import { formatPrice } from '@/utils/format'
import AppHeader from '@/components/AppHeader.vue'
import AppSheet from '@/components/AppSheet.vue'
import MsIcon from '@/components/MsIcon.vue'
import logoUrl from '@/assets/logo.png'
import avatarUrl from '@/assets/images/avatar-ahmed.jpg'

const router = useRouter()
const auth = useAuthStore()
const account = useAccountStore()
const theme = useThemeStore()
const toast = useToastStore()

const notificationsOn = ref(true)
const biometricOn = ref(true)
const deleteOpen = ref(false)

onMounted(() => {
  if (auth.signedIn) void account.loadAll()
})

async function invite(): Promise<void> {
  const code = 'NOWRAS50'
  try {
    await navigator.clipboard.writeText(code)
    toast.show(`تم نسخ كود الدعوة ${code} — وفر 50 ج.م لصديقك`, 'share')
  } catch {
    toast.show(`كود الدعوة: ${code}`, 'share')
  }
}

async function confirmDelete(): Promise<void> {
  deleteOpen.value = false
  // No account-deletion endpoint on the backend yet — sign out instead of faking deletion.
  await auth.signOut()
  toast.show('تم تسجيل الخروج — حذف الحساب غير متاح حالياً', 'delete_forever')
  void router.push('/login')
}

async function signOut(): Promise<void> {
  await auth.signOut()
  toast.show('تم تسجيل الخروج بنجاح', 'logout')
}
</script>

<template>
  <main class="page">
    <AppHeader />
    <div class="head">
      <h1>حسابي</h1>
    </div>

    <section v-if="auth.signedIn && auth.user" class="card user-card">
      <img class="avatar-img" :src="avatarUrl" alt="أحمد محمود" />
      <div class="user-body">
        <div class="row-between">
          <strong>{{ auth.user.name }}</strong>
          <span class="badge badge-gold"><MsIcon name="verified" :size="13" /> حساب موثّق</span>
        </div>
        <p class="muted user-meta">
          <span class="tnum" dir="ltr">{{ auth.user.phone }}</span>
          <span class="verified"><MsIcon name="verified_user" :size="15" /> موثق</span>
        </p>
        <p v-if="auth.user.email" class="muted user-meta" dir="ltr" style="text-align: end">{{ auth.user.email }}</p>
      </div>
    </section>

    <section v-else class="card user-card guest">
      <img :src="logoUrl" alt="النورس باص" class="guest-logo" />
      <div class="user-body">
        <strong>أهلاً بك في النورس باص</strong>
        <p class="muted user-meta">سجّل دخولك برقم الموبايل لحفظ تذاكرك ومحفظتك</p>
      </div>
      <RouterLink class="btn mini" to="/login">تسجيل الدخول</RouterLink>
    </section>

    <h2 class="section-title">قائمة الحساب</h2>
    <nav class="card menu-card" aria-label="قائمة الحساب">
      <RouterLink class="menu-row" to="/wallet">
        <span class="m-ic"><MsIcon name="account_balance_wallet" :size="22" /></span>
        <span class="m-body"><strong>محفظة التذاكر</strong><small class="muted">الرصيد المتاح وسجل الاسترداد</small></span>
        <b class="tnum price">{{ formatPrice(account.walletBalance) }}</b>
        <MsIcon name="chevron_left" :size="20" class="muted" />
      </RouterLink>
      <RouterLink class="menu-row" to="/tickets">
        <span class="m-ic"><MsIcon name="confirmation_number" :size="22" /></span>
        <span class="m-body"><strong>تذاكري</strong><small class="muted">الرحلات القادمة والسابقة</small></span>
        <MsIcon name="chevron_left" :size="20" class="muted" />
      </RouterLink>

      <div class="menu-row">
        <span class="m-ic"><MsIcon name="notifications_active" :size="22" /></span>
        <span class="m-body"><strong>التنبيهات</strong><small class="muted">إشعارات الرحلات والعروض — {{ notificationsOn ? 'مفعّلة' : 'متوقفة' }}</small></span>
        <label class="switch">
          <input v-model="notificationsOn" type="checkbox" aria-label="التنبيهات" />
          <span />
        </label>
      </div>
      <div class="menu-row">
        <span class="m-ic"><MsIcon name="face" :size="22" /></span>
        <span class="m-body"><strong>الدخول ببصمة الوجه</strong><small class="muted">تسجيل دخول سريع وآمن — {{ biometricOn ? 'مفعّلة' : 'متوقفة' }}</small></span>
        <label class="switch">
          <input v-model="biometricOn" type="checkbox" aria-label="الدخول ببصمة الوجه" />
          <span />
        </label>
      </div>
      <div class="menu-row">
        <span class="m-ic"><MsIcon name="person_add" :size="22" /></span>
        <span class="m-body"><strong>ادعو صديق</strong><small class="muted">شارك كود الدعوة واحصل على خصم 50 ج.م</small></span>
        <button class="btn btn-outline mini-btn" type="button" @click="invite">
          <MsIcon name="share" :size="17" /> مشاركة
        </button>
      </div>
      <div class="menu-row">
        <span class="m-ic"><MsIcon name="dark_mode" :size="22" /></span>
        <span class="m-body"><strong>الوضع الداكن</strong><small class="muted">مريح للعين في الرحلات الليلية</small></span>
        <label class="switch">
          <input :checked="theme.dark" type="checkbox" aria-label="الوضع الداكن" @change="theme.toggle()" />
          <span />
        </label>
      </div>
      <button class="menu-row btn-row" type="button" @click="toast.show('اللغة الإنجليزية قيد التجهيز — التطبيق بالعربية حالياً', 'language')">
        <span class="m-ic"><MsIcon name="language" :size="22" /></span>
        <span class="m-body"><strong>تغيير اللغة</strong><small class="muted">التبديل إلى اللغة الإنجليزية (English)</small></span>
        <span dir="ltr" class="lang-en">English</span>
        <MsIcon name="chevron_left" :size="20" class="muted" />
      </button>
      <a class="menu-row" href="tel:19404">
        <span class="m-ic"><MsIcon name="support_agent" :size="22" /></span>
        <span class="m-body"><strong>خدمة العملاء</strong><small class="muted">الخط الساخن 19404 على مدار الساعة</small></span>
        <MsIcon name="call" :size="20" class="muted" />
      </a>
      <button v-if="auth.signedIn" class="menu-row btn-row danger" type="button" @click="deleteOpen = true">
        <span class="m-ic danger-ic"><MsIcon name="delete_forever" :size="22" /></span>
        <span class="m-body"><strong>حذف الحساب</strong><small class="muted">حذف نهائي لجميع البيانات</small></span>
      </button>
    </nav>

    <button v-if="auth.signedIn" class="btn btn-outline btn-block signout-btn" type="button" @click="signOut">
      <MsIcon name="logout" :size="19" /> تسجيل الخروج
    </button>

    <p class="powered muted" dir="ltr">Powered By <strong>Nowras</strong></p>
    <p class="credits muted">صور الوجهات والصفحات: Wikimedia Commons — التفاصيل في <span dir="ltr">src/assets/images/CREDITS.md</span></p>

    <AppSheet :open="deleteOpen" title="تأكيد حذف الحساب" @close="deleteOpen = false">
      <div class="confirm-body">
        <MsIcon name="warning" :size="44" class="warn-ic" />
        <p>هل أنت متأكد من رغبتك في حذف حسابك نهائياً؟</p>
        <p class="muted">حذف الحساب غير متاح حالياً — سيتم تسجيل خروجك فقط ولن تُحذف بياناتك.</p>
        <div class="confirm-actions">
          <button class="btn btn-outline grow" type="button" @click="deleteOpen = false">إلغاء</button>
          <button class="btn btn-danger grow" type="button" @click="confirmDelete">
            نعم، احذف الحساب
          </button>
        </div>
      </div>
    </AppSheet>
  </main>
</template>

<style scoped>
.head h1 { font-size: 26px; font-weight: 800; margin-top: 6px; }
.user-card { margin-top: 14px; display: flex; align-items: center; gap: 14px; }
.avatar-img {
  width: 62px; height: 62px; border-radius: 50%; object-fit: cover; flex: none;
  border: 2px solid var(--secondary-container);
}
.avatar {
  width: 62px; height: 62px; border-radius: 50%; flex: none;
  display: inline-flex; align-items: center; justify-content: center;
  background: var(--secondary-container); color: var(--on-secondary-container);
  font-size: 20px; font-weight: 800;
}
.guest-logo { width: 56px; height: 56px; object-fit: contain; background: #fff; border-radius: 16px; padding: 4px; border: 1px solid var(--outline-variant); flex: none; }
.user-body { flex: 1; min-width: 0; }
.user-body strong { font-size: 17px; }
.user-meta { margin: 4px 0 0; font-size: 13px; display: flex; align-items: center; gap: 8px; flex-wrap: wrap; }
.verified { display: inline-flex; align-items: center; gap: 3px; color: var(--success); font-weight: 800; font-size: 12px; }
.btn.mini { padding: 9px 16px; font-size: 13px; text-decoration: none; flex: none; }

.menu-card { margin-top: 10px; padding: 6px 0; }
.menu-row {
  display: flex; align-items: center; gap: 12px;
  padding: 13px 16px; text-decoration: none; color: var(--on-surface);
  border-bottom: 1px solid var(--surface-container);
  font-family: inherit; background: transparent; width: 100%; text-align: start;
}
.menu-row:last-child { border-bottom: 0; }
button.menu-row { border-top: 0; border-inline: 0; cursor: pointer; }
.m-ic {
  width: 42px; height: 42px; border-radius: 14px; flex: none;
  display: inline-flex; align-items: center; justify-content: center;
  background: var(--surface-container); color: var(--primary);
}
.m-ic.danger-ic { background: var(--error-container); color: var(--error); }
.menu-row.danger strong { color: var(--error); }
.m-body { flex: 1; display: grid; gap: 1px; min-width: 0; }
.m-body strong { font-size: 15px; }
.m-body small { font-size: 12px; }
.price { color: var(--primary); font-weight: 800; }
.mini-btn { padding: 8px 14px; font-size: 13px; flex: none; }
.lang-en { font-weight: 800; font-size: 13px; color: var(--on-surface-variant); }

.switch { position: relative; width: 50px; height: 29px; flex: none; }
.switch input { position: absolute; opacity: 0; width: 100%; height: 100%; margin: 0; cursor: pointer; }
.switch span {
  position: absolute; inset: 0; border-radius: 999px; pointer-events: none;
  background: var(--surface-high); border: 1px solid var(--outline-variant);
  transition: background 150ms ease-out;
}
.switch span::after {
  content: ''; position: absolute; top: 2px; inset-inline-start: 2px;
  width: 23px; height: 23px; border-radius: 50%; background: #fff;
  box-shadow: 0 1px 4px rgba(0,0,0,.25);
  transition: transform 180ms cubic-bezier(0.2,0,0,1);
}
.switch input:checked + span { background: var(--primary-container); }
.switch input:checked + span::after { transform: translateX(-21px); }
[dir='rtl'] .switch input:checked + span::after { transform: translateX(-21px); }
.switch input:focus-visible + span { outline: 3px solid color-mix(in srgb, var(--primary) 45%, transparent); outline-offset: 2px; }

.signout-btn { margin-top: 18px; }
.powered { text-align: center; font-size: 12px; margin: 22px 0 0; }
.credits { text-align: center; font-size: 10px; margin: 4px 0 0; line-height: 1.6; }
.confirm-body { display: grid; justify-items: center; gap: 8px; text-align: center; }
.confirm-body p { margin: 0; font-size: 14px; }
.warn-ic { color: var(--warning); }
.confirm-actions { display: flex; gap: 10px; width: 100%; margin-top: 12px; }
.grow { flex: 1; }
</style>
