import { ApiError } from '../utils/api-error.js'

export function requireUser(sessionService, handler) {
  return async (context) => {
    const user = sessionService.currentUser(context.request)
    if (!user) throw new ApiError(401, 'Faça login para continuar', 'authentication_required')
    return handler({ ...context, user })
  }
}

export function requireAdmin(sessionService, handler) {
  return requireUser(sessionService, (context) => {
    if (!context.user.isAdmin) {
      throw new ApiError(403, 'Acesso restrito ao administrador da instância', 'admin_required')
    }
    return handler(context)
  })
}
