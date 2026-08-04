import assert from 'node:assert/strict'
import { after, describe, test } from 'node:test'
import { createTestContext, register } from './helpers.js'

describe('segurança e saúde', () => {
  const contexts = []

  after(async () => {
    await Promise.all(contexts.map((context) => context.cleanup()))
  })

  async function context(options) {
    const created = await createTestContext(options)
    contexts.push(created)
    return created
  }

  test('rejeita corpo acima do limite global', async () => {
    const app = await context({ requestBodyLimit: 1_024 })
    const client = app.createClient()
    await register(client, 'limite@example.com')
    const response = await client.request('/api/todos', {
      method: 'POST',
      rawBody: JSON.stringify({ title: 'x'.repeat(2_000) }),
    })
    assert.equal(response.status, 413)
    assert.equal(response.body.code, 'payload_too_large')
  })

  test('rejeita requisição de tarefas sem autenticação', async () => {
    const app = await context()
    const response = await app.createClient().request('/api/todos')
    assert.equal(response.status, 401)
    assert.equal(response.body.code, 'authentication_required')
  })

  test('limita tentativas de autenticação por endereço e operação', async () => {
    const app = await context({ authRateLimit: 2 })
    const client = app.createClient()
    await client.csrf()
    const attempt = () => client.request('/api/auth/login', {
      method: 'POST', body: { email: 'rate@example.com', password: 'senha-incorreta' },
    })
    assert.equal((await attempt()).status, 401)
    assert.equal((await attempt()).status, 401)
    const limited = await attempt()
    assert.equal(limited.status, 429)
    assert.ok(limited.headers['retry-after'])
  })

  test('rejeita requisição cross-site e token CSRF ausente', async () => {
    const app = await context()
    const client = app.createClient()
    await register(client, 'csrf@example.com')
    const crossSite = await client.request('/api/auth/logout', {
      method: 'POST', origin: 'https://evil.example',
    })
    const missingToken = await client.request('/api/auth/logout', {
      method: 'POST', includeCsrf: false,
    })
    assert.equal(crossSite.status, 403)
    assert.equal(crossSite.body.code, 'invalid_origin')
    assert.equal(missingToken.status, 403)
    assert.equal(missingToken.body.code, 'invalid_csrf')
  })

  test('rejeita Host não confiável', async () => {
    const app = await context()
    const response = await app.createClient().request('/api/health', { host: 'evil.example' })
    assert.equal(response.status, 400)
    assert.equal(response.body.code, 'untrusted_host')
  })

  test('health check confirma aplicação e banco sem expor detalhes', async () => {
    const app = await context()
    const response = await app.createClient().request('/api/health')
    assert.equal(response.status, 200)
    assert.deepEqual(response.body, {
      status: 'ok', database: 'connected', version: '1.0.0',
    })
    assert.match(response.headers['content-security-policy'], /default-src 'self'/)
  })
})
