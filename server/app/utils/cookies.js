export function parseCookies(request) {
  const cookies = {}
  for (const part of (request.headers.cookie ?? '').split(';')) {
    const separator = part.indexOf('=')
    if (separator < 1) continue
    const key = part.slice(0, separator).trim()
    try {
      cookies[key] = decodeURIComponent(part.slice(separator + 1).trim())
    } catch {
      cookies[key] = ''
    }
  }
  return cookies
}

export function serializeCookie(name, value, {
  maxAge,
  httpOnly = true,
  sameSite = 'Lax',
  secure = false,
} = {}) {
  const attributes = [
    `${name}=${encodeURIComponent(value)}`,
    'Path=/',
    `SameSite=${sameSite}`,
  ]
  if (httpOnly) attributes.push('HttpOnly')
  if (secure) attributes.push('Secure')
  if (maxAge !== undefined) attributes.push(`Max-Age=${Math.max(0, Math.floor(maxAge))}`)
  if (maxAge === 0) attributes.push('Expires=Thu, 01 Jan 1970 00:00:00 GMT')
  return attributes.join('; ')
}

export function appendCookie(response, cookie) {
  const current = response.getHeader('Set-Cookie')
  const cookies = current ? (Array.isArray(current) ? current : [String(current)]) : []
  response.setHeader('Set-Cookie', [...cookies, cookie])
}
