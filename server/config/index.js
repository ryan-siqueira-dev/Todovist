import { readFileSync } from 'node:fs'
import { join, resolve } from 'node:path'

const rootDir = resolve(import.meta.dirname, '../..')
const packageJson = JSON.parse(readFileSync(join(rootDir, 'package.json'), 'utf8'))

function integer(value, fallback, { min, max, name }) {
  const parsed = value === undefined || value === '' ? fallback : Number(value)
  if (!Number.isInteger(parsed) || parsed < min || parsed > max) {
    throw new Error(`${name} deve ser um número inteiro entre ${min} e ${max}`)
  }
  return parsed
}

function boolean(value, fallback, name) {
  if (value === undefined || value === '') return fallback
  if (value === true || value === 'true') return true
  if (value === false || value === 'false') return false
  throw new Error(`${name} deve ser true ou false`)
}

function optionalBoolean(value, name) {
  return value === undefined || value === '' ? null : boolean(value, false, name)
}

function csv(value) {
  return String(value ?? '')
    .split(',')
    .map((item) => item.trim())
    .filter(Boolean)
}

export function loadConfig({ env = process.env, ...overrides } = {}) {
  const port = overrides.port ?? integer(env.PORT, 3001, {
    min: 1, max: 65_535, name: 'PORT',
  })
  const nodeEnv = overrides.nodeEnv ?? env.NODE_ENV ?? 'development'
  const isProduction = nodeEnv === 'production'
  const dataDir = resolve(overrides.dataDir ?? env.DATA_DIR ?? join(rootDir, 'server', 'data'))
  const databasePath = resolve(overrides.databasePath ?? env.DATABASE_PATH ?? join(dataDir, 'todovist.db'))
  const appUrl = new URL(overrides.appUrl ?? env.APP_URL ?? `http://localhost:${port}`)

  if (!['http:', 'https:'].includes(appUrl.protocol)) {
    throw new Error('APP_URL deve usar http ou https')
  }

  const allowedOrigins = new Set([appUrl.origin, ...csv(env.ALLOWED_ORIGINS)])
  const trustedHosts = new Set([appUrl.host.toLowerCase(), ...csv(env.TRUSTED_HOSTS).map((host) => host.toLowerCase())])
  trustedHosts.add(`localhost:${port}`)
  trustedHosts.add(`127.0.0.1:${port}`)

  if (!isProduction) {
    allowedOrigins.add('http://localhost:5173')
    allowedOrigins.add('http://127.0.0.1:5173')
  }

  return {
    rootDir,
    distDir: join(rootDir, 'dist'),
    version: packageJson.version,
    host: overrides.host ?? env.HOST ?? '0.0.0.0',
    port,
    nodeEnv,
    isProduction,
    dataDir,
    databasePath,
    appUrl,
    allowedOrigins,
    trustedHosts,
    trustProxy: overrides.trustProxy ?? boolean(env.TRUST_PROXY, false, 'TRUST_PROXY'),
    sessionDays: overrides.sessionDays ?? integer(env.SESSION_DAYS, 30, {
      min: 1, max: 365, name: 'SESSION_DAYS',
    }),
    requestBodyLimit: overrides.requestBodyLimit ?? integer(env.REQUEST_BODY_LIMIT, 1_048_576, {
      min: 1_024, max: 10_485_760, name: 'REQUEST_BODY_LIMIT',
    }),
    authRateLimit: overrides.authRateLimit ?? integer(env.AUTH_RATE_LIMIT, 10, {
      min: 1, max: 1_000, name: 'AUTH_RATE_LIMIT',
    }),
    authRateWindowMs: overrides.authRateWindowMs ?? integer(env.AUTH_RATE_WINDOW_MINUTES, 15, {
      min: 1, max: 1_440, name: 'AUTH_RATE_WINDOW_MINUTES',
    }) * 60_000,
    instanceEnvironment: {
      name: env.INSTANCE_NAME?.trim() || null,
      allowRegistration: optionalBoolean(env.ALLOW_REGISTRATION, 'ALLOW_REGISTRATION'),
    },
    logRequests: overrides.logRequests ?? nodeEnv !== 'test',
  }
}
