import { ApiError } from '../utils/api-error.js'

export function createInstanceService(repository, config, userRepository) {
  repository.initialize({
    name: config.instanceEnvironment.name ?? 'Todovist',
    allowRegistration: config.instanceEnvironment.allowRegistration ?? true,
  })

  function current() {
    const stored = repository.get()
    return {
      name: config.instanceEnvironment.name ?? stored.name,
      allowRegistration: config.instanceEnvironment.allowRegistration ?? stored.allowRegistration,
      version: config.version,
      editable: {
        name: config.instanceEnvironment.name === null,
        allowRegistration: config.instanceEnvironment.allowRegistration === null,
      },
    }
  }

  return {
    getPublic() {
      const settings = current()
      return {
        name: settings.name,
        allowRegistration: settings.allowRegistration || userRepository.count() === 0,
        version: settings.version,
      }
    },

    getSettings: current,

    update(changes) {
      const settings = current()
      if (changes.name !== undefined && !settings.editable.name) {
        throw new ApiError(409, 'O nome da instância é gerenciado por INSTANCE_NAME', 'environment_managed')
      }
      if (changes.allowRegistration !== undefined && !settings.editable.allowRegistration) {
        throw new ApiError(409, 'Os cadastros são gerenciados por ALLOW_REGISTRATION', 'environment_managed')
      }

      const stored = repository.get()
      repository.update({
        name: changes.name ?? stored.name,
        allowRegistration: changes.allowRegistration ?? stored.allowRegistration,
      })
      return current()
    },
  }
}
