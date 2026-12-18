import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, expect, it, vi } from 'vitest'
import App from './App'
import { nextWorkdays } from './dates'

const slot = '2026-12-21T04:30:00.000Z' // 10:00 in India
const user = { id: 1, name: 'Asha', email: 'a@example.com' }

/** Answers each "METHOD /path" with [status, body]. */
function server(answers: Record<string, [number, unknown]>) {
  vi.stubGlobal(
    'fetch',
    vi.fn(async (url: string, { method }: RequestInit) => {
      const [status, body] = answers[`${method} ${url.split('?')[0]}`]
      return new Response(status === 204 ? null : JSON.stringify(body), { status })
    })
  )
  return answers
}

afterEach(() => {
  cleanup()
  vi.unstubAllGlobals()
})

it('asks a visitor to sign in, and shows why it failed', async () => {
  server({
    'GET /api/auth/me': [401, { message: 'Please sign in' }],
    'POST /api/auth/login': [401, { message: 'Wrong email or password' }],
  })
  render(<App />)
  fireEvent.submit((await screen.findByRole('button', { name: 'Sign in' })).closest('form')!)
  expect((await screen.findByRole('alert')).textContent).toBe('Wrong email or password')
})

it('tells you when someone else was faster, and shows the time as taken', async () => {
  const answers = server({
    'GET /api/auth/me': [200, user],
    'GET /api/slots': [200, [{ startsAt: slot, status: 'free' }]],
    'GET /api/bookings': [200, []],
    'POST /api/bookings': [409, { message: 'Someone just booked this time. Please choose another.' }],
  })
  render(<App />)
  fireEvent.click(await screen.findByRole('button', { name: /^10:00/ }))
  answers['GET /api/slots'] = [200, [{ startsAt: slot, status: 'unavailable' }]]
  fireEvent.click(screen.getByRole('button', { name: /^Book/ }))

  expect((await screen.findByRole('alert')).textContent).toContain('Someone just booked this time')
  await screen.findByText('No free times left on this day.')
  expect(screen.getByRole<HTMLButtonElement>('button', { name: /^10:00/ }).disabled).toBe(true)
})

it('goes back to the sign-in form when the session ends', async () => {
  server({
    'GET /api/auth/me': [200, user],
    'GET /api/slots': [401, {}],
    'GET /api/bookings': [401, {}],
  })
  render(<App />)
  await screen.findByRole('button', { name: 'Sign in' })
  expect(screen.getByRole('alert').textContent).toContain('session has ended')
})

it('lists weekdays by the calendar in India', () => {
  // Friday 20:00 UTC is already Saturday in India.
  const days = nextWorkdays(2, new Date('2026-12-18T20:00:00Z'))
  expect(days.map((day) => day.value)).toEqual(['2026-12-21', '2026-12-22'])
})

it('skips today once its last time has started', () => {
  // Friday 16:29 and 16:30 in India.
  expect(nextWorkdays(1, new Date('2026-12-18T10:59:00Z'))[0].value).toBe('2026-12-18')
  expect(nextWorkdays(1, new Date('2026-12-18T11:00:00Z'))[0].value).toBe('2026-12-21')
})

it('loads the times of the day you pick', async () => {
  server({
    'GET /api/auth/me': [200, user],
    'GET /api/slots': [200, [{ startsAt: slot, status: 'free' }]],
    'GET /api/bookings': [200, []],
  })
  render(<App />)
  const day = nextWorkdays(2)[1]
  fireEvent.click(await screen.findByRole('radio', { name: day.label }))
  await screen.findByRole('button', { name: /^10:00/ })
  expect(vi.mocked(fetch).mock.calls.some(([url]) => url === `/api/slots?date=${day.value}`)).toBe(true)
})
