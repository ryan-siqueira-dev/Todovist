function hasColumn(database, table, column) {
  return database.prepare(`PRAGMA table_info(${table})`).all().some((item) => item.name === column)
}

export const selfHostingMigration = {
  version: 2,
  name: 'self_hosting_settings',
  up(database) {
    if (!hasColumn(database, 'users', 'is_admin')) {
      database.exec('ALTER TABLE users ADD COLUMN is_admin INTEGER NOT NULL DEFAULT 0 CHECK (is_admin IN (0, 1))')
    }

    database.exec(`
      CREATE TABLE IF NOT EXISTS instance_settings (
        id INTEGER PRIMARY KEY CHECK (id = 1),
        instance_name TEXT NOT NULL,
        allow_registration INTEGER NOT NULL CHECK (allow_registration IN (0, 1)),
        updated_at TEXT NOT NULL
      );

      CREATE INDEX IF NOT EXISTS idx_todos_user_id ON todos(user_id);
      CREATE INDEX IF NOT EXISTS idx_todos_user_status_due ON todos(user_id, completed, due_date);
      CREATE INDEX IF NOT EXISTS idx_sessions_user_id ON sessions(user_id);
      CREATE INDEX IF NOT EXISTS idx_sessions_expires_at ON sessions(expires_at);
    `)

    const hasAdmin = database.prepare('SELECT 1 FROM users WHERE is_admin = 1 LIMIT 1').get()
    if (!hasAdmin) {
      database.prepare(`
        UPDATE users SET is_admin = 1
        WHERE id = (SELECT id FROM users ORDER BY id ASC LIMIT 1)
      `).run()
    }
  },
}
