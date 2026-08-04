import assert from 'node:assert/strict'
import { after, before, describe, test } from 'node:test'
import { createTestContext, register } from './helpers.js'

describe('autenticação', () => {
  let context

  before(async () => {
    context = await createTestContext()
  })

  after(async () => {
    await context.cleanup()
  })

  test('cadastro válido cria o primeiro usuário como administrador', async () => {
    const response = await register(context.createClient(), 'cadastro@example.com')
    assert.equal(response.status, 201)
    assert.equal(response.body.user.email, 'cadastro@example.com')
    assert.equal(response.body.user.isAdmin, true)
  })

  test('cadastro com e-mail duplicado é rejeitado sem expor a conta', async () => {
    const client = context.createClient()
    await register(client, 'duplicado@example.com')
    const response = await client.request('/api/auth/register', {
      method: 'POST',
      body: { name: 'Outra Pessoa', email: 'duplicado@example.com', password: 'outra-senha-segura' },
    })
    assert.equal(response.status, 409)
    assert.equal(response.body.code, 'account_conflict')
    assert.doesNotMatch(response.body.error, /e-mail.*cadastrado/i)
  })

  test('login válido cria uma nova sessão', async () => {
    const account = context.createClient()
    await register(account, 'login@example.com')
    const client = context.createClient()
    await client.csrf()
    const response = await client.request('/api/auth/login', {
      method: 'POST',
      body: { email: 'login@example.com', password: 'senha-segura-123' },
    })
    assert.equal(response.status, 200)
    assert.equal(response.body.user.email, 'login@example.com')
    assert.equal((await client.request('/api/auth/me')).status, 200)
  })

  test('login inválido usa mensagem genérica', async () => {
    const client = context.createClient()
    await client.csrf()
    const response = await client.request('/api/auth/login', {
      method: 'POST',
      body: { email: 'inexistente@example.com', password: 'senha-incorreta' },
    })
    assert.equal(response.status, 401)
    assert.equal(response.body.error, 'E-mail ou senha incorretos')
  })

  test('logout remove a sessão', async () => {
    const client = context.createClient()
    await register(client, 'logout@example.com')
    assert.equal((await client.request('/api/auth/logout', { method: 'POST' })).status, 200)
    assert.equal((await client.request('/api/auth/me')).status, 401)
  })

  test('sessão ausente é rejeitada', async () => {
    const response = await context.createClient().request('/api/auth/me')
    assert.equal(response.status, 401)
    assert.equal(response.body.code, 'session_not_found')
  })

  test('sessão expirada é rejeitada', async () => {
    const client = context.createClient()
    const registration = await register(client, 'expirada@example.com')
    context.database.prepare('UPDATE sessions SET expires_at = ? WHERE user_id = ?').run(
      '2000-01-01T00:00:00.000Z', registration.body.user.id,
    )
    assert.equal((await client.request('/api/auth/me')).status, 401)
  })
})
