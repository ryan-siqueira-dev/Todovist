import { createServer } from 'node:http'
import { createAuthController } from './app/controllers/auth.controller.js'
import { createHealthController } from './app/controllers/health.controller.js'
import { createInstanceController } from './app/controllers/instance.controller.js'
import { createTodosController } from './app/controllers/todos.controller.js'
import { handleError } from './app/middleware/error.middleware.js'
import { applySecurityHeaders, verifyRequestSecurity } from './app/middleware/security.middleware.js'
import { createInstanceRepository } from './app/repositories/instance.repository.js'
import { createSessionRepository } from './app/repositories/session.repository.js'
import { createTodoRepository } from './app/repositories/todo.repository.js'
import { createUserRepository } from './app/repositories/user.repository.js'
import { createRouter } from './app/router.js'
import { registerAuthRoutes } from './app/routes/auth.routes.js'
import { registerHealthRoutes } from './app/routes/health.routes.js'
import { registerInstanceRoutes } from './app/routes/instance.routes.js'
import { registerTodoRoutes } from './app/routes/todos.routes.js'
import { createAuthService } from './app/services/auth.service.js'
import { createInstanceService } from './app/services/instance.service.js'
import { createSessionService } from './app/services/session.service.js'
import { createTodoService } from './app/services/todo.service.js'
import { serveFrontend } from './app/static.js'
import { createRateLimiter } from './app/utils/rate-limit.js'
import { loadConfig } from './config/index.js'
import { openDatabase } from './database/connection.js'

export function createApplication({ config = loadConfig(), logger = console } = {}) {
  const database = openDatabase(config, { logger })
  const sessionService = createSessionService(createSessionRepository(database), config)
  const userRepository = createUserRepository(database)
  const instanceService = createInstanceService(createInstanceRepository(database), config, userRepository)
  const todoService = createTodoService(createTodoRepository(database), config.version)
  const authService = createAuthService(userRepository, sessionService, instanceService)
  const rateLimiter = createRateLimiter({
    limit: config.authRateLimit,
    windowMs: config.authRateWindowMs,
  })

  const router = createRouter()
  registerHealthRoutes(router, createHealthController(database, config.version))
  registerAuthRoutes(router, createAuthController({
    authService, sessionService, rateLimiter, config,
  }))
  registerTodoRoutes(router, createTodosController({ todoService, config }), sessionService)
  registerInstanceRoutes(router, createInstanceController({ instanceService, config }), sessionService)

  sessionService.cleanupExpired()
  const cleanupTimer = setInterval(() => sessionService.cleanupExpired(), 60 * 60_000)
  cleanupTimer.unref()

  const server = createServer(async (request, response) => {
    const startedAt = performance.now()
    let pathname = '/'
    try {
      pathname = new URL(request.url ?? '/', config.appUrl).pathname
    } catch {
      // A URL será rejeitada pelo tratamento de erros logo abaixo.
    }
    applySecurityHeaders(response, config)
    response.on('finish', () => {
      if (config.logRequests) {
        logger.info?.(`${request.method} ${pathname} ${response.statusCode} ${Math.round(performance.now() - startedAt)}ms`)
      }
    })

    try {
      const context = {
        request,
        response,
        url: new URL(request.url ?? '/', config.appUrl),
        params: {},
      }
      verifyRequestSecurity(request, config, sessionService)
      if (context.url.pathname.startsWith('/api/')) {
        await router.dispatch(context)
      } else if (request.method === 'GET' || request.method === 'HEAD') {
        await serveFrontend(context, config.distDir)
      } else {
        await router.dispatch(context)
      }
    } catch (error) {
      handleError(error, response, logger)
    }
  })

  async function close() {
    clearInterval(cleanupTimer)
    if (server.listening) {
      await new Promise((resolveClose, rejectClose) => {
        server.close((error) => error ? rejectClose(error) : resolveClose())
      })
    }
    database.close()
  }

  return {
    server,
    database,
    config,
    services: { instanceService, sessionService, todoService },
    close,
  }
}
