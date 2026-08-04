import { randomUUID } from 'node:crypto'

function todoFromRow(row) {
  return row ? {
    id: row.id,
    title: row.title,
    description: row.description,
    completed: Boolean(row.completed),
    priority: row.priority,
    dueDate: row.due_date,
    category: row.category,
    createdAt: row.created_at,
  } : null
}

export function createTodoRepository(database) {
  const insert = database.prepare(`
    INSERT INTO todos (
      id, user_id, title, description, completed, priority,
      due_date, category, created_at, updated_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `)

  function createForUser(userId, input, now = new Date().toISOString()) {
    const id = randomUUID()
    insert.run(
      id, userId, input.title, input.description, Number(input.completed), input.priority,
      input.dueDate, input.category, now, now,
    )
    return todoFromRow(database.prepare('SELECT * FROM todos WHERE id = ? AND user_id = ?').get(id, userId))
  }

  return {
    listByUser(userId) {
      return database.prepare(`
        SELECT * FROM todos
        WHERE user_id = ?
        ORDER BY completed ASC, due_date ASC, created_at DESC
      `).all(userId).map(todoFromRow)
    },

    createForUser,

    updateForUser(userId, id, input) {
      const result = database.prepare(`
        UPDATE todos SET
          title = ?, description = ?, completed = ?, priority = ?,
          due_date = ?, category = ?, updated_at = ?
        WHERE id = ? AND user_id = ?
      `).run(
        input.title, input.description, Number(input.completed), input.priority,
        input.dueDate, input.category, new Date().toISOString(), id, userId,
      )
      if (!result.changes) return null
      return todoFromRow(database.prepare('SELECT * FROM todos WHERE id = ? AND user_id = ?').get(id, userId))
    },

    deleteForUser(userId, id) {
      return database.prepare('DELETE FROM todos WHERE id = ? AND user_id = ?').run(id, userId).changes > 0
    },

    importForUser(userId, items) {
      const todos = []
      database.exec('BEGIN IMMEDIATE')
      try {
        for (const item of items) todos.push(createForUser(userId, item))
        database.exec('COMMIT')
        return todos
      } catch (error) {
        database.exec('ROLLBACK')
        throw error
      }
    },
  }
}
