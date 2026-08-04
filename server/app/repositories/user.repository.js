function userFromRow(row) {
  return row ? {
    id: row.id,
    name: row.name,
    email: row.email,
    isAdmin: Boolean(row.is_admin),
  } : null
}

export function createUserRepository(database) {
  return {
    count() {
      return database.prepare('SELECT COUNT(*) AS count FROM users').get().count
    },

    findAccountByEmail(email) {
      return database.prepare(`
        SELECT id, name, email, password_hash, password_salt, is_admin
        FROM users WHERE email = ?
      `).get(email) ?? null
    },

    findById(id) {
      return userFromRow(database.prepare(`
        SELECT id, name, email, is_admin FROM users WHERE id = ?
      `).get(id))
    },

    create({ name, email, passwordHash, passwordSalt, createdAt }) {
      database.exec('BEGIN IMMEDIATE')
      try {
        const { count } = database.prepare('SELECT COUNT(*) AS count FROM users').get()
        const result = database.prepare(`
          INSERT INTO users (name, email, password_hash, password_salt, is_admin, created_at)
          VALUES (?, ?, ?, ?, ?, ?)
        `).run(name, email, passwordHash, passwordSalt, Number(count === 0), createdAt)
        database.exec('COMMIT')
        return this.findById(Number(result.lastInsertRowid))
      } catch (error) {
        database.exec('ROLLBACK')
        throw error
      }
    },
  }
}
