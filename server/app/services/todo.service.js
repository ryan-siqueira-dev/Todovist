import { ApiError } from '../utils/api-error.js'

export function createTodoService(repository, version) {
  return {
    list(userId) {
      return repository.listByUser(userId)
    },

    create(userId, input) {
      return repository.createForUser(userId, input)
    },

    update(userId, id, input) {
      const todo = repository.updateForUser(userId, id, input)
      if (!todo) throw new ApiError(404, 'Tarefa não encontrada', 'todo_not_found')
      return todo
    },

    delete(userId, id) {
      if (!repository.deleteForUser(userId, id)) {
        throw new ApiError(404, 'Tarefa não encontrada', 'todo_not_found')
      }
    },

    export(userId) {
      return {
        version: 1,
        application: `Todovist ${version}`,
        exportedAt: new Date().toISOString(),
        todos: repository.listByUser(userId),
      }
    },

    import(userId, items) {
      return repository.importForUser(userId, items)
    },
  }
}
