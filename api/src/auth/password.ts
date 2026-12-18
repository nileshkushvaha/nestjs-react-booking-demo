import { randomBytes, scrypt, timingSafeEqual } from 'node:crypto'

// OWASP's recommended scrypt settings. One hash needs about 128 MB of memory.
const OPTIONS = { N: 2 ** 17, r: 8, p: 1, maxmem: 192 * 1024 * 1024 }
const KEY_LENGTH = 32

const derive = (password: string, salt: Buffer) =>
  new Promise<Buffer>((resolve, reject) =>
    scrypt(password, salt, KEY_LENGTH, OPTIONS, (error, key) => (error ? reject(error) : resolve(key)))
  )

export async function hashPassword(password: string) {
  const salt = randomBytes(16)
  return `${salt.toString('hex')}:${(await derive(password, salt)).toString('hex')}`
}

/**
 * Compares a password with a stored hash. Without a hash (unknown email) it does the same
 * work and fails, so the response time does not show which emails have an account.
 */
export async function verifyPassword(password: string, stored?: string) {
  const [salt, key] = (stored ?? `${'0'.repeat(32)}:${'0'.repeat(KEY_LENGTH * 2)}`).split(':')
  const matches = timingSafeEqual(await derive(password, Buffer.from(salt, 'hex')), Buffer.from(key, 'hex'))
  return matches && stored !== undefined
}
