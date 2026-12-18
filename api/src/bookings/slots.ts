// Opening hours: Monday to Friday, 10:00 to 17:00 India time, in 30-minute slots.
// India has no daylight saving, so a fixed offset is enough.
// shortcut: one fixed time zone, use a time zone library when opening hours need another one.
const OFFSET = '+05:30'
const OFFSET_MS = 5.5 * 60 * 60 * 1000
const SLOT_MS = 30 * 60 * 1000
const SLOTS_PER_DAY = 14
const DAYS_AHEAD = 30

/** Every slot of a day ("2026-12-21", India time). Empty at weekends. */
export function slotsForDay(day: string): Date[] {
  const weekday = new Date(`${day}T00:00:00Z`).getUTCDay()
  if (weekday === 0 || weekday === 6) return []
  const opening = Date.parse(`${day}T10:00:00${OFFSET}`)
  return Array.from({ length: SLOTS_PER_DAY }, (_, i) => new Date(opening + i * SLOT_MS))
}

/** Still ahead of us, and not too far ahead. */
export function isOpen(slot: Date, now = new Date()) {
  const wait = slot.getTime() - now.getTime()
  return wait > 0 && wait <= DAYS_AHEAD * 24 * 60 * 60 * 1000
}

/** A real slot that can still be booked. The browser sends the time, so it is never trusted. */
export function isBookable(time: Date, now = new Date()) {
  const day = new Date(time.getTime() + OFFSET_MS).toISOString().slice(0, 10)
  return isOpen(time, now) && slotsForDay(day).some((slot) => slot.getTime() === time.getTime())
}
