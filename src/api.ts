import type { InstanceInfo, InstanceSettings, Todo, TodoExport, TodoInput, User } from './types'

interface ApiErrorBody {
  error?: string
  code?: string
}

export class ApiError extends Error {
  status: number
  code?: string

  constructor(message: string, status: number, code?: string) {
    super(message)
    this.name = 'ApiError'
    this.status = status
    this.code = code
  }
}

let csrfToken = ''
let csrfRequest: Promise<string> | null = null

async function refreshCsrf(): Promise<string> {
  csrfRequest ??= fetch('/api/auth/csrf', {
    credentials: 'same-origin',
    headers: { Accept: 'application/json' },
  }).then(async (response) => {
    if (!response.ok) throw new ApiError('Não foi possível iniciar uma sessão segura', response.status)
    const body = await response.json() as { token: string }
    csrfToken = body.token
    return csrfToken
  }).finally(() => {
    csrfRequest = null
  })
  return csrfRequest
}

async function request<T>(path: string, options: RequestInit = {}, retryCsrf = true): Promise<T> {
  const method = options.method?.toUpperCase() ?? 'GET'
  const mutating = !['GET', 'HEAD', 'OPTIONS'].includes(method)
  if (mutating && !csrfToken) await refreshCsrf()

  const response = await fetch(path, {
    credentials: 'same-origin',
    ...options,
    headers: {
      Accept: 'application/json',
      ...(options.body ? { 'Content-Type': 'application/json' } : {}),
      ...(mutating ? { 'X-CSRF-Token': csrfToken } : {}),
      ...options.headers,
    },
  })

  if (!response.ok) {
    const body = await response.json().catch(() => ({})) as ApiErrorBody
    if (mutating && retryCsrf && body.code === 'invalid_csrf') {
      csrfToken = ''
      await refreshCsrf()
      return request<T>(path, options, false)
    }
    throw new ApiError(body.error || 'Não foi possível concluir a operação', response.status, body.code)
  }

  return response.json() as Promise<T>
}

export const api = {
  instance: () => request<{ instance: InstanceInfo }>('/api/instance'),
  instanceSettings: () => request<{ instance: InstanceSettings }>('/api/instance/settings'),
  updateInstance: (settings: Partial<Pick<InstanceInfo, 'name' | 'allowRegistration'>>) =>
    request<{ instance: InstanceSettings }>('/api/instance/settings', {
      method: 'PUT', body: JSON.stringify(settings),
    }),
  me: () => request<{ user: User }>('/api/auth/me'),
  login: (email: string, password: string) => request<{ user: User }>('/api/auth/login', {
    method: 'POST', body: JSON.stringify({ email, password }),
  }),
  register: (name: string, email: string, password: string) => request<{ user: User }>('/api/auth/register', {
    method: 'POST', body: JSON.stringify({ name, email, password }),
  }),
  logout: () => request<{ ok: true }>('/api/auth/logout', { method: 'POST' }),
  listTodos: () => request<{ todos: Todo[] }>('/api/todos'),
  createTodo: (todo: TodoInput) => request<{ todo: Todo }>('/api/todos', {
    method: 'POST', body: JSON.stringify(todo),
  }),
  updateTodo: (id: string, todo: TodoInput) => request<{ todo: Todo }>(`/api/todos/${encodeURIComponent(id)}`, {
    method: 'PUT', body: JSON.stringify(todo),
  }),
  deleteTodo: (id: string) => request<{ ok: true }>(`/api/todos/${encodeURIComponent(id)}`, {
    method: 'DELETE',
  }),
  exportTodos: () => request<TodoExport>('/api/todos/export'),
  importTodos: (data: TodoExport) => request<{ imported: number; todos: Todo[] }>('/api/todos/import', {
    method: 'POST', body: JSON.stringify(data),
  }),
}
