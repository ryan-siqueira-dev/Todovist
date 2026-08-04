import { appendCookie, parseCookies, serializeCookie } from '../utils/cookies.js'
import { randomToken, tokenHash } from '../utils/crypto.js'

const SESSION_COOKIE = 'todovist_session'
const CSRF_COOKIE = 'todovist_csrf'

function publicUser(row) {
  return row ? {
    id: row.id,
    name: row.name,
    email: row.email,
    isAdmin: Boolean(row.is_admin ?? row.isAdmin),
  } : null
}

export function createSessionService(repository, config) {
  function sessionCookie(token, maxAge) {
    return serializeCookie(SESSION_COOKIE, token, {
      maxAge,
      httpOnly: true,
      sameSite: 'Lax',
      secure: config.isProduction,
    })
  }

  return {
    create(userId, response) {
      const token = randomToken()
      const createdAt = new Date()
      const expiresAt = new Date(createdAt.getTime() + config.sessionDays * 86_400_000)
      repository.create({
        tokenHash: tokenHash(token),
        userId,
        expiresAt: expiresAt.toISOString(),
        createdAt: createdAt.toISOString(),
      })
      appendCookie(response, sessionCookie(token, config.sessionDays * 86_400))
    },

    clear(request, response) {
      const token = parseCookies(request)[SESSION_COOKIE]
      if (token) repository.delete(tokenHash(token))
      appendCookie(response, sessionCookie('', 0))
    },

    currentUser(request) {
      const token = parseCookies(request)[SESSION_COOKIE]
      if (!token) return null
      return publicUser(repository.findUser(tokenHash(token), new Date().toISOString()))
    },

    issueCsrf(request, response) {
      const existing = parseCookies(request)[CSRF_COOKIE]
      const token = /^[A-Za-z0-9_-]{32,128}$/.test(existing ?? '') ? existing : randomToken()
      appendCookie(response, serializeCookie(CSRF_COOKIE, token, {
        maxAge: 86_400,
        httpOnly: true,
        sameSite: 'Strict',
        secure: config.isProduction,
      }))
      return token
    },

    csrfTokens(request) {
      return {
        cookie: parseCookies(request)[CSRF_COOKIE],
        header: request.headers['x-csrf-token'],
      }
    },

    cleanupExpired() {
      return repository.deleteExpired(new Date().toISOString())
    },
  }
}
