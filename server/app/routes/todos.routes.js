import { requireUser } from '../middleware/auth.middleware.js'

export function registerTodoRoutes(router, controller, sessionService) {
  router.add('GET', '/api/todos/export', requireUser(sessionService, controller.export))
  router.add('POST', '/api/todos/import', requireUser(sessionService, controller.import))
  router.add('GET', '/api/todos', requireUser(sessionService, controller.list))
  router.add('POST', '/api/todos', requireUser(sessionService, controller.create))
  router.add('PUT', '/api/todos/:id', requireUser(sessionService, controller.update))
  router.add('DELETE', '/api/todos/:id', requireUser(sessionService, controller.delete))
}
