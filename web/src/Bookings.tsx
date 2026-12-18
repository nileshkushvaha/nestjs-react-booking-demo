import { useEffect, useState, type FormEvent } from 'react'
import { api, ApiError, messageOf, type Booking, type Slot } from './api'
import { dayAndTime, nextWorkdays, time } from './dates'

export default function Bookings({ onSignedOut }: { onSignedOut: () => void }) {
  const [days] = useState(() => nextWorkdays(10))
  const [day, setDay] = useState(days[0].value)
  const [slots, setSlots] = useState<Slot[]>()
  const [bookings, setBookings] = useState<Booking[]>()
  const [chosen, setChosen] = useState<string>()
  const [busy, setBusy] = useState(false)
  const [message, setMessage] = useState<{ text: string; error?: boolean }>()
  const [version, setVersion] = useState(0)

  function fail(error: unknown) {
    if (error instanceof ApiError && error.status === 401) onSignedOut()
    else setMessage({ text: messageOf(error), error: true })
  }

  useEffect(() => {
    // Ignore an answer that arrives after another day was chosen.
    let current = true
    Promise.all([api.slots(day), api.bookings()]).then(
      ([newSlots, newBookings]) => {
        if (!current) return
        setSlots(newSlots)
        setBookings(newBookings)
      },
      (error) => current && fail(error)
    )
    return () => {
      current = false
    }
    // Load again for a new day or after a change, not on every render.
    // oxlint-disable-next-line react-hooks/exhaustive-deps
  }, [day, version])

  async function run(action: () => Promise<unknown>, done: string) {
    setBusy(true)
    setMessage(undefined)
    try {
      await action()
      setMessage({ text: done })
    } catch (error) {
      fail(error)
    }
    setChosen(undefined)
    setBusy(false)
    setVersion((v) => v + 1) // After a failure too: the time may have just been taken.
  }

  function book(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!chosen) return
    const note = String(new FormData(event.currentTarget).get('note'))
    void run(() => api.book(chosen, note), `Booked: ${dayAndTime(chosen)}`)
  }

  return (
    <div className="columns">
      <section className="card">
        <h1>Choose a time</h1>
        <p className="muted">30 minutes, Monday to Friday, India time (IST).</p>
        <fieldset className="days">
          <legend>Day</legend>
          {days.map(({ value, label }) => (
            <label key={value}>
              <input
                type="radio"
                name="day"
                checked={day === value}
                onChange={() => {
                  setDay(value)
                  setSlots(undefined)
                  setChosen(undefined)
                  setMessage(undefined)
                }}
              />
              {label}
            </label>
          ))}
        </fieldset>

        <div role="status">
          {message && !message.error && <p className="message">{message.text}</p>}
        </div>
        {message?.error && <p className="message error" role="alert">{message.text}</p>}

        {slots ? (
          <div className="slots" role="group" aria-label="Times">
            {slots.map(({ startsAt, status }) => (
              <button
                key={startsAt}
                className={`slot ${status}`}
                disabled={status !== 'free' || busy}
                aria-pressed={chosen === startsAt}
                onClick={() => setChosen(startsAt)}
              >
                {time(startsAt)}
                {status === 'mine' && <small>Yours</small>}
              </button>
            ))}
          </div>
        ) : (
          !message?.error && <p>Loading…</p>
        )}
        {slots?.every((slot) => slot.status !== 'free') && <p>No free times left on this day.</p>}

        {chosen && (
          <form onSubmit={book}>
            <label>
              What is it about? (optional)
              <input name="note" maxLength={300} />
            </label>
            <button disabled={busy}>Book {dayAndTime(chosen)}</button>
          </form>
        )}
      </section>

      <section className="card">
        <h2>Your bookings</h2>
        {bookings?.length === 0 && <p className="muted">Nothing booked yet.</p>}
        <ul>
          {bookings?.map(({ id, startsAt, note }) => (
            <li key={id}>
              <span>
                <strong>{dayAndTime(startsAt)}</strong>
                {note && <small>{note}</small>}
              </span>
              <button
                className="link"
                disabled={busy}
                aria-label={`Cancel ${dayAndTime(startsAt)}`}
                onClick={() => run(() => api.cancel(id), `Cancelled: ${dayAndTime(startsAt)}`)}
              >
                Cancel
              </button>
            </li>
          ))}
        </ul>
      </section>
    </div>
  )
}
