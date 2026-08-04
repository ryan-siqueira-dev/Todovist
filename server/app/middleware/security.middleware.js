import { ApiError } from '../utils/api-error.js'
import { safeTokenEqual } from '../utils/crypto.js'

const SAFE_METHODS = new Set(['GET', 'HEAD', 'OPTIONS'])

function firstHeader(value) {
  return String(value ?? '').split(',')[0].trim()
}

function effectiveHost(request, config) {
  const value = config.trustProxy
    ? request.headers['x-forwarded-host'] || request.headers.host
    : request.headers.host
  return firstHeader(value).toLowerCase()
}

export function clientIp(request, config) {
  if (config.trustProxy) {
    const forwarded = firstHeader(request.headers['x-forwarded-for'])
    if (forwarded) return forwarded
  }
  return request.socket.remoteAddress ?? 'unknown'
}

export function applySecurityHeaders(response, config) {
  response.setHeader('Content-Security-Policy', [
    "default-src 'self'",
    "base-uri 'self'",
    "connect-src 'self'",
    "font-src 'self'",
    "form-action 'self'",
    "frame-ancestors 'none'",
    "img-src 'self' data:",
    "object-src 'none'",
    "script-src 'self'",
    "style-src 'self' 'unsafe-inline'",
  ].join('; '))
  response.setHeader('Cross-Origin-Opener-Policy', 'same-origin')
  response.setHeader('Cross-Origin-Resource-Policy', 'same-origin')
  response.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin')
  response.setHeader('Permissions-Policy', 'camera=(), geolocation=(), microphone=()')
  response.setHeader('X-Content-Type-Options', 'nosniff')
  response.setHeader('X-Frame-Options', 'DENY')
  if (config.isProduction && config.appUrl.protocol === 'https:') {
    response.setHeader('Strict-Transport-Security', 'max-age=31536000; includeSubDomains')
  }
}

export function verifyRequestSecurity(request, config, sessionService) {
  const host = effectiveHost(request, config)
  if (!host || !config.trustedHosts.has(host)) {
    throw new ApiError(400, 'Host da requisição não permitido', 'untrusted_host')
  }

  if (SAFE_METHODS.has(request.method ?? 'GET')) return
  if (request.headers['sec-fetch-site'] === 'cross-site') {
    throw new ApiError(403, 'Origem da requisição não permitida', 'cross_site_request')
  }

  let source = request.headers.origin
  if (!source && request.headers.referer) {
    try {
      source = new URL(request.headers.referer).origin
    } catch {
      source = ''
    }
  }
  if (!source || !config.allowedOrigins.has(source)) {
    throw new ApiError(403, 'Origem da requisição não permitida', 'invalid_origin')
  }

  const csrf = sessionService.csrfTokens(request)
  if (typeof csrf.header !== 'string' || !csrf.cookie || !safeTokenEqual(csrf.header, csrf.cookie)) {
    throw new ApiError(403, 'Token CSRF inválido ou ausente', 'invalid_csrf')
  }
}
