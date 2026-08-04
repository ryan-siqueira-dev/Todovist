export function createInstanceRepository(database) {
  return {
    initialize({ name, allowRegistration }) {
      database.prepare(`
        INSERT OR IGNORE INTO instance_settings (
          id, instance_name, allow_registration, updated_at
        ) VALUES (1, ?, ?, ?)
      `).run(name, Number(allowRegistration), new Date().toISOString())
    },

    get() {
      const row = database.prepare(`
        SELECT instance_name, allow_registration, updated_at
        FROM instance_settings WHERE id = 1
      `).get()
      return {
        name: row.instance_name,
        allowRegistration: Boolean(row.allow_registration),
        updatedAt: row.updated_at,
      }
    },

    update({ name, allowRegistration }) {
      database.prepare(`
        UPDATE instance_settings
        SET instance_name = ?, allow_registration = ?, updated_at = ?
        WHERE id = 1
      `).run(name, Number(allowRegistration), new Date().toISOString())
      return this.get()
    },
  }
}
