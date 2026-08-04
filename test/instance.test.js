import assert from 'node:assert/strict'
import { after, describe, test } from 'node:test'
import { createTestContext, register } from './helpers.js'

describe('configuração da instância', () => {
  const contexts = []

  after(async () => {
    await Promise.all(contexts.map((context) => context.cleanup()))
  })

  async function context(options) {
    const created = await createTestContext(options)
    contexts.push(created)
    return created
  }

  test('permite bootstrap do primeiro administrador mesmo com cadastros desativados', async () => {
    const app = await context({ allowRegistration: false })
    const first = app.createClient()
    const firstRegistration = await register(first, 'admin-bootstrap@example.com')
    const second = app.createClient()
    const secondRegistration = await register(second, 'bloqueado@example.com')
    assert.equal(firstRegistration.status, 201)
    assert.equal(firstRegistration.body.user.isAdmin, true)
    assert.equal(secondRegistration.status, 403)
    assert.equal((await second.request('/api/instance')).body.instance.allowRegistration, false)
  })

  test('somente administrador altera as configurações essenciais', async () => {
    const app = await context()
    const admin = app.createClient()
    const member = app.createClient()
    await register(admin, 'admin-settings@example.com')
    await register(member, 'member-settings@example.com')

    assert.equal((await member.request('/api/instance/settings')).status, 403)
    const update = await admin.request('/api/instance/settings', {
      method: 'PUT', body: { name: 'Minha Instância', allowRegistration: false },
    })
    assert.equal(update.status, 200)
    assert.equal(update.body.instance.name, 'Minha Instância')
    assert.equal(update.body.instance.allowRegistration, false)
    assert.deepEqual((await admin.request('/api/instance')).body.instance, {
      name: 'Minha Instância', allowRegistration: false, version: '1.0.0',
    })
  })
})
