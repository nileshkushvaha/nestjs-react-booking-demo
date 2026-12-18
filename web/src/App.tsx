import { useEffect, useState } from 'react'
import { api, ApiError, messageOf, type User } from './api'
import AuthForm from './AuthForm'
import Bookings from './Bookings'

export default function App() {
  const [user, setUser] = useState<User | null>()
  const [error, setError] = useState('')

  useEffect(() => {
    api.me().then(setUser, (e) => {
      setUser(null)
      if (!(e instanceof ApiError && e.status === 401)) setError(messageOf(e))
    })
  }, [])

  async function signOut() {
    try {
      await api.logout()
      setUser(null)
      setError('')
    } catch (e) {
      setError(messageOf(e))
    }
  }

  return (
    <>
      <header>
        <strong>Book a call</strong>
        {user && (
          <span>
            {user.name} <button className="link" onClick={signOut}>Sign out</button>
          </span>
        )}
      </header>
      <main>
        {error && user && <p className="message error" role="alert">{error}</p>}
        {user === undefined && <p>Loading…</p>}
        {user === null && (
          <AuthForm
            notice={error}
            onDone={(signedIn) => {
              setError('')
              setUser(signedIn)
            }}
          />
        )}
        {user && (
          <Bookings
            onSignedOut={() => {
              setUser(null)
              setError('Your session has ended. Please sign in again.')
            }}
          />
        )}
      </main>
    </>
  )
}
