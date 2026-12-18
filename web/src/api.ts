export type User = { id: number; name: string; email: string }
export type Slot = { startsAt: string; status: 'free' | 'mine' | 'unavailable' }
export type Booking = { id: number; startsAt: string; note: string | null }

export class ApiError extends Error {
  constructor(
    readonly status: number,
    message: string
  ) {
    super(message)
  }
}

async function call<T>(method: string, path: string, body?: object): Promise<T> {
  const response = await fetch(`/api${path}`, {
    method,
    headers: body && { 'Content-Type': 'application/json' },
    body: body && JSON.stringify(body),
  }).catch(() => {
    throw new ApiError(0, 'Cannot reach the server. Check your connection and try again.')
  })
  if (response.status === 204) return undefined as T

  const data = await response.json().catch(() => null)
  if (response.ok) return data
  if (response.status === 429) throw new ApiError(429, 'Too many tries. Wait a minute and try again.')
  const message = response.status < 500 && data?.message
  throw new ApiError(response.status, message ? [message].flat().join('. ') : 'Something went wrong. Please try again.')
}

export const api = {
  me: () => call<User>('GET', '/auth/me'),
  login: (body: object) => call<User>('POST', '/auth/login', body),
  register: (body: object) => call<User>('POST', '/auth/register', body),
  logout: () => call<void>('POST', '/auth/logout'),
  slots: (date: string) => call<Slot[]>('GET', `/slots?date=${date}`),
  bookings: () => call<Booking[]>('GET', '/bookings'),
  book: (startsAt: string, note: string) => call<Booking>('POST', '/bookings', { startsAt, note }),
  cancel: (id: number) => call<void>('DELETE', `/bookings/${id}`),
}

export const messageOf = (error: unknown) => (error instanceof Error ? error.message : 'Something went wrong.')
