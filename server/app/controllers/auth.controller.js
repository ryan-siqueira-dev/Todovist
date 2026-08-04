import { clientIp } from '../middleware/security.middleware.js'
import { ApiError } from '../utils/api-error.js'
import { readJson, sendJson } from '../utils/http.js'
import { validateCredentials } from '../validation/auth.validation.js'

export function createAuthController({ authService, sessionService, rateLimiter, config }) {
  function enforceRateLimit(context, action) {
    const result = rateLimiter.consume(`${action}:${clientIp(context.request, config)}`)
    context.response.setHeader('RateLimit-Limit', config.authRateLimit)
    context.response.setHeader('RateLimit-Remaining', result.remaining)
    if (!result.allowed) {
      context.response.setHeader('Retry-After', result.retryAfterSeconds)
      throw new ApiError(429, 'Muitas tentativas. Aguarde antes de tentar novamente.', 'rate_limited')
    }
  }

  return {
    csrf(context) {
      return sendJson(context.response, 200, { token: sessionService.issueCsrf(context.request, context.response) })
    },

    async register(context) {
      enforceRateLimit(context, 'register')
      const credentials = validateCredentials(
        await readJson(context.request, config.requestBodyLimit),
        { registering: true },
      )
      const user = await authService.register(credentials, context.response)
      return sendJson(context.response, 201, { user })
    },

    async login(context) {
      enforceRateLimit(context, 'login')
      const credentials = validateCredentials(await readJson(context.request, config.requestBodyLimit))
      const user = await authService.login(credentials, context.response)
      return sendJson(context.response, 200, { user })
    },

    logout(context) {
      sessionService.clear(context.request, context.response)
      return sendJson(context.response, 200, { ok: true })
    },

    me(context) {
      const user = sessionService.currentUser(context.request)
      if (!user) throw new ApiError(401, 'Sessão não encontrada', 'session_not_found')
      return sendJson(context.response, 200, { user })
    },
  }
}
