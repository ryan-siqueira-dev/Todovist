import { ApiError } from '../utils/api-error.js'
import { expectObject, rejectUnknownFields, requiredString } from './common.js'

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

export function normalizeEmail(value) {
  return String(value ?? '').trim().toLowerCase()
}

export function validateCredentials(body, { registering = false } = {}) {
  const object = expectObject(body)
  rejectUnknownFields(object, registering ? ['name', 'email', 'password'] : ['email', 'password'])

  const name = registering
    ? requiredString(object, 'name', { min: 2, max: 80, label: 'Nome' })
    : ''
  const email = normalizeEmail(object.email)
  const password = requiredString(object, 'password', {
    min: 8, max: 128, label: 'Senha', trim: false,
  })

  if (typeof object.email !== 'string' || email.length > 254 || !EMAIL_PATTERN.test(email)) {
    throw new ApiError(400, 'Informe um e-mail válido', 'invalid_email')
  }
  if (Buffer.byteLength(password, 'utf8') > 256) {
    throw new ApiError(400, 'Senha muito longa', 'invalid_password')
  }

  return { name, email, password }
}
