import assert from 'node:assert/strict'
import { after, before, describe, test } from 'node:test'
import { createTestContext, register } from './helpers.js'

const todoInput = {
  title: 'Preparar backup',
  description: 'Copiar o banco SQLite',
  completed: false,
  priority: 'high',
  dueDate: '2026-08-10',
  category: 'Servidor',
}

describe('tarefas', () => {
  let context

  before(async () => {
    context = await createTestContext()
  })

  after(async () => {
    await context.cleanup()
  })

  async function authenticatedClient(email) {
    const client = context.createClient()
    await register(client, email)
    return client
  }

  test('cria tarefa com ID e datas gerados no servidor', async () => {
    const client = await authenticatedClient('criar@example.com')
    const response = await client.request('/api/todos', { method: 'POST', body: todoInput })
    assert.equal(response.status, 201)
    assert.match(response.body.todo.id, /^[0-9a-f-]{36}$/)
    assert.match(response.body.todo.createdAt, /^\d{4}-\d{2}-\d{2}T/)
  })

  test('busca a lista de tarefas do usuário', async () => {
    const client = await authenticatedClient('listar@example.com')
    await client.request('/api/todos', { method: 'POST', body: todoInput })
    const response = await client.request('/api/todos')
    assert.equal(response.status, 200)
    assert.equal(response.body.todos.length, 1)
    assert.equal(response.body.todos[0].title, todoInput.title)
  })

  test('atualiza uma tarefa', async () => {
    const client = await authenticatedClient('atualizar@example.com')
    const created = await client.request('/api/todos', { method: 'POST', body: todoInput })
    const response = await client.request(`/api/todos/${created.body.todo.id}`, {
      method: 'PUT', body: { ...todoInput, title: 'Backup concluído' },
    })
    assert.equal(response.status, 200)
    assert.equal(response.body.todo.title, 'Backup concluído')
    assert.equal(response.body.todo.createdAt, created.body.todo.createdAt)
  })

  test('conclui uma tarefa', async () => {
    const client = await authenticatedClient('concluir@example.com')
    const created = await client.request('/api/todos', { method: 'POST', body: todoInput })
    const response = await client.request(`/api/todos/${created.body.todo.id}`, {
      method: 'PUT', body: { ...todoInput, completed: true },
    })
    assert.equal(response.status, 200)
    assert.equal(response.body.todo.completed, true)
  })

  test('exclui uma tarefa', async () => {
    const client = await authenticatedClient('excluir@example.com')
    const created = await client.request('/api/todos', { method: 'POST', body: todoInput })
    const response = await client.request(`/api/todos/${created.body.todo.id}`, { method: 'DELETE' })
    assert.equal(response.status, 200)
    assert.equal((await client.request('/api/todos')).body.todos.length, 0)
  })

  test('rejeita campos inválidos e metadados controlados pelo servidor', async () => {
    const client = await authenticatedClient('validacao@example.com')
    const unknown = await client.request('/api/todos', {
      method: 'POST', body: { ...todoInput, createdAt: '1999-01-01T00:00:00.000Z' },
    })
    const invalidDate = await client.request('/api/todos', {
      method: 'POST', body: { ...todoInput, dueDate: '2026-02-31' },
    })
    assert.equal(unknown.status, 400)
    assert.equal(unknown.body.code, 'unknown_field')
    assert.equal(invalidDate.status, 400)
  })

  test('impede acesso a tarefas de outro usuário', async () => {
    const owner = await authenticatedClient('dono@example.com')
    const other = await authenticatedClient('outro@example.com')
    const created = await owner.request('/api/todos', { method: 'POST', body: todoInput })
    const update = await other.request(`/api/todos/${created.body.todo.id}`, {
      method: 'PUT', body: { ...todoInput, title: 'Tentativa' },
    })
    const deletion = await other.request(`/api/todos/${created.body.todo.id}`, { method: 'DELETE' })
    assert.equal(update.status, 404)
    assert.equal(deletion.status, 404)
    assert.equal((await owner.request('/api/todos')).body.todos.length, 1)
  })

  test('exporta e importa tarefas em JSON', async () => {
    const client = await authenticatedClient('portabilidade@example.com')
    await client.request('/api/todos', { method: 'POST', body: todoInput })
    const exported = await client.request('/api/todos/export')
    const imported = await client.request('/api/todos/import', {
      method: 'POST', body: exported.body,
    })
    assert.equal(exported.status, 200)
    assert.equal(exported.body.version, 1)
    assert.equal(imported.status, 201)
    assert.equal(imported.body.imported, 1)
    assert.equal((await client.request('/api/todos')).body.todos.length, 2)
  })
})
