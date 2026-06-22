import { createHash, randomBytes, randomUUID, scrypt as scryptCallback, timingSafeEqual } from 'node:crypto'
import { existsSync, mkdirSync, readFileSync } from 'node:fs'
import { extname, join, resolve } from 'node:path'
import { promisify } from 'node:util'
import { createServer } from 'node:http'
import { DatabaseSync } from 'node:sqlite'

const scrypt = promisify(scryptCallback)
const rootDir = resolve(import.meta.dirname, '..')
const distDir = join(rootDir, 'dist')
const dataDir = resolve(process.env.DATA_DIR ?? join(rootDir, 'server', 'data'))
const port = Number(process.env.PORT ?? 3001)
const isProduction = process.env.NODE_ENV === 'production'
const sessionDays = 30

mkdirSync(dataDir, { recursive: true })

const db = new DatabaseSync(join(dataDir, 'todovist.db'))
db.exec(`
  PRAGMA foreign_keys = ON;
  PRAGMA journal_mode = WAL;

  CREATE TABLE IF NOT EXISTS users (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    email TEXT NOT NULL UNIQUE,
    password_hash TEXT NOT NULL,
    password_salt TEXT NOT NULL,
    created_at TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS sessions (
    token_hash TEXT PRIMARY KEY,
    user_id INTEGER NOT NULL,
    expires_at TEXT NOT NULL,
    created_at TEXT NOT NULL,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
  );

  CREATE TABLE IF NOT EXISTS todos (
    id TEXT PRIMARY KEY,
    user_id INTEGER NOT NULL,
    title TEXT NOT NULL,
    description TEXT NOT NULL DEFAULT '',
    completed INTEGER NOT NULL DEFAULT 0,
    priority TEXT NOT NULL CHECK (priority IN ('low', 'medium', 'high')),
    due_date TEXT NOT NULL DEFAULT '',
    category TEXT NOT NULL DEFAULT '',
    created_at TEXT NOT NULL,
    updated_at TEXT NOT NULL,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
  );

  CREATE INDEX IF NOT EXISTS idx_todos_user_id ON todos(user_id);
  CREATE INDEX IF NOT EXISTS idx_sessions_user_id ON sessions(user_id);
`)

const jsonHeaders = { 'Content-Type': 'application/json; charset=utf-8' }

function sendJson(response, status, data) {
  response.writeHead(status, jsonHeaders)
  response.end(JSON.stringify(data))
}

function parseCookies(request) {
  return Object.fromEntries(
    (request.headers.cookie ?? '')
      .split(';')
      .map((part) => part.trim().split('='))
      .filter(([key]) => key)
      .map(([key, ...value]) => [key, decodeURIComponent(value.join('='))]),
  )
}

async function readJson(request) {
  const chunks = []
  let size = 0

  for await (const chunk of request) {
    size += chunk.length
    if (size > 1_000_000) throw new ApiError(413, 'Requisição muito grande')
    chunks.push(chunk)
  }

  try {
    return JSON.parse(Buffer.concat(chunks).toString('utf8') || '{}')
  } catch {
    throw new ApiError(400, 'JSON inválido')
  }
}

class ApiError extends Error {
  constructor(status, message) {
    super(message)
    this.status = status
  }
}

function normalizeEmail(value) {
  return String(value ?? '').trim().toLowerCase()
}

async function hashPassword(password, salt = randomBytes(16).toString('hex')) {
  const hash = await scrypt(password, salt, 64)
  return { salt, hash: Buffer.from(hash).toString('hex') }
}

async function passwordMatches(password, salt, storedHash) {
  const { hash } = await hashPassword(password, salt)
  const actual = Buffer.from(hash, 'hex')
  const expected = Buffer.from(storedHash, 'hex')
  return actual.length === expected.length && timingSafeEqual(actual, expected)
}

function tokenHash(token) {
  return createHash('sha256').update(token).digest('hex')
}

function sessionCookie(token, maxAge) {
  const secure = isProduction ? '; Secure' : ''
  return `todovist_session=${encodeURIComponent(token)}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${maxAge}${secure}`
}

function createSession(userId, response) {
  const token = randomBytes(32).toString('base64url')
  const createdAt = new Date()
  const expiresAt = new Date(createdAt.getTime() + sessionDays * 86_400_000)

  db.prepare(`
    INSERT INTO sessions (token_hash, user_id, expires_at, created_at)
    VALUES (?, ?, ?, ?)
  `).run(tokenHash(token), userId, expiresAt.toISOString(), createdAt.toISOString())

  response.setHeader('Set-Cookie', sessionCookie(token, sessionDays * 86_400))
}

function clearSession(request, response) {
  const token = parseCookies(request).todovist_session
  if (token) db.prepare('DELETE FROM sessions WHERE token_hash = ?').run(tokenHash(token))
  response.setHeader('Set-Cookie', sessionCookie('', 0))
}

function currentUser(request) {
  const token = parseCookies(request).todovist_session
  if (!token) return null

  const user = db.prepare(`
    SELECT users.id, users.name, users.email
    FROM sessions
    JOIN users ON users.id = sessions.user_id
    WHERE sessions.token_hash = ? AND sessions.expires_at > ?
  `).get(tokenHash(token), new Date().toISOString())

  return user ?? null
}

function requireUser(request) {
  const user = currentUser(request)
  if (!user) throw new ApiError(401, 'Faça login para continuar')
  return user
}

function validateCredentials(body, registering = false) {
  const name = String(body.name ?? '').trim()
  const email = normalizeEmail(body.email)
  const password = String(body.password ?? '')

  if (registering && (name.length < 2 || name.length > 80)) {
    throw new ApiError(400, 'Informe um nome entre 2 e 80 caracteres')
  }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || email.length > 254) {
    throw new ApiError(400, 'Informe um e-mail válido')
  }
  if (password.length < 8 || password.length > 128) {
    throw new ApiError(400, 'A senha deve ter entre 8 e 128 caracteres')
  }

  return { name, email, password }
}

function validateTodo(body, existingId) {
  const priority = String(body.priority ?? 'medium')
  const title = String(body.title ?? '').trim()
  const dueDate = String(body.dueDate ?? '')

  if (!title || title.length > 200) throw new ApiError(400, 'Informe um título de até 200 caracteres')
  if (!['low', 'medium', 'high'].includes(priority)) throw new ApiError(400, 'Prioridade inválida')
  if (dueDate && !/^\d{4}-\d{2}-\d{2}$/.test(dueDate)) throw new ApiError(400, 'Data inválida')

  return {
    id: existingId ?? randomUUID(),
    title,
    description: String(body.description ?? '').trim().slice(0, 2000),
    completed: Boolean(body.completed),
    priority,
    dueDate,
    category: String(body.category ?? '').trim().slice(0, 80),
    createdAt: String(body.createdAt ?? new Date().toISOString()),
  }
}

function todoFromRow(row) {
  return {
    id: row.id,
    title: row.title,
    description: row.description,
    completed: Boolean(row.completed),
    priority: row.priority,
    dueDate: row.due_date,
    category: row.category,
    createdAt: row.created_at,
  }
}

function rejectCrossSiteRequest(request) {
  if (!['GET', 'HEAD', 'OPTIONS'].includes(request.method ?? 'GET')
    && request.headers['sec-fetch-site'] === 'cross-site') {
    throw new ApiError(403, 'Origem da requisição não permitida')
  }
}

async function handleApi(request, response, url) {
  rejectCrossSiteRequest(request)
  const method = request.method ?? 'GET'

  if (method === 'POST' && url.pathname === '/api/auth/register') {
    const credentials = validateCredentials(await readJson(request), true)
    const existing = db.prepare('SELECT id FROM users WHERE email = ?').get(credentials.email)
    if (existing) throw new ApiError(409, 'Este e-mail já está cadastrado')

    const password = await hashPassword(credentials.password)
    const now = new Date().toISOString()
    const result = db.prepare(`
      INSERT INTO users (name, email, password_hash, password_salt, created_at)
      VALUES (?, ?, ?, ?, ?)
    `).run(credentials.name, credentials.email, password.hash, password.salt, now)

    const user = { id: Number(result.lastInsertRowid), name: credentials.name, email: credentials.email }
    createSession(user.id, response)
    return sendJson(response, 201, { user })
  }

  if (method === 'POST' && url.pathname === '/api/auth/login') {
    const credentials = validateCredentials(await readJson(request))
    const account = db.prepare(`
      SELECT id, name, email, password_hash, password_salt FROM users WHERE email = ?
    `).get(credentials.email)

    if (!account || !await passwordMatches(credentials.password, account.password_salt, account.password_hash)) {
      throw new ApiError(401, 'E-mail ou senha incorretos')
    }

    createSession(account.id, response)
    return sendJson(response, 200, {
      user: { id: account.id, name: account.name, email: account.email },
    })
  }

  if (method === 'POST' && url.pathname === '/api/auth/logout') {
    clearSession(request, response)
    return sendJson(response, 200, { ok: true })
  }

  if (method === 'GET' && url.pathname === '/api/auth/me') {
    const user = currentUser(request)
    if (!user) throw new ApiError(401, 'Sessão não encontrada')
    return sendJson(response, 200, { user })
  }

  if (url.pathname === '/api/todos' && method === 'GET') {
    const user = requireUser(request)
    const todos = db.prepare(`
      SELECT * FROM todos WHERE user_id = ? ORDER BY completed ASC, due_date ASC, created_at DESC
    `).all(user.id).map(todoFromRow)
    return sendJson(response, 200, { todos })
  }

  if (url.pathname === '/api/todos' && method === 'POST') {
    const user = requireUser(request)
    const todo = validateTodo(await readJson(request))
    const now = new Date().toISOString()

    db.prepare(`
      INSERT INTO todos (
        id, user_id, title, description, completed, priority,
        due_date, category, created_at, updated_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `).run(
      todo.id, user.id, todo.title, todo.description, Number(todo.completed),
      todo.priority, todo.dueDate, todo.category, todo.createdAt, now,
    )

    return sendJson(response, 201, { todo })
  }

  const todoMatch = url.pathname.match(/^\/api\/todos\/([^/]+)$/)
  if (todoMatch && method === 'PUT') {
    const user = requireUser(request)
    const id = decodeURIComponent(todoMatch[1])
    const todo = validateTodo(await readJson(request), id)
    const result = db.prepare(`
      UPDATE todos SET
        title = ?, description = ?, completed = ?, priority = ?,
        due_date = ?, category = ?, updated_at = ?
      WHERE id = ? AND user_id = ?
    `).run(
      todo.title, todo.description, Number(todo.completed), todo.priority,
      todo.dueDate, todo.category, new Date().toISOString(), id, user.id,
    )

    if (!result.changes) throw new ApiError(404, 'Tarefa não encontrada')
    return sendJson(response, 200, { todo })
  }

  if (todoMatch && method === 'DELETE') {
    const user = requireUser(request)
    const id = decodeURIComponent(todoMatch[1])
    const result = db.prepare('DELETE FROM todos WHERE id = ? AND user_id = ?').run(id, user.id)
    if (!result.changes) throw new ApiError(404, 'Tarefa não encontrada')
    return sendJson(response, 200, { ok: true })
  }

  throw new ApiError(404, 'Rota não encontrada')
}

const mimeTypes = {
  '.css': 'text/css; charset=utf-8',
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
}

function serveFrontend(response, pathname) {
  if (!existsSync(distDir)) {
    return sendJson(response, 404, { error: 'Frontend não compilado. Execute npm run build.' })
  }

  const requested = pathname === '/' ? 'index.html' : pathname.slice(1)
  const candidate = resolve(distDir, requested)
  const file = candidate.startsWith(`${distDir}/`) && existsSync(candidate)
    ? candidate
    : join(distDir, 'index.html')

  response.writeHead(200, {
    'Content-Type': mimeTypes[extname(file)] ?? 'application/octet-stream',
    'X-Content-Type-Options': 'nosniff',
  })
  response.end(readFileSync(file))
}

db.prepare('DELETE FROM sessions WHERE expires_at <= ?').run(new Date().toISOString())

createServer(async (request, response) => {
  const url = new URL(request.url ?? '/', `http://${request.headers.host ?? 'localhost'}`)

  try {
    if (url.pathname.startsWith('/api/')) {
      await handleApi(request, response, url)
    } else if (request.method === 'GET' || request.method === 'HEAD') {
      serveFrontend(response, url.pathname)
    } else {
      throw new ApiError(404, 'Rota não encontrada')
    }
  } catch (error) {
    const status = error instanceof ApiError ? error.status : 500
    if (status === 500) console.error(error)
    sendJson(response, status, {
      error: error instanceof ApiError ? error.message : 'Erro interno do servidor',
    })
  }
}).listen(port, () => {
  console.log(`Todovist disponível em http://localhost:${port}`)
})
