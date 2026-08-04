export function createSessionRepository(database) {
  return {
    create({ tokenHash, userId, expiresAt, createdAt }) {
      database.prepare(`
        INSERT INTO sessions (token_hash, user_id, expires_at, created_at)
        VALUES (?, ?, ?, ?)
      `).run(tokenHash, userId, expiresAt, createdAt)
    },

    delete(tokenHash) {
      return database.prepare('DELETE FROM sessions WHERE token_hash = ?').run(tokenHash).changes > 0
    },

    findUser(tokenHash, now) {
      return database.prepare(`
        SELECT users.id, users.name, users.email, users.is_admin
        FROM sessions
        JOIN users ON users.id = sessions.user_id
        WHERE sessions.token_hash = ? AND sessions.expires_at > ?
      `).get(tokenHash, now) ?? null
    },

    deleteExpired(now) {
      return database.prepare('DELETE FROM sessions WHERE expires_at <= ?').run(now).changes
    },
  }
}
