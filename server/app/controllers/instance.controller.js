import { readJson, sendJson } from '../utils/http.js'
import { validateInstanceSettings } from '../validation/instance.validation.js'

export function createInstanceController({ instanceService, config }) {
  return {
    public(context) {
      return sendJson(context.response, 200, { instance: instanceService.getPublic() })
    },

    settings(context) {
      return sendJson(context.response, 200, { instance: instanceService.getSettings() })
    },

    async update(context) {
      const changes = validateInstanceSettings(await readJson(context.request, config.requestBodyLimit))
      return sendJson(context.response, 200, { instance: instanceService.update(changes) })
    },
  }
}
