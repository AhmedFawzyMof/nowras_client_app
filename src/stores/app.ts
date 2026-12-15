import { defineStore } from 'pinia'
import { ref } from 'vue'
import { offsetDate, todayIso } from '@/utils/format'

export type TripType = 'oneway' | 'round'
export type SearchMode = 'trip' | 'parcel'

export interface TripSearchDraft {
  from: string
  to: string
  date: string
  returnDate: string
  passengers: number
  tripType: TripType
  mode: SearchMode
  parcelType: string
  parcelCount: number
}

export const useAppStore = defineStore('app', () => {
  const search = ref<TripSearchDraft>({
    from: 'القاهرة',
    to: 'الإسكندرية',
    date: todayIso(),
    returnDate: offsetDate(3),
    passengers: 1,
    tripType: 'oneway',
    mode: 'trip',
    parcelType: 'متوسط A4 (حتى 850 جم)',
    parcelCount: 1,
  })

  function swap(): void {
    const { from, to } = search.value
    search.value.from = to
    search.value.to = from
  }

  function setRoute(from: string, to?: string): void {
    if (from) search.value.from = from
    if (to !== undefined) search.value.to = to
  }

  return { search, swap, setRoute }
})
