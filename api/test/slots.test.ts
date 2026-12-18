import { describe, expect, it } from 'vitest'
import { isBookable, slotsForDay } from '../src/bookings/slots.js'

const now = new Date('2026-12-18T06:00:00Z') // Friday, 11:30 in India

describe('slots', () => {
  it('offers 14 half-hour slots on a weekday and none at the weekend', () => {
    const monday = slotsForDay('2026-12-21')
    expect(monday).toHaveLength(14)
    expect(monday[0].toISOString()).toBe('2026-12-21T04:30:00.000Z') // 10:00 in India
    expect(monday.at(-1)!.toISOString()).toBe('2026-12-21T11:00:00.000Z') // 16:30, ends at 17:00
    expect(slotsForDay('2026-12-19')).toEqual([])
    expect(slotsForDay('2026-12-20')).toEqual([])
  })

  it.each([
    ['a free weekday slot', '2026-12-21T04:30:00Z', true],
    ['the same time written with an offset', '2026-12-21T10:00:00+05:30', true],
    ['a later slot today', '2026-12-18T06:30:00Z', true],
    ['a slot that starts right now', '2026-12-18T06:00:00Z', false],
    ['a slot in the past', '2026-12-18T04:30:00Z', false],
    ['a time between two slots', '2026-12-21T04:45:00Z', false],
    ['a time outside opening hours', '2026-12-21T12:00:00Z', false],
    ['a weekend', '2026-12-19T04:30:00Z', false],
    ['more than 30 days ahead', '2027-01-20T04:30:00Z', false],
  ])('%s', (_, time, expected) => {
    expect(isBookable(new Date(time), now)).toBe(expected)
  })
})
