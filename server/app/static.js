import { readFile, stat } from 'node:fs/promises'
import { extname, join, resolve } from 'node:path'
import { ApiError } from './utils/api-error.js'

const mimeTypes = {
  '.css': 'text/css; charset=utf-8',
  '.html': 'text/html; charset=utf-8',
  '.ico': 'image/x-icon',
  '.js': 'text/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.png': 'image/png',
  '.svg': 'image/svg+xml',
  '.webp': 'image/webp',
}

async function isFile(path) {
  try {
    return (await stat(path)).isFile()
  } catch {
    return false
  }
}

export async function serveFrontend(context, distDir) {
  if (!await isFile(join(distDir, 'index.html'))) {
    throw new ApiError(404, 'Frontend não compilado. Execute npm run build.', 'frontend_not_built')
  }

  const requested = context.url.pathname === '/' ? 'index.html' : context.url.pathname.slice(1)
  const candidate = resolve(distDir, requested)
  const safeCandidate = candidate.startsWith(`${distDir}/`) && await isFile(candidate)
    ? candidate
    : join(distDir, 'index.html')
  const body = await readFile(safeCandidate)

  context.response.setHeader('Content-Type', mimeTypes[extname(safeCandidate)] ?? 'application/octet-stream')
  context.response.setHeader(
    'Cache-Control',
    safeCandidate.endsWith('index.html') ? 'no-cache' : 'public, max-age=31536000, immutable',
  )
  context.response.writeHead(200)
  context.response.end(context.request.method === 'HEAD' ? undefined : body)
}
