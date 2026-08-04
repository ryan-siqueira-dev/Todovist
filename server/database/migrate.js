import { fileURLToPath } from 'node:url'
import { initialMigration } from './migrations/001_initial.js'
import { selfHostingMigration } from './migrations/002_self_hosting.js'

const migrations = [initialMigration, selfHostingMigration]

export function migrate(database, logger = console) {
  database.exec(`
    CREATE TABLE IF NOT EXISTS schema_migrations (
      version INTEGER PRIMARY KEY,
      name TEXT NOT NULL,
      applied_at TEXT NOT NULL
    );
  `)

  const applied = new Set(
    database.prepare('SELECT version FROM schema_migrations').all().map(({ version }) => version),
  )

  for (const migration of migrations) {
    if (applied.has(migration.version)) continue

    database.exec('BEGIN IMMEDIATE')
    try {
      migration.up(database)
      database.prepare(`
        INSERT INTO schema_migrations (version, name, applied_at) VALUES (?, ?, ?)
      `).run(migration.version, migration.name, new Date().toISOString())
      database.exec('COMMIT')
      logger.info?.(`Migration ${migration.version} (${migration.name}) aplicada`)
    } catch (error) {
      database.exec('ROLLBACK')
      throw error
    }
  }
}

async function runFromCommandLine() {
  const [{ loadConfig }, { openDatabase }] = await Promise.all([
    import('../config/index.js'),
    import('./connection.js'),
  ])
  const database = openDatabase(loadConfig(), { migrateDatabase: false })
  try {
    migrate(database)
  } finally {
    database.close()
  }
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  runFromCommandLine().catch((error) => {
    console.error('Falha ao aplicar migrations:', error.message)
    process.exitCode = 1
  })
}
