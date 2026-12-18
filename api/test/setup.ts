import { execFileSync } from 'node:child_process'
import { rmSync } from 'node:fs'

/** A new, empty database for every run. */
export default function setup() {
  rmSync('test.db', { force: true })
  execFileSync('npx', ['prisma', 'migrate', 'deploy'], {
    env: { ...process.env, DATABASE_URL: 'file:./test.db' },
    stdio: 'pipe',
  })
  return () => rmSync('test.db', { force: true })
}
