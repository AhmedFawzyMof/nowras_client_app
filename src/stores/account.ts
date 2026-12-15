import { defineStore } from 'pinia'
import { ref } from 'vue'
import {
  fetchMyTickets,
  fetchWallet,
  type MyTicket,
  type WalletResult,
} from '@/services/api'
import type { TicketStatus, UiTicket, WalletTx } from '@/services/mock'
import { todayIso } from '@/utils/format'

function mapTicketStatus(t: MyTicket): TicketStatus {
  if (t.status === 'used' || t.status === 'cancelled' || t.status === 'refunded') return 'past'
  if (t.status === 'booked') return 'unpaid' // cash-at-station bookings stay unpaid server-side
  // paid: upcoming until travel date passes
  return t.travelDate < todayIso() ? 'past' : 'upcoming'
}

function mapTicket(t: MyTicket): UiTicket {
  return {
    id: t.ticketNumber ?? String(t.id),
    from: t.from ?? '—',
    to: t.to ?? '—',
    date: t.travelDate,
    departTime: '—',
    arriveTime: '—',
    station: t.from ?? '—',
    // Ticket list API exposes seatId only (no seat number) — show what we have.
    seats: t.seatId != null ? [`#${t.seatId}`] : [],
    priceEgp: Number(t.price) || 0,
    status: mapTicketStatus(t),
    serviceType: 'النورس باص',
    paymentLabel: t.status === 'paid' ? 'مدفوعة' : '—',
    typeLabel: 'تذكرة ذهاب',
  }
}

function mapWallet(w: WalletResult): { balance: number; txs: WalletTx[] } {
  return {
    balance: Number(w.balanceEgp ?? w.availableBalance) || 0,
    txs: (w.transactions ?? []).map((tx) => {
      const amount = Number(tx.amountEgp) || 0
      const signed = tx.type === 'debit' ? -amount : amount
      return {
        id: String(tx.id),
        kind: signed < 0 ? 'payment' : 'topup',
        title: tx.title,
        subtitle: tx.ticketId != null ? `تذكرة #${tx.ticketId}` : '',
        amount: signed,
        date: String(tx.date).slice(0, 10),
      } satisfies WalletTx
    }),
  }
}

export const useAccountStore = defineStore('account', () => {
  const tickets = ref<UiTicket[]>([])
  const walletBalance = ref(0)
  const txs = ref<WalletTx[]>([])
  const loaded = ref(false)
  const loading = ref(false)

  async function loadTickets(): Promise<void> {
    tickets.value = (await fetchMyTickets()).map(mapTicket)
  }

  async function loadWallet(): Promise<void> {
    const mapped = mapWallet(await fetchWallet())
    walletBalance.value = mapped.balance
    txs.value = mapped.txs
  }

  /** Fetch tickets + wallet. Partial failures keep whatever succeeded. */
  async function loadAll(): Promise<void> {
    loading.value = true
    try {
      await Promise.allSettled([loadTickets(), loadWallet()])
      loaded.value = true
    } finally {
      loading.value = false
    }
  }

  return { tickets, walletBalance, txs, loaded, loading, loadTickets, loadWallet, loadAll }
})
