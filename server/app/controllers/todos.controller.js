import { readJson, sendJson } from '../utils/http.js'
import { validateImport, validateTodo } from '../validation/todo.validation.js'

export function createTodosController({ todoService, config }) {
  return {
    list(context) {
      return sendJson(context.response, 200, { todos: todoService.list(context.user.id) })
    },

    async create(context) {
      const input = validateTodo(await readJson(context.request, config.requestBodyLimit))
      return sendJson(context.response, 201, { todo: todoService.create(context.user.id, input) })
    },

    async update(context) {
      const input = validateTodo(await readJson(context.request, config.requestBodyLimit))
      const todo = todoService.update(context.user.id, context.params.id, input)
      return sendJson(context.response, 200, { todo })
    },

    delete(context) {
      todoService.delete(context.user.id, context.params.id)
      return sendJson(context.response, 200, { ok: true })
    },

    export(context) {
      context.response.setHeader('Content-Disposition', 'attachment; filename="todovist-export.json"')
      return sendJson(context.response, 200, todoService.export(context.user.id))
    },

    async import(context) {
      const items = validateImport(await readJson(context.request, config.requestBodyLimit))
      const todos = todoService.import(context.user.id, items)
      return sendJson(context.response, 201, { imported: todos.length, todos })
    },
  }
}
