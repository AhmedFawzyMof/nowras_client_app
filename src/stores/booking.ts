import { defineStore } from 'pinia'
import { computed, ref } from 'vue'
import type { Carrier, SeatInfo, UiTrip } from '@/services/mock'

export type PaymentMethod = 'applepay' | 'wallet' | 'cash' | 'card'
export type BookingMode = 'trip' | 'parcel'

export const PREMIUM_FEE = 20
export const SERVICE_FEE = 10

export const useBookingStore = defineStore('booking', () => {
  const mode = ref<BookingMode>('trip')
  const trip = ref<UiTrip | null>(null)
  const seats = ref<SeatInfo[]>([])
  const selectedSeatIds = ref<string[]>([])
  const customer = ref({ name: '', phone: '' })
  const promoCode = ref('')
  const discount = ref(0)
  const paymentMethod = ref<PaymentMethod>('applepay')
  const parcel = ref<{ from: string; to: string; type: string; count: number; carrier: Carrier | null }>({
    from: 'القاهرة',
    to: 'الغردقة',
    type: 'متوسط A4 (حتى 850 جم)',
    count: 1,
    carrier: null,
  })
  const lastTicketId = ref('')

  const selectedSeats = computed(() =>
    seats.value.filter((s) => selectedSeatIds.value.includes(s.id)),
  )
  const premiumCount = computed(() => selectedSeats.value.filter((s) => s.status === 'premium').length)

  const ticketSubtotal = computed(() => {
    if (mode.value === 'parcel') return parcel.value.carrier?.priceEgp ?? 0
    if (!trip.value) return 0
    const n = Math.max(selectedSeatIds.value.length, 1)
    return trip.value.priceEgp * n
  })
  const premiumFee = computed(() => (mode.value === 'trip' ? premiumCount.value * PREMIUM_FEE : 0))
  const serviceFee = computed(() => (mode.value === 'trip' ? SERVICE_FEE : 0))
  const total = computed(() =>
    Math.max(ticketSubtotal.value + premiumFee.value + serviceFee.value - discount.value, 0),
  )

  function toggleSeat(id: string, max: number): boolean {
    if (selectedSeatIds.value.includes(id)) {
      selectedSeatIds.value = selectedSeatIds.value.filter((s) => s !== id)
      return true
    }
    if (selectedSeatIds.value.length >= max) return false
    selectedSeatIds.value = [...selectedSeatIds.value, id]
    return true
  }

  function reset(): void {
    mode.value = 'trip'
    trip.value = null
    seats.value = []
    selectedSeatIds.value = []
    promoCode.value = ''
    discount.value = 0
    paymentMethod.value = 'applepay'
    parcel.value.carrier = null
  }

  return {
    mode, trip, seats, selectedSeatIds, customer, promoCode, discount, paymentMethod, parcel,
    lastTicketId, selectedSeats, premiumCount, ticketSubtotal, premiumFee, serviceFee, total,
    toggleSeat, reset,
  }
})
