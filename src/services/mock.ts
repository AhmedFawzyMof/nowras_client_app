/**
 * Mock adapters (stitch_ parity). Same shapes the views consume;
 * swap bodies for real endpoints later without touching views.
 */
import { offsetDate } from '@/utils/format'
import destAlex from '@/assets/images/dest-alex.jpg'
import destSharm from '@/assets/images/dest-sharm.jpg'
import destHurghada from '@/assets/images/dest-hurghada.jpg'
import destLuxor from '@/assets/images/dest-luxor.jpg'

export interface UiStation {
  id: number
  name: string
  city: string
  address: string
  phone: string
  tripsPerDay: number
}

export const mockStations: UiStation[] = [
  { id: 1, name: 'محطة رمسيس الرئيسية', city: 'القاهرة', address: 'ميدان رمسيس، أمام محطة مصر، القاهرة', phone: '02-25741920', tripsPerDay: 4 },
  { id: 2, name: 'محطة الجيزة', city: 'الجيزة', address: 'ميدان الجيزة، شارع مراد، أمام نفق الجيزة', phone: '02-35728410', tripsPerDay: 3 },
  { id: 3, name: 'محطة ألماظة', city: 'القاهرة', address: 'طريق القاهرة السويس، بجوار سيتي سنتر ألماظة', phone: '02-24189030', tripsPerDay: 3 },
  { id: 4, name: 'محطة محرم بك', city: 'الإسكندرية', address: 'الموقف الجديد، محرم بك، الإسكندرية', phone: '03-3924115', tripsPerDay: 3 },
  { id: 5, name: 'محطة الدهار', city: 'الغردقة', address: 'شارع النصر، ميدان الدهار، الغردقة', phone: '065-3548210', tripsPerDay: 3 },
  { id: 6, name: 'محطة عبد المنعم رياض', city: 'القاهرة', address: 'ميدان عبد المنعم رياض، التحرير، القاهرة', phone: '02-25765630', tripsPerDay: 5 },
  { id: 7, name: 'محطة شرم الشيخ', city: 'شرم الشيخ', address: 'طريق السلام، محطة النورس باص، شرم الشيخ', phone: '069-3661420', tripsPerDay: 2 },
  { id: 8, name: 'محطة الأقصر', city: 'الأقصر', address: 'شارع الكورنيش، أمام محطة قطار الأقصر', phone: '095-2370450', tripsPerDay: 2 },
]

export type ServiceClass = 'Smart' | 'Premium' | 'VIP' | 'Elite Plus'

export interface TripStop { name: string; time: string; kind: 'depart' | 'rest' | 'arrive' }

export interface UiTrip {
  key: string
  scheduleId: number
  fromStopId?: number | null
  toStopId?: number | null
  from: string
  to: string
  fromStation: string
  toStation: string
  date: string
  departTime: string // "08:30"
  arriveTime: string // "02:30 م" style display
  durationMin: number
  priceEgp: number
  serviceType: ServiceClass
  rating: number
  amenities: string[] // material icons
  seatsAvailable: number
  premiumSeats: number
  stops: TripStop[]
  captain: { name: string; rating: number; trips: number; years: number }
  vehicleNo: string
  distanceKm: number
  morning: boolean
}

function mkTrip(partial: Partial<UiTrip> & Pick<UiTrip, 'key' | 'from' | 'to' | 'departTime' | 'priceEgp' | 'serviceType'>): UiTrip {
  const durationMin = partial.durationMin ?? 360
  return {
    scheduleId: 293805,
    fromStation: partial.from,
    toStation: partial.to,
    date: offsetDate(2),
    arriveTime: '02:30 م',
    rating: 5.0,
    amenities: ['ac_unit', 'wifi', 'tv'],
    seatsAvailable: 12,
    premiumSeats: 4,
    stops: [],
    captain: { name: 'كابتن أحمد محمود', rating: 4.9, trips: 342, years: 12 },
    vehicleNo: 'حافلة النورس #104',
    distanceKm: 450,
    morning: true,
    durationMin,
    ...partial,
  }
}

/** The 4 trips from stitch _10 (القاهرة ← الغردقة), generalized to any route. */
export function mockTrips(from: string, to: string, date: string): UiTrip[] {
  const mk = (p: Partial<UiTrip>, extra: Partial<UiTrip> & Pick<UiTrip, 'key' | 'departTime' | 'priceEgp' | 'serviceType'>): UiTrip =>
    mkTrip({ from, to, date, morning: Number(extra.departTime.slice(0, 2)) < 12, ...p, ...extra })
  return [
    mk(
      { scheduleId: 293805, stops: [{ name: 'الجيزة', time: '08:30', kind: 'depart' }, { name: 'رمسيس', time: '08:45', kind: 'depart' }, { name: 'أحمد حلمي', time: '09:00', kind: 'depart' }], durationMin: 360, arriveTime: '02:30 م', seatsAvailable: 12, amenities: ['ac_unit', 'wifi', 'tv'] },
      { key: 't1', departTime: '08:30', priceEgp: 390, serviceType: 'Smart' },
    ),
    mk(
      { scheduleId: 293812, stops: [{ name: 'ألماظة', time: '11:00', kind: 'depart' }, { name: 'التجمع', time: '11:20', kind: 'depart' }, { name: 'الرحاب', time: '11:35', kind: 'depart' }], durationMin: 360, arriveTime: '05:00 م', seatsAvailable: 7, amenities: ['ac_unit', 'wifi', 'restaurant'] },
      { key: 't2', departTime: '11:00', priceEgp: 425, serviceType: 'Premium' },
    ),
    mk(
      { scheduleId: 293824, stops: [{ name: 'رمسيس', time: '04:00', kind: 'depart' }, { name: 'ألماظة', time: '04:30', kind: 'depart' }], durationMin: 330, arriveTime: '09:30 م', seatsAvailable: 4, amenities: ['ac_unit', 'wifi', 'airline_seat_recline_extra'] },
      { key: 't3', departTime: '16:00', priceEgp: 480, serviceType: 'VIP', morning: false },
    ),
    mk(
      { scheduleId: 293836, stops: [{ name: 'رمسيس', time: '09:00', kind: 'depart' }, { name: 'التجمع', time: '09:20', kind: 'depart' }, { name: 'ألماظة', time: '09:35', kind: 'depart' }], durationMin: 330, arriveTime: '02:30 ص', seatsAvailable: 6, amenities: ['ac_unit', 'wifi', 'restaurant'] },
      { key: 't4', departTime: '21:00', priceEgp: 520, serviceType: 'Elite Plus', morning: false },
    ),
  ]
}

export interface Destination { city: string; priceEgp: number; durationMin: number; note: string; icon: string; image: string }

export const featuredDestinations: Destination[] = [
  { city: 'الإسكندرية', priceEgp: 190, durationMin: 150, note: 'كل ساعة', icon: 'beach_access', image: destAlex },
  { city: 'شرم الشيخ', priceEgp: 450, durationMin: 360, note: 'حافلة VIP', icon: 'scuba_diving', image: destSharm },
  { city: 'الغردقة', priceEgp: 420, durationMin: 330, note: 'مباشر', icon: 'sailing', image: destHurghada },
  { city: 'الأقصر', priceEgp: 510, durationMin: 480, note: 'رحلة ليلية', icon: 'temple_buddhist', image: destLuxor },
]

export const governorates = ['القاهرة', 'الإسكندرية', 'الجيزة', 'المنصورة', 'أسيوط']

export interface DepartureRow { time: string; from: string; to: string; station: string; serviceType: string; seatsLeft: number; priceEgp: number }

export const todaysDepartures: DepartureRow[] = [
  { time: '09:00 ص', from: 'القاهرة', to: 'شرم الشيخ', station: 'محطة رمسيس', serviceType: 'النورس VIP', seatsLeft: 4, priceEgp: 450 },
  { time: '10:30 ص', from: 'القاهرة', to: 'الإسكندرية', station: 'عبد المنعم رياض', serviceType: 'سوبر جيت', seatsLeft: 9, priceEgp: 190 },
  { time: '12:00 م', from: 'القاهرة', to: 'الغردقة', station: 'ألماظة', serviceType: 'درجة رجال الأعمال', seatsLeft: 7, priceEgp: 420 },
]

export interface Offer {
  id: string; title: string; route: string; discountLabel: string; detail: string;
  code: string; validUntil: string; category: string; icon: string; gradient: string;
}

export const mockOffers: Offer[] = [
  { id: 'o1', title: 'خصم رحلات البحر الأحمر', route: 'خط القاهرة ← الغردقة وشرم الشيخ', discountLabel: 'خصم 20%', detail: 'بحد أقصى 100 ج.م على رحلات Elite Plus وVIP رويال', code: 'NOURAS20', validUntil: offsetDate(14), category: 'البحر الأحمر', icon: 'local_offer', gradient: 'linear-gradient(135deg,#70000e,#b12a2e)' },
  { id: 'o2', title: 'احجز بهذا الكود وفر 50 ج.م', route: 'خط القاهرة ← الإسكندرية', discountLabel: 'خصم فوري 50 ج.م', detail: 'عند حجز تذكرتين ذهاب وعودة', code: 'ALEX50', validUntil: offsetDate(20), category: 'الإسكندرية', icon: 'savings', gradient: 'linear-gradient(135deg,#003468,#134b8a)' },
  { id: 'o3', title: 'هدية أول رحلة', route: 'جميع الخطوط بين المحافظات', discountLabel: 'خصم 15%', detail: 'على أي خط لأول حجز عبر التطبيق', code: 'WELCOME15', validUntil: offsetDate(45), category: 'جميع الخطوط', icon: 'redeem', gradient: 'linear-gradient(135deg,#80561a,#fec47e)' },
  { id: 'o4', title: 'وفر 75 ج.م على خط الصعيد', route: 'خط الأقصر وأسوان', discountLabel: 'خصم 75 ج.م', detail: 'على حافلات النوم VIP الليلية', code: 'SAID75', validUntil: offsetDate(7), category: 'جميع الخطوط', icon: 'nightlife', gradient: 'linear-gradient(135deg,#6d28d9,#9333ea)' },
]

/** Returns discount in EGP for a promo code + subtotal, or null if invalid. */
export function promoDiscount(code: string, subtotal: number): number | null {
  const c = code.trim().toUpperCase()
  if (c === 'NOURAS20') return Math.min(Math.round(subtotal * 0.2), 100)
  if (c === 'ALEX50') return Math.min(50, subtotal)
  if (c === 'WELCOME15') return Math.round(subtotal * 0.15)
  if (c === 'SAID75') return Math.min(75, subtotal)
  return null
}

export interface Carrier {
  id: string; nameAr: string; nameEn: string; tag: string; rating: number; note: string;
  priceEgp: number; etaLabel: string; etaIcon: string; badge?: string;
}

export const mockCarriers: Carrier[] = [
  { id: 'c1', nameAr: 'النورس إكسبريس', nameEn: 'NOURAS', tag: 'الأسرع', rating: 4.9, note: 'شحن مباشر عبر أسطول النورس باص', priceEgp: 95, etaLabel: 'توصيل خلال 6 ساعات (نفس اليوم)', etaIcon: 'bolt', badge: 'الأسرع توصيلاً' },
  { id: 'c2', nameAr: 'بوسطة', nameEn: 'Bosta', tag: 'تتبع لحظي', rating: 4.7, note: 'استلام من الباب وتوصيل سريع', priceEgp: 85, etaLabel: 'توصيل خلال 24 ساعة', etaIcon: 'schedule' },
  { id: 'c3', nameAr: 'البريد المصري السريع', nameEn: 'EGY POST', tag: 'الأوفر', rating: 4.5, note: 'تغطية شاملة لجميع المحافظات', priceEgp: 65, etaLabel: '1 – 2 يوم عمل', etaIcon: 'schedule', badge: 'الأقل سعراً' },
  { id: 'c4', nameAr: 'أرامكس', nameEn: 'aramax', tag: 'تأمين شامل', rating: 4.8, note: 'حماية وتغليف إضافي للمستندات', priceEgp: 120, etaLabel: 'توصيل خلال 24 ساعة', etaIcon: 'schedule' },
  { id: 'c5', nameAr: 'دي إتش إل', nameEn: 'DHL EXPRESS', tag: 'VIP مؤمّن', rating: 4.9, note: 'أولوية شحن جوي وبري سريع', priceEgp: 165, etaLabel: 'توصيل خلال 12 ساعة (نفس اليوم)', etaIcon: 'bolt' },
]

export interface SeatInfo { id: string; row: number; col: string; seatNumber: number; status: 'available' | 'occupied' | 'premium' }

/** Deterministic seat map per trip: rows 1–10, cols A B | C D, front rows premium. */
export function mockSeats(tripKey: string): SeatInfo[] {
  let seed = 0
  for (const ch of tripKey) seed = (seed * 31 + ch.charCodeAt(0)) >>> 0
  const rand = () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296 }
  const seats: SeatInfo[] = []
  for (let row = 1; row <= 10; row++) {
    for (const [colIdx, col] of ['A', 'B', 'C', 'D'].entries()) {
      const occupied = rand() < 0.38
      seats.push({
        id: `${row}${col}`, row, col, seatNumber: (row - 1) * 4 + colIdx + 1,
        status: occupied ? 'occupied' : row <= 2 ? 'premium' : 'available',
      })
    }
  }
  return seats
}

export type TicketStatus = 'upcoming' | 'past' | 'unpaid'

export interface UiTicket {
  id: string; from: string; to: string; date: string; departTime: string; arriveTime: string;
  station: string; seats: string[]; priceEgp: number; status: TicketStatus;
  serviceType: string; paymentLabel: string; typeLabel: string;
}

export const mockTickets: UiTicket[] = [
  { id: 'HRS-84920', from: 'القاهرة', to: 'الغردقة', date: offsetDate(2), departTime: '08:30 ص', arriveTime: '02:30 م', station: 'الجيزة', seats: ['3A'], priceEgp: 400, status: 'upcoming', serviceType: 'النورس باص', paymentLabel: 'بطاقة •••• 7500', typeLabel: 'تذكرة ذهاب' },
  { id: 'HRS-84511', from: 'القاهرة', to: 'شرم الشيخ', date: offsetDate(9), departTime: '11:00 م', arriveTime: '05:30 ص', station: 'محطة رمسيس', seats: ['2A', '2B'], priceEgp: 900, status: 'upcoming', serviceType: 'VIP رويال', paymentLabel: 'بطاقة •••• 7500', typeLabel: 'تذكرة ذهاب' },
  { id: 'HRS-79204', from: 'القاهرة', to: 'الإسكندرية', date: offsetDate(-30), departTime: '09:00 ص', arriveTime: '11:30 ص', station: 'عبد المنعم رياض', seats: ['5C'], priceEgp: 190, status: 'past', serviceType: 'النورس باص', paymentLabel: 'محفظة', typeLabel: 'تذكرة ذهاب' },
  { id: 'HRS-76118', from: 'الغردقة', to: 'القاهرة', date: offsetDate(-43), departTime: '03:00 م', arriveTime: '08:30 م', station: 'الدهار', seats: ['1A'], priceEgp: 420, status: 'past', serviceType: 'النورس باص', paymentLabel: 'بطاقة •••• 1210', typeLabel: 'تذكرة عودة' },
  { id: 'HRS-85031', from: 'القاهرة', to: 'الإسكندرية', date: offsetDate(1), departTime: '06:00 م', arriveTime: '08:30 م', station: 'محطة رمسيس', seats: ['7D'], priceEgp: 190, status: 'unpaid', serviceType: 'النورس باص', paymentLabel: 'كاش بالمحطة', typeLabel: 'تذكرة ذهاب' },
]

export interface WalletTx { id: string; kind: 'refund' | 'payment' | 'topup'; title: string; subtitle: string; amount: number; date: string }

export const mockWalletTxs: WalletTx[] = [
  { id: 'w1', kind: 'refund', title: 'استرداد تذكرة #HRS-81042', subtitle: 'القاهرة ← الإسكندرية', amount: 190, date: offsetDate(-25) },
  { id: 'w2', kind: 'payment', title: 'دفع تذكرة #HRS-84920', subtitle: 'القاهرة ← الغردقة', amount: -400, date: offsetDate(0) },
  { id: 'w3', kind: 'topup', title: 'شحن رصيد المحفظة', subtitle: 'بطاقة بنكية', amount: 860, date: offsetDate(-30) },
]
