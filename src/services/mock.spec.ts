import { describe, expect, it } from 'vitest'
import { mockSeats, mockTrips, promoDiscount } from './mock'
import { addMinutesToTime, formatDuration } from '@/utils/format'

describe('promoDiscount', () => {
  it('NOURAS20 is 20% capped at 100', () => {
    expect(promoDiscount('NOURAS20', 400)).toBe(80)
    expect(promoDiscount('nouras20', 1000)).toBe(100)
  })
  it('fixed codes', () => {
    expect(promoDiscount('ALEX50', 400)).toBe(50)
    expect(promoDiscount('SAID75', 400)).toBe(75)
    expect(promoDiscount('WELCOME15', 200)).toBe(30)
  })
  it('invalid code returns null', () => {
    expect(promoDiscount('NOPE', 400)).toBeNull()
  })
})

describe('mockSeats', () => {
  it('generates 40 seats rows 1-10 cols A-D deterministically', () => {
    const a = mockSeats('t1')
    const b = mockSeats('t1')
    expect(a).toHaveLength(40)
    expect(a).toEqual(b)
    expect(a.map((s) => s.id)).toContain('10D')
    expect(a.every((s) => s.row >= 1 && s.row <= 10)).toBe(true)
  })
  it('never marks front rows available-only premium mix incorrectly', () => {
    const seats = mockSeats('t2')
    const front = seats.filter((s) => s.row <= 2 && s.status !== 'occupied')
    expect(front.every((s) => s.status === 'premium')).toBe(true)
  })
})

describe('mockTrips', () => {
  it('returns the 4 stitch trips with morning/evening split', () => {
    const trips = mockTrips('القاهرة', 'الغردقة', '2026-11-29')
    expect(trips).toHaveLength(4)
    expect(trips.filter((t) => t.morning)).toHaveLength(2)
    expect(trips.map((t) => t.serviceType)).toEqual(['Smart', 'Premium', 'VIP', 'Elite Plus'])
  })
})

describe('format helpers', () => {
  it('adds minutes across am/pm boundary', () => {
    expect(addMinutesToTime('08:30', 360)).toBe('02:30 م')
    expect(addMinutesToTime('21:00', 330)).toBe('02:30 ص')
    expect(addMinutesToTime('11:00', 0)).toBe('11:00 ص')
  })
  it('formats durations', () => {
    expect(formatDuration(360)).toBe('6 ساعات')
    expect(formatDuration(330)).toBe('5 ساعات و30 د')
  })
})
