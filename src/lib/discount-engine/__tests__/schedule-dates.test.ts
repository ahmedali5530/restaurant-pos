import { describe, it, expect } from 'vitest'
import { isDiscountScheduleActive } from '@/lib/discount-engine/eligibility.ts'
import type { Discount } from '@/api/model/discount.ts'

// Schedule dates are saved as `YYYY-MM-DD` (schedule-dates.ts) and must mean
// that calendar day in the terminal's local time zone, east or west of UTC.
const withTimeZone = (tz: string, fn: () => void) => {
  const previous = process.env.TZ
  process.env.TZ = tz
  try {
    fn()
  } finally {
    if (previous === undefined) delete process.env.TZ
    else process.env.TZ = previous
  }
}

const oneDayPromo = {
  id: 'discount:day',
  name: 'One day',
  application_mode: 'automatic',
  schedules: [{ start_date: '2026-06-15', end_date: '2026-06-15' }],
} as unknown as Discount

describe('discount schedule dates', () => {
  for (const tz of ['America/New_York', 'UTC', 'Asia/Karachi']) {
    it(`a one-day schedule covers exactly that local day (${tz})`, () => {
      withTimeZone(tz, () => {
        expect(isDiscountScheduleActive(oneDayPromo, new Date(2026, 5, 14, 22, 0))).toBe(false)
        expect(isDiscountScheduleActive(oneDayPromo, new Date(2026, 5, 15, 0, 0))).toBe(true)
        expect(isDiscountScheduleActive(oneDayPromo, new Date(2026, 5, 15, 12, 0))).toBe(true)
        expect(isDiscountScheduleActive(oneDayPromo, new Date(2026, 5, 15, 23, 59))).toBe(true)
        expect(isDiscountScheduleActive(oneDayPromo, new Date(2026, 5, 16, 0, 0))).toBe(false)
      })
    })
  }
})
