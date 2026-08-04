import { ApiError } from './api-error.js'

export const JSON_HEADERS = { 'Content-Type': 'application/json; charset=utf-8' }

export function sendJson(response, status, data) {
  response.writeHead(status, JSON_HEADERS)
  response.end(JSON.stringify(data))
}

export function sendEmpty(response, status = 204) {
  response.writeHead(status)
  response.end()
}

export async function readJson(request, limit) {
  const contentType = request.headers['content-type'] ?? ''
  if (!contentType.toLowerCase().startsWith('application/json')) {
    throw new ApiError(415, 'Use Content-Type application/json', 'unsupported_media_type')
  }

  const contentLength = Number(request.headers['content-length'] ?? 0)
  if (Number.isFinite(contentLength) && contentLength > limit) {
    request.resume()
    throw new ApiError(413, 'Requisição muito grande', 'payload_too_large')
  }

  const chunks = []
  let size = 0
  for await (const chunk of request) {
    size += chunk.length
    if (size > limit) {
      request.resume()
      throw new ApiError(413, 'Requisição muito grande', 'payload_too_large')
    }
    chunks.push(chunk)
  }

  try {
    return JSON.parse(Buffer.concat(chunks).toString('utf8') || '{}')
  } catch {
    throw new ApiError(400, 'JSON inválido', 'invalid_json')
  }
}
