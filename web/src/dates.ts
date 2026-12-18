// Every time on screen is India time, whatever the visitor's own time zone is.
const format = (options: Intl.DateTimeFormatOptions) => {
  const formatter = new Intl.DateTimeFormat('en-IN', { timeZone: 'Asia/Kolkata', ...options })
  return (date: string | Date) => formatter.format(new Date(date))
}

export const time = format({ hour: 'numeric', minute: '2-digit' })
export const dayAndTime = format({ weekday: 'short', day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' })
export const dayLabel = format({ weekday: 'short', day: 'numeric', month: 'short' })
const weekday = format({ weekday: 'short' })

/** "2026-12-21" for a moment, in India. */
const isoDay = (date: Date) => new Date(date.getTime() + 5.5 * 60 * 60 * 1000).toISOString().slice(0, 10)

/** The next weekdays, starting today. */
export function nextWorkdays(count: number, from = new Date()) {
  const days: { value: string; label: string }[] = []
  for (let i = 0; days.length < count; i++) {
    const date = new Date(from.getTime() + i * 24 * 60 * 60 * 1000)
    if (!['Sat', 'Sun'].includes(weekday(date))) days.push({ value: isoDay(date), label: dayLabel(date) })
  }
  return days
}
