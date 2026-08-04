import { sendJson } from '../utils/http.js'

export function createHealthController(database, version) {
  return {
    get(context) {
      database.prepare('SELECT 1').get()
      return sendJson(context.response, 200, {
        status: 'ok',
        database: 'connected',
        version,
      })
    },
  }
}
