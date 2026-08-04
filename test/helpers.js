import { mkdtempSync, rmSync } from 'node:fs'
import { request as httpRequest } from 'node:http'
import { join } from 'node:path'
import { tmpdir } from 'node:os'
import { createApplication } from '../server/app.js'
import { loadConfig } from '../server/config/index.js'

const APP_ORIGIN = 'http://todovist.test'

function updateCookies(jar, setCookieHeaders = []) {
  for (const header of setCookieHeaders) {
    const [pair] = header.split(';')
    const separator = pair.indexOf('=')
    const name = pair.slice(0, separator)
    const value = pair.slice(separator + 1)
    if (header.includes('Max-Age=0')) jar.delete(name)
    else jar.set(name, value)
  }
}

export async function createTestContext({
  authRateLimit = 20,
  requestBodyLimit = 1_048_576,
  allowRegistration,
} = {}) {
  const dataDir = mkdtempSync(join(tmpdir(), 'todovist-test-'))
  const config = loadConfig({
    env: {
      NODE_ENV: 'test',
      APP_URL: APP_ORIGIN,
      ...(allowRegistration === undefined ? {} : { ALLOW_REGISTRATION: String(allowRegistration) }),
    },
    dataDir,
    databasePath: join(dataDir, 'test.db'),
    authRateLimit,
    authRateWindowMs: 60_000,
    requestBodyLimit,
    logRequests: false,
  })
  const application = createApplication({ config, logger: { info() {}, error() {} } })
  await new Promise((resolve, reject) => {
    application.server.once('error', reject)
    application.server.listen(0, '127.0.0.1', resolve)
  })
  const address = application.server.address()

  function createClient() {
    const cookies = new Map()
    let csrfToken = ''

    async function request(path, {
      method = 'GET',
      body,
      rawBody,
      origin = APP_ORIGIN,
      host = 'todovist.test',
      includeCsrf = true,
      extraHeaders = {},
    } = {}) {
      const payload = rawBody ?? (body === undefined ? undefined : JSON.stringify(body))
      const headers = {
        Accept: 'application/json',
        Host: host,
        ...extraHeaders,
      }
      if (cookies.size > 0) {
        headers.Cookie = [...cookies].map(([name, value]) => `${name}=${value}`).join('; ')
      }
      if (!['GET', 'HEAD', 'OPTIONS'].includes(method)) {
        headers.Origin = origin
        headers['Content-Type'] = 'application/json'
        if (includeCsrf && csrfToken) headers['X-CSRF-Token'] = csrfToken
      }
      if (payload !== undefined) headers['Content-Length'] = Buffer.byteLength(payload)

      return new Promise((resolve, reject) => {
        const request = httpRequest({
          hostname: '127.0.0.1',
          port: address.port,
          path,
          method,
          headers,
        }, (response) => {
          const chunks = []
          response.on('data', (chunk) => chunks.push(chunk))
          response.on('end', () => {
            updateCookies(cookies, response.headers['set-cookie'])
            const text = Buffer.concat(chunks).toString('utf8')
            let responseBody = null
            try {
              responseBody = text ? JSON.parse(text) : null
            } catch {
              responseBody = text
            }
            resolve({ status: response.statusCode, body: responseBody, headers: response.headers })
          })
        })
        request.on('error', reject)
        if (payload !== undefined) request.write(payload)
        request.end()
      })
    }

    return {
      request,
      async csrf() {
        const response = await request('/api/auth/csrf')
        csrfToken = response.body.token
        return response
      },
      cookies,
    }
  }

  return {
    ...application,
    createClient,
    async cleanup() {
      await application.close()
      rmSync(dataDir, { recursive: true, force: true })
    },
  }
}

export async function register(client, email, name = 'Pessoa Teste') {
  await client.csrf()
  return client.request('/api/auth/register', {
    method: 'POST',
    body: { name, email, password: 'senha-segura-123' },
  })
}
