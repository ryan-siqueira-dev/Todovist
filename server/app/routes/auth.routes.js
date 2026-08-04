export function registerAuthRoutes(router, controller) {
  router.add('GET', '/api/auth/csrf', controller.csrf)
  router.add('POST', '/api/auth/register', controller.register)
  router.add('POST', '/api/auth/login', controller.login)
  router.add('POST', '/api/auth/logout', controller.logout)
  router.add('GET', '/api/auth/me', controller.me)
}
