import { ApiError } from '../utils/api-error.js'

export function expectObject(value) {
  if (!value || typeof value !== 'object' || Array.isArray(value)) {
    throw new ApiError(400, 'O corpo deve ser um objeto JSON', 'invalid_body')
  }
  return value
}

export function rejectUnknownFields(object, allowed) {
  const unknown = Object.keys(object).filter((key) => !allowed.includes(key))
  if (unknown.length > 0) {
    throw new ApiError(400, `Campo não permitido: ${unknown[0]}`, 'unknown_field')
  }
}

export function requiredString(object, field, { min = 0, max, label = field, trim = true } = {}) {
  if (typeof object[field] !== 'string') {
    throw new ApiError(400, `${label} deve ser um texto`, 'invalid_field')
  }
  const value = trim ? object[field].trim() : object[field]
  if (value.length < min || value.length > max) {
    throw new ApiError(400, `${label} deve ter entre ${min} e ${max} caracteres`, 'invalid_field')
  }
  return value
}

export function optionalString(object, field, { max, label = field } = {}) {
  if (object[field] === undefined) return ''
  if (typeof object[field] !== 'string') {
    throw new ApiError(400, `${label} deve ser um texto`, 'invalid_field')
  }
  const value = object[field].trim()
  if (value.length > max) {
    throw new ApiError(400, `${label} deve ter no máximo ${max} caracteres`, 'invalid_field')
  }
  return value
}
