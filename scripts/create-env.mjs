// Writes api/.env with a random secret on first setup, and never replaces an existing file.
import { randomBytes } from 'node:crypto'
import { existsSync, writeFileSync } from 'node:fs'

const file = new URL('../api/.env', import.meta.url)
if (!existsSync(file)) {
  writeFileSync(file, `DATABASE_URL=file:./dev.db\nJWT_SECRET=${randomBytes(32).toString('hex')}\n`, { mode: 0o600 })
}
