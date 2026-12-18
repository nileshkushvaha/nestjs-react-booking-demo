import { useState, type FormEvent } from 'react'
import { api, messageOf, type User } from './api'

type Props = { notice: string; onDone: (user: User) => void }

export default function AuthForm({ notice, onDone }: Props) {
  const [isNew, setIsNew] = useState(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState(notice)

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const values = Object.fromEntries(new FormData(event.currentTarget))
    setBusy(true)
    setError('')
    try {
      onDone(await (isNew ? api.register(values) : api.login(values)))
    } catch (e) {
      setError(messageOf(e))
      setBusy(false)
    }
  }

  return (
    <form className="card narrow" onSubmit={submit}>
      <h1>{isNew ? 'Create an account' : 'Sign in'}</h1>
      {isNew && (
        <label>
          Name
          <input name="name" autoComplete="name" required minLength={2} maxLength={80} />
        </label>
      )}
      <label>
        Email
        <input name="email" type="email" autoComplete="email" required maxLength={254} />
      </label>
      <label>
        Password
        <input
          name="password"
          type="password"
          autoComplete={isNew ? 'new-password' : 'current-password'}
          required
          minLength={10}
          maxLength={128}
          aria-describedby={isNew ? 'password-hint' : undefined}
        />
      </label>
      {isNew && <small id="password-hint">At least 10 characters.</small>}
      {error && <p className="message error" role="alert">{error}</p>}
      <button disabled={busy}>{busy ? 'Please wait…' : isNew ? 'Create account' : 'Sign in'}</button>
      <button
        type="button"
        className="link"
        onClick={() => {
          setIsNew(!isNew)
          setError('')
        }}
      >
        {isNew ? 'I already have an account' : 'I am new here'}
      </button>
    </form>
  )
}
