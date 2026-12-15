import { defineStore } from 'pinia'
import { computed, ref } from 'vue'
import type { Carrier, SeatInfo, UiTrip } from '@/services/mock'

export type PaymentMethod = 'applepay' | 'wallet' | 'cash' | 'card'
export type BookingMode = 'trip' | 'parcel'

/** Backend prices per seat only — no premium/service fees exist server-side. */
export const PREMIUM_FEE = 0
export const SERVICE_FEE = 0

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
  const lastTicketIds = ref<string[]>([])
  /** Server-computed total from the booking response (source of truth on Success). */
  const lastTotal = ref<number | null>(null)

  const selectedSeats = computed(() =>
    seats.value.filter((s) => selectedSeatIds.value.includes(s.id)),
  )
  /** Backend booking API works in seat numbers, not UI labels (e.g. "3A"). */
  const selectedSeatNumbers = computed(() =>
    selectedSeats.value.map((s) => s.seatNumber).sort((a, b) => a - b),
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
    lastTicketId.value = ''
    lastTicketIds.value = []
    lastTotal.value = null
  }

  return {
    mode, trip, seats, selectedSeatIds, customer, promoCode, discount, paymentMethod, parcel,
    lastTicketId, lastTicketIds, lastTotal, selectedSeats, selectedSeatNumbers, premiumCount, ticketSubtotal, premiumFee, serviceFee, total,
    toggleSeat, reset,
  }
})
