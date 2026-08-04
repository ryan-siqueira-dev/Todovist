import { createHash, randomBytes, scrypt as scryptCallback, timingSafeEqual } from 'node:crypto'
import { promisify } from 'node:util'

const scrypt = promisify(scryptCallback)

export async function hashPassword(password, salt = randomBytes(16).toString('hex')) {
  const hash = await scrypt(password, salt, 64)
  return { salt, hash: Buffer.from(hash).toString('hex') }
}

export async function passwordMatches(password, salt, storedHash) {
  const { hash } = await hashPassword(password, salt)
  const actual = Buffer.from(hash, 'hex')
  const expected = Buffer.from(storedHash, 'hex')
  return actual.length === expected.length && timingSafeEqual(actual, expected)
}

export function randomToken(bytes = 32) {
  return randomBytes(bytes).toString('base64url')
}

export function tokenHash(token) {
  return createHash('sha256').update(token).digest('hex')
}

export function safeTokenEqual(left, right) {
  const leftHash = Buffer.from(tokenHash(String(left ?? '')), 'hex')
  const rightHash = Buffer.from(tokenHash(String(right ?? '')), 'hex')
  return timingSafeEqual(leftHash, rightHash)
}
