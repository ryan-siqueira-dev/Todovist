import { ApiError } from '../utils/api-error.js'
import { hashPassword, passwordMatches } from '../utils/crypto.js'

const DUMMY_SALT = '00000000000000000000000000000000'
const DUMMY_HASH = '00'.repeat(64)

export function createAuthService(userRepository, sessionService, instanceService) {
  return {
    async register(credentials, response) {
      if (!instanceService.getPublic().allowRegistration) {
        throw new ApiError(403, 'Novos cadastros estão desativados nesta instância', 'registration_disabled')
      }

      const password = await hashPassword(credentials.password)
      if (userRepository.findAccountByEmail(credentials.email)) {
        throw new ApiError(409, 'Não foi possível criar a conta com esses dados', 'account_conflict')
      }

      let user
      try {
        user = userRepository.create({
          name: credentials.name,
          email: credentials.email,
          passwordHash: password.hash,
          passwordSalt: password.salt,
          createdAt: new Date().toISOString(),
        })
      } catch (error) {
        if (String(error.message).includes('UNIQUE')) {
          throw new ApiError(409, 'Não foi possível criar a conta com esses dados', 'account_conflict')
        }
        throw error
      }

      sessionService.create(user.id, response)
      return user
    },

    async login(credentials, response) {
      const account = userRepository.findAccountByEmail(credentials.email)
      const matches = await passwordMatches(
        credentials.password,
        account?.password_salt ?? DUMMY_SALT,
        account?.password_hash ?? DUMMY_HASH,
      )
      if (!account || !matches) {
        throw new ApiError(401, 'E-mail ou senha incorretos', 'invalid_credentials')
      }

      sessionService.create(account.id, response)
      return {
        id: account.id,
        name: account.name,
        email: account.email,
        isAdmin: Boolean(account.is_admin),
      }
    },
  }
}
