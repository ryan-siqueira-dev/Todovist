export function registerHealthRoutes(router, controller) {
  router.add('GET', '/api/health', controller.get)
}
