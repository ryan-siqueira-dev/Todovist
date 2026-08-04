import { ApiError } from '../utils/api-error.js'
import { sendJson } from '../utils/http.js'

export function handleError(error, response, logger = console) {
  if (response.headersSent) {
    response.destroy()
    return
  }

  const known = error instanceof ApiError
  if (!known) logger.error?.('Erro interno não tratado', error)
  sendJson(response, known ? error.status : 500, {
    error: known ? error.message : 'Erro interno do servidor',
    code: known ? error.code : 'internal_error',
  })
}
