import { defineStore } from 'pinia'
import { ref } from 'vue'
import { mockTickets, mockWalletTxs, type UiTicket, type WalletTx } from '@/services/mock'

export const useAccountStore = defineStore('account', () => {
  const tickets = ref<UiTicket[]>([...mockTickets])
  const walletBalance = ref(650)
  const txs = ref<WalletTx[]>([...mockWalletTxs])

  function addTicket(t: UiTicket): void {
    tickets.value = [t, ...tickets.value]
  }

  function removeTicket(id: string): UiTicket | undefined {
    const i = tickets.value.findIndex((t) => t.id === id)
    if (i < 0) return undefined
    const [removed] = tickets.value.splice(i, 1)
    return removed
  }

  function addTx(tx: WalletTx): void {
    txs.value = [tx, ...txs.value]
    walletBalance.value += tx.amount
  }

  function topUp(amount: number): void {
    addTx({
      id: `w-${Date.now()}`,
      kind: 'topup',
      title: 'شحن رصيد المحفظة',
      subtitle: 'بطاقة بنكية',
      amount,
      date: new Date().toISOString().slice(0, 10),
    })
  }

  return { tickets, walletBalance, txs, addTicket, removeTicket, addTx, topUp }
})
