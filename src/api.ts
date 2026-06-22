import type { Todo, User } from './types'

interface ApiErrorBody {
  error?: string
}

async function request<T>(path: string, options?: RequestInit): Promise<T> {
  const response = await fetch(path, {
    credentials: 'same-origin',
    headers: { 'Content-Type': 'application/json', ...options?.headers },
    ...options,
  })

  if (!response.ok) {
    const body = await response.json().catch(() => ({})) as ApiErrorBody
    throw new Error(body.error || 'Não foi possível concluir a operação')
  }

  return response.json() as Promise<T>
}

export const api = {
  me: () => request<{ user: User }>('/api/auth/me'),
  login: (email: string, password: string) => request<{ user: User }>('/api/auth/login', {
    method: 'POST',
    body: JSON.stringify({ email, password }),
  }),
  register: (name: string, email: string, password: string) => request<{ user: User }>('/api/auth/register', {
    method: 'POST',
    body: JSON.stringify({ name, email, password }),
  }),
  logout: () => request<{ ok: true }>('/api/auth/logout', { method: 'POST' }),
  listTodos: () => request<{ todos: Todo[] }>('/api/todos'),
  createTodo: (todo: Todo) => request<{ todo: Todo }>('/api/todos', {
    method: 'POST',
    body: JSON.stringify(todo),
  }),
  updateTodo: (todo: Todo) => request<{ todo: Todo }>(`/api/todos/${encodeURIComponent(todo.id)}`, {
    method: 'PUT',
    body: JSON.stringify(todo),
  }),
  deleteTodo: (id: string) => request<{ ok: true }>(`/api/todos/${encodeURIComponent(id)}`, {
    method: 'DELETE',
  }),
}
