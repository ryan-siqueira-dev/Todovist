import { requireAdmin } from '../middleware/auth.middleware.js'

export function registerInstanceRoutes(router, controller, sessionService) {
  router.add('GET', '/api/instance', controller.public)
  router.add('GET', '/api/instance/settings', requireAdmin(sessionService, controller.settings))
  router.add('PUT', '/api/instance/settings', requireAdmin(sessionService, controller.update))
}
