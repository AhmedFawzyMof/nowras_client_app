<script setup lang="ts">
import { ref } from 'vue'
import { useRouter } from 'vue-router'
import { useAccountStore } from '@/stores/account'
import { useAuthStore } from '@/stores/auth'
import { useToastStore } from '@/stores/toast'
import { formatDateShort, formatPrice } from '@/utils/format'
import AppHeader from '@/components/AppHeader.vue'
import AppSheet from '@/components/AppSheet.vue'
import MsIcon from '@/components/MsIcon.vue'

const router = useRouter()
const account = useAccountStore()
const auth = useAuthStore()
const toast = useToastStore()

const topupOpen = ref(false)
const topupAmount = ref(200)
const customAmount = ref('')

function txIcon(kind: string): string {
  return kind === 'refund' ? 'south_west' : kind === 'payment' ? 'north_east' : 'add_card'
}
function txIconClass(kind: string): string {
  return kind === 'refund' ? 'in' : kind === 'payment' ? 'out' : 'top'
}

function confirmTopup(): void {
  const amount = customAmount.value ? Number(customAmount.value) : topupAmount.value
  if (!amount || amount <= 0) {
    toast.show('اختر مبلغ الشحن', 'add_card')
    return
  }
  account.topUp(amount)
  topupOpen.value = false
  customAmount.value = ''
  toast.show(`تم شحن ${formatPrice(amount)} إلى محفظتك بنجاح`)
}
</script>

<template>
  <main class="page">
    <AppHeader />
    <div class="head row-between">
      <h1>محفظة التذاكر</h1>
      <RouterLink class="wallet-chip" to="/tickets">
        <MsIcon name="confirmation_number" :size="18" /> تذاكري
      </RouterLink>
    </div>

    <div v-if="!auth.signedIn" class="card empty-box signin-box">
      <MsIcon name="account_balance_wallet" :size="36" />
      <p class="muted" style="margin: 0">سجّل دخولك لاستخدام محفظة التذاكر</p>
      <RouterLink class="btn" to="/login">تسجيل الدخول</RouterLink>
    </div>

    <template v-else>
      <section class="balance-card">
        <div class="row-between">
          <span class="balance-label"><MsIcon name="account_balance_wallet" :size="20" /> الرصيد المتاح في المحفظة</span>
          <span class="badge balance-badge">نشطة</span>
        </div>
        <b class="balance-amount tnum">{{ formatPrice(account.walletBalance) }}</b>
        <p class="balance-note">تُضاف مبالغ التذاكر الملغاة تلقائياً إلى محفظتك ويمكنك استخدامها في أي حجز جديد.</p>
        <div class="balance-actions">
          <button class="btn btn-gold grow" type="button" @click="router.push('/')">
            <MsIcon name="confirmation_number" :size="18" /> احجز برصيد المحفظة
          </button>
          <button class="btn topup-btn" type="button" @click="topupOpen = true">
            <MsIcon name="add_card" :size="18" /> اشحن
          </button>
        </div>
      </section>

      <div class="row-between head-row2">
        <h2 class="section-title" style="margin-top: 0">سجل عمليات المحفظة</h2>
        <span class="muted tnum" style="font-size: 13px">{{ account.txs.length }} عمليات</span>
      </div>
      <ul class="tx-list">
        <li v-for="tx in account.txs" :key="tx.id" class="card tx-card">
          <span class="tx-ic" :class="txIconClass(tx.kind)"><MsIcon :name="txIcon(tx.kind)" :size="22" /></span>
          <span class="tx-body">
            <strong>{{ tx.title }}</strong>
            <small class="muted">{{ tx.subtitle }} • {{ formatDateShort(tx.date) }}</small>
          </span>
          <b class="tx-amount tnum" :class="{ neg: tx.amount < 0 }">
            {{ tx.amount > 0 ? '+' : '−' }}{{ formatPrice(Math.abs(tx.amount)) }}
          </b>
        </li>
      </ul>
    </template>

    <AppSheet :open="topupOpen" title="شحن رصيد المحفظة" @close="topupOpen = false">
      <p class="muted sheet-sub">اختر مبلغ الشحن — سيُضاف فوراً إلى رصيدك</p>
      <div class="amount-grid">
        <button
          v-for="a in [100, 200, 500, 1000]" :key="a" type="button" class="amount-chip"
          :class="{ active: topupAmount === a && !customAmount }" @click="() => { topupAmount = a; customAmount = '' }"
        ><span class="tnum">{{ formatPrice(a) }}</span></button>
      </div>
      <label class="field">
        <span>أو مبلغ مخصص (ج.م)</span>
        <input v-model="customAmount" type="number" min="1" inputmode="numeric" dir="ltr" placeholder="0" />
      </label>
      <button class="btn btn-block" type="button" @click="confirmTopup">
        <MsIcon name="add_card" :size="18" /> تأكيد الشحن
      </button>
    </AppSheet>
  </main>
</template>

<style scoped>
.head { margin: 8px 0 14px; }
.head h1 { font-size: 26px; font-weight: 800; }
.wallet-chip {
  display: inline-flex; align-items: center; gap: 7px; text-decoration: none;
  background: var(--surface-lowest); color: var(--on-surface);
  border: 1px solid var(--outline-variant); border-radius: 999px; padding: 9px 14px;
  font-size: 13px; font-weight: 700; box-shadow: var(--shadow-card);
}
.signin-box { margin-top: 16px; }
.balance-card {
  background: var(--hero-grad); color: #fff;
  border-radius: 24px; padding: 20px; box-shadow: var(--shadow-card);
}
.balance-label { display: inline-flex; align-items: center; gap: 7px; font-size: 13px; font-weight: 700; color: #b9d2f0; }
.balance-badge { background: rgba(255,255,255,.18); color: #fff; }
.balance-amount { display: block; font-size: 38px; font-weight: 800; margin: 8px 0 4px; }
.balance-note { margin: 0; font-size: 13px; line-height: 1.7; color: #d6e6fa; }
.balance-actions { display: flex; gap: 10px; margin-top: 16px; }
.grow { flex: 1; }
.topup-btn { background: rgba(255,255,255,.16); color: #fff; border: 1px solid rgba(255,255,255,.35); }
.head-row2 { margin-top: 24px; }
.tx-list { list-style: none; margin: 12px 0 0; padding: 0; display: grid; gap: 10px; }
.tx-card { display: flex; align-items: center; gap: 12px; padding: 13px 14px; }
.tx-ic {
  width: 44px; height: 44px; border-radius: 50%; flex: none;
  display: inline-flex; align-items: center; justify-content: center;
}
.tx-ic.in { background: var(--success-container); color: var(--on-success-container); }
.tx-ic.out { background: var(--error-container); color: var(--error); }
.tx-ic.top { background: var(--surface-container); color: var(--primary); }
.tx-body { flex: 1; min-width: 0; display: grid; gap: 2px; }
.tx-body strong { font-size: 14px; }
.tx-body small { font-size: 12px; }
.tx-amount { color: var(--success); font-weight: 800; }
.tx-amount.neg { color: var(--error); }
.sheet-sub { font-size: 13px; margin: 0 0 14px; }
.amount-grid { display: grid; grid-template-columns: repeat(4, 1fr); gap: 8px; margin-bottom: 14px; }
.amount-chip {
  padding: 13px 4px; border-radius: var(--radius-lg); font-weight: 800; font-size: 14px;
  background: var(--surface-low); color: var(--on-surface);
  border: 1.5px solid var(--outline-variant);
}
.amount-chip.active { background: var(--primary-container); color: #fff; border-color: var(--primary-container); }
[data-theme='dark'] .amount-chip.active { color: var(--on-primary-container); }
</style>
