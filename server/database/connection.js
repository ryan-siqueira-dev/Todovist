import { mkdirSync } from 'node:fs'
import { dirname } from 'node:path'
import { DatabaseSync } from 'node:sqlite'
import { migrate } from './migrate.js'

export function openDatabase(config, { migrateDatabase = true, logger = console } = {}) {
  mkdirSync(dirname(config.databasePath), { recursive: true })
  const database = new DatabaseSync(config.databasePath, { timeout: 5_000 })

  database.exec(`
    PRAGMA foreign_keys = ON;
    PRAGMA journal_mode = WAL;
    PRAGMA synchronous = NORMAL;
    PRAGMA busy_timeout = 5000;
  `)

  if (migrateDatabase) migrate(database, logger)
  return database
}
