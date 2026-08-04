import { ApiError } from '../utils/api-error.js'
import { expectObject, rejectUnknownFields } from './common.js'

export function validateInstanceSettings(body) {
  const object = expectObject(body)
  rejectUnknownFields(object, ['name', 'allowRegistration'])
  if (Object.keys(object).length === 0) {
    throw new ApiError(400, 'Informe ao menos uma configuração', 'invalid_settings')
  }

  const settings = {}
  if (object.name !== undefined) {
    if (typeof object.name !== 'string' || object.name.trim().length < 2 || object.name.trim().length > 80) {
      throw new ApiError(400, 'O nome da instância deve ter entre 2 e 80 caracteres', 'invalid_instance_name')
    }
    settings.name = object.name.trim()
  }
  if (object.allowRegistration !== undefined) {
    if (typeof object.allowRegistration !== 'boolean') {
      throw new ApiError(400, 'Permissão de cadastro inválida', 'invalid_registration_setting')
    }
    settings.allowRegistration = object.allowRegistration
  }
  return settings
}
