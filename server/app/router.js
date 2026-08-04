import { ApiError } from './utils/api-error.js'

function compilePath(path) {
  const names = []
  const pattern = path
    .split('/')
    .map((part) => {
      if (!part.startsWith(':')) return part.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
      names.push(part.slice(1))
      return '([^/]+)'
    })
    .join('/')

  return { names, regex: new RegExp(`^${pattern}$`) }
}

export function createRouter() {
  const routes = []

  function add(method, path, handler) {
    routes.push({ method, handler, ...compilePath(path) })
  }

  async function dispatch(context) {
    const pathMatches = []
    for (const route of routes) {
      const match = context.url.pathname.match(route.regex)
      if (!match) continue
      pathMatches.push(route)
      if (route.method !== context.request.method) continue

      try {
        context.params = Object.fromEntries(
          route.names.map((name, index) => [name, decodeURIComponent(match[index + 1])]),
        )
      } catch {
        throw new ApiError(400, 'Parâmetro de rota inválido', 'invalid_path')
      }
      return route.handler(context)
    }

    if (pathMatches.length > 0) {
      context.response.setHeader('Allow', pathMatches.map(({ method }) => method).join(', '))
      throw new ApiError(405, 'Método não permitido', 'method_not_allowed')
    }
    throw new ApiError(404, 'Rota não encontrada', 'not_found')
  }

  return { add, dispatch }
}
