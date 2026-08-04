import { ApiError } from '../utils/api-error.js'
import { expectObject, optionalString, rejectUnknownFields, requiredString } from './common.js'

const priorities = new Set(['low', 'medium', 'high'])
const todoFields = ['title', 'description', 'completed', 'priority', 'dueDate', 'category']

function validDateKey(value) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false
  const parsed = new Date(`${value}T00:00:00.000Z`)
  return !Number.isNaN(parsed.getTime()) && parsed.toISOString().slice(0, 10) === value
}

export function validateTodo(body, { imported = false } = {}) {
  const object = expectObject(body)
  rejectUnknownFields(object, imported ? [...todoFields, 'id', 'createdAt'] : todoFields)

  const title = requiredString(object, 'title', { min: 1, max: 200, label: 'Título' })
  const description = optionalString(object, 'description', { max: 2_000, label: 'Descrição' })
  const category = optionalString(object, 'category', { max: 80, label: 'Categoria' })
  const priority = object.priority ?? 'medium'
  const dueDate = object.dueDate ?? ''
  const completed = object.completed ?? false

  if (typeof priority !== 'string' || !priorities.has(priority)) {
    throw new ApiError(400, 'Prioridade inválida', 'invalid_priority')
  }
  if (typeof completed !== 'boolean') {
    throw new ApiError(400, 'O estado de conclusão deve ser verdadeiro ou falso', 'invalid_completed')
  }
  if (typeof dueDate !== 'string' || (dueDate && !validDateKey(dueDate))) {
    throw new ApiError(400, 'Data de vencimento inválida', 'invalid_due_date')
  }

  return { title, description, completed, priority, dueDate, category }
}

export function validateImport(body) {
  const object = expectObject(body)
  rejectUnknownFields(object, ['version', 'application', 'exportedAt', 'todos'])
  if (object.version !== 1 || !Array.isArray(object.todos)) {
    throw new ApiError(400, 'Arquivo de importação incompatível', 'invalid_import')
  }
  if (object.todos.length < 1 || object.todos.length > 1_000) {
    throw new ApiError(400, 'A importação deve conter entre 1 e 1000 tarefas', 'invalid_import')
  }
  return object.todos.map((todo) => validateTodo(todo, { imported: true }))
}
