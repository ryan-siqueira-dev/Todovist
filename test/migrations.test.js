import assert from 'node:assert/strict'
import { mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { DatabaseSync } from 'node:sqlite'
import { test } from 'node:test'
import { loadConfig } from '../server/config/index.js'
import { openDatabase } from '../server/database/connection.js'

test('migrations atualizam banco legado sem apagar usuários ou tarefas', () => {
  const dataDir = mkdtempSync(join(tmpdir(), 'todovist-migration-'))
  const databasePath = join(dataDir, 'legacy.db')
  const legacy = new DatabaseSync(databasePath)
  legacy.exec(`
    PRAGMA foreign_keys = ON;
    CREATE TABLE users (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      email TEXT NOT NULL UNIQUE,
      password_hash TEXT NOT NULL,
      password_salt TEXT NOT NULL,
      created_at TEXT NOT NULL
    );
    CREATE TABLE sessions (
      token_hash TEXT PRIMARY KEY,
      user_id INTEGER NOT NULL,
      expires_at TEXT NOT NULL,
      created_at TEXT NOT NULL,
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
    );
    CREATE TABLE todos (
      id TEXT PRIMARY KEY,
      user_id INTEGER NOT NULL,
      title TEXT NOT NULL,
      description TEXT NOT NULL DEFAULT '',
      completed INTEGER NOT NULL DEFAULT 0,
      priority TEXT NOT NULL,
      due_date TEXT NOT NULL DEFAULT '',
      category TEXT NOT NULL DEFAULT '',
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL,
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
    );
    INSERT INTO users (name, email, password_hash, password_salt, created_at)
    VALUES ('Legado', 'legado@example.com', 'hash', 'salt', '2025-01-01T00:00:00.000Z');
    INSERT INTO todos (
      id, user_id, title, description, completed, priority,
      due_date, category, created_at, updated_at
    ) VALUES (
      'legacy-todo', 1, 'Preservar', '', 0, 'medium', '', '',
      '2025-01-01T00:00:00.000Z', '2025-01-01T00:00:00.000Z'
    );
  `)
  legacy.close()

  const config = loadConfig({
    env: { NODE_ENV: 'test', APP_URL: 'http://todovist.test' },
    dataDir,
    databasePath,
    logRequests: false,
  })
  const migrated = openDatabase(config, { logger: { info() {} } })
  try {
    assert.equal(migrated.prepare('SELECT COUNT(*) AS count FROM schema_migrations').get().count, 2)
    assert.equal(migrated.prepare('SELECT title FROM todos WHERE id = ?').get('legacy-todo').title, 'Preservar')
    assert.equal(migrated.prepare('SELECT is_admin FROM users WHERE id = 1').get().is_admin, 1)
    assert.ok(migrated.prepare("SELECT name FROM sqlite_master WHERE type = 'index' AND name = 'idx_todos_user_status_due'").get())
    assert.equal(migrated.prepare('PRAGMA foreign_keys').get().foreign_keys, 1)
  } finally {
    migrated.close()
    rmSync(dataDir, { recursive: true, force: true })
  }
})
