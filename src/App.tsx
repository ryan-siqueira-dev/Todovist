import { useEffect, useMemo, useState } from 'react'
import {
  CalendarIcon, CheckIcon, CloseIcon, CompletedIcon, EditIcon, FlagIcon,
  InboxIcon, MenuIcon, MoonIcon, MoreIcon, PlusIcon, SearchIcon, SunIcon,
  TodayIcon, TrashIcon, UpcomingIcon,
} from './icons'
import { api } from './api'
import type { Filter, Priority, Todo, User } from './types'

const THEME_KEY = 'todovist-theme'

const dateKey = (date: Date) => {
  const offset = date.getTimezoneOffset()
  return new Date(date.getTime() - offset * 60_000).toISOString().slice(0, 10)
}

const relativeDate = (days: number) => {
  const date = new Date()
  date.setDate(date.getDate() + days)
  return dateKey(date)
}

const navItems: { id: Filter; label: string; icon: typeof InboxIcon }[] = [
  { id: 'all', label: 'Todas', icon: InboxIcon },
  { id: 'today', label: 'Hoje', icon: TodayIcon },
  { id: 'upcoming', label: 'Próximas', icon: UpcomingIcon },
  { id: 'completed', label: 'Concluídas', icon: CompletedIcon },
]

const filterTitles: Record<Filter, { eyebrow: string; title: string }> = {
  all: { eyebrow: 'Visão geral', title: 'Minhas tarefas' },
  today: { eyebrow: 'Foco do dia', title: 'Tarefas de hoje' },
  upcoming: { eyebrow: 'Planejamento', title: 'Próximas tarefas' },
  completed: { eyebrow: 'Seu progresso', title: 'Tarefas concluídas' },
}

const priorityLabels: Record<Priority, string> = {
  low: 'Baixa',
  medium: 'Média',
  high: 'Alta',
}

function formatLongDate() {
  return new Intl.DateTimeFormat('pt-BR', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
  }).format(new Date())
}

function formatDueDate(value: string) {
  if (!value) return ''
  const today = dateKey(new Date())
  if (value === today) return 'Hoje'
  if (value === relativeDate(1)) return 'Amanhã'
  if (value === relativeDate(-1)) return 'Ontem'
  return new Intl.DateTimeFormat('pt-BR', {
    day: 'numeric',
    month: 'short',
  }).format(new Date(`${value}T12:00:00`))
}

function App() {
  const [todos, setTodos] = useState<Todo[]>([])
  const [user, setUser] = useState<User | null>(null)
  const [authLoading, setAuthLoading] = useState(true)
  const [filter, setFilter] = useState<Filter>('all')
  const [search, setSearch] = useState('')
  const [modalOpen, setModalOpen] = useState(false)
  const [editingTodo, setEditingTodo] = useState<Todo | null>(null)
  const [menuOpen, setMenuOpen] = useState<string | null>(null)
  const [sidebarOpen, setSidebarOpen] = useState(false)
  const [dark, setDark] = useState(() => localStorage.getItem(THEME_KEY) === 'dark')
  const [toast, setToast] = useState('')

  useEffect(() => {
    let active = true

    Promise.all([api.me(), api.listTodos()])
      .then(([account, data]) => {
        if (!active) return
        setUser(account.user)
        setTodos(data.todos)
      })
      .catch(() => {
        if (active) setUser(null)
      })
      .finally(() => {
        if (active) setAuthLoading(false)
      })

    return () => {
      active = false
    }
  }, [])

  useEffect(() => {
    document.documentElement.dataset.theme = dark ? 'dark' : 'light'
    localStorage.setItem(THEME_KEY, dark ? 'dark' : 'light')
  }, [dark])

  useEffect(() => {
    if (!toast) return
    const timer = window.setTimeout(() => setToast(''), 2200)
    return () => window.clearTimeout(timer)
  }, [toast])

  useEffect(() => {
    if (!user) return
    const handleShortcut = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement
      const isTyping = ['INPUT', 'TEXTAREA', 'SELECT'].includes(target.tagName)
      if (event.key.toLowerCase() === 'n' && !isTyping && !modalOpen) {
        setEditingTodo(null)
        setModalOpen(true)
      }
    }
    window.addEventListener('keydown', handleShortcut)
    return () => window.removeEventListener('keydown', handleShortcut)
  }, [modalOpen, user])

  const counts = useMemo(() => {
    const today = dateKey(new Date())
    return {
      all: todos.filter((todo) => !todo.completed).length,
      today: todos.filter((todo) => !todo.completed && todo.dueDate === today).length,
      upcoming: todos.filter((todo) => !todo.completed && todo.dueDate > today).length,
      completed: todos.filter((todo) => todo.completed).length,
    }
  }, [todos])

  const visibleTodos = useMemo(() => {
    const today = dateKey(new Date())
    return todos
      .filter((todo) => {
        if (filter === 'all') return true
        if (filter === 'today') return todo.dueDate === today && !todo.completed
        if (filter === 'upcoming') return todo.dueDate > today && !todo.completed
        return todo.completed
      })
      .filter((todo) => {
        const term = search.trim().toLowerCase()
        return !term || `${todo.title} ${todo.description} ${todo.category}`.toLowerCase().includes(term)
      })
      .sort((a, b) => {
        if (a.completed !== b.completed) return Number(a.completed) - Number(b.completed)
        if (!a.dueDate) return 1
        if (!b.dueDate) return -1
        return a.dueDate.localeCompare(b.dueDate)
      })
  }, [todos, filter, search])

  const completion = todos.length
    ? Math.round((todos.filter((todo) => todo.completed).length / todos.length) * 100)
    : 0

  const openCreate = () => {
    setEditingTodo(null)
    setModalOpen(true)
  }

  const openEdit = (todo: Todo) => {
    setEditingTodo(todo)
    setMenuOpen(null)
    setModalOpen(true)
  }

  const saveTodo = async (todo: Todo) => {
    const exists = todos.some((item) => item.id === todo.id)
    try {
      const result = exists ? await api.updateTodo(todo) : await api.createTodo(todo)
      setTodos((current) => exists
        ? current.map((item) => item.id === todo.id ? result.todo : item)
        : [result.todo, ...current])
      setModalOpen(false)
      setToast(exists ? 'Tarefa atualizada' : 'Tarefa criada')
    } catch (error) {
      setToast(error instanceof Error ? error.message : 'Erro ao salvar tarefa')
    }
  }

  const toggleTodo = async (id: string) => {
    const current = todos.find((todo) => todo.id === id)
    if (!current) return
    const updated = { ...current, completed: !current.completed }
    setTodos((items) => items.map((todo) => todo.id === id ? updated : todo))

    try {
      await api.updateTodo(updated)
    } catch (error) {
      setTodos((items) => items.map((todo) => todo.id === id ? current : todo))
      setToast(error instanceof Error ? error.message : 'Erro ao atualizar tarefa')
    }
  }

  const deleteTodo = async (id: string) => {
    try {
      await api.deleteTodo(id)
      setTodos((current) => current.filter((todo) => todo.id !== id))
      setMenuOpen(null)
      setToast('Tarefa removida')
    } catch (error) {
      setToast(error instanceof Error ? error.message : 'Erro ao remover tarefa')
    }
  }

  const selectFilter = (next: Filter) => {
    setFilter(next)
    setSidebarOpen(false)
  }

  const handleAuthenticated = async (account: User) => {
    const data = await api.listTodos()
    setUser(account)
    setTodos(data.todos)
  }

  const logout = async () => {
    try {
      await api.logout()
    } finally {
      setUser(null)
      setTodos([])
      setSidebarOpen(false)
    }
  }

  if (authLoading) {
    return (
      <div className="loading-screen">
        <span className="brand-mark"><CheckIcon /></span>
        <p>Carregando seu espaço...</p>
      </div>
    )
  }

  if (!user) {
    return <AuthScreen dark={dark} onToggleTheme={() => setDark(!dark)} onAuthenticated={handleAuthenticated} />
  }

  const initials = user.name
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0])
    .join('')
    .toUpperCase()

  return (
    <div className="app-shell">
      {sidebarOpen && <button className="sidebar-backdrop" aria-label="Fechar menu" onClick={() => setSidebarOpen(false)} />}
      <aside className={`sidebar ${sidebarOpen ? 'sidebar--open' : ''}`}>
        <div className="brand">
          <span className="brand-mark"><CheckIcon /></span>
          <span>Todovist</span>
        </div>

        <button className="new-task-button" onClick={openCreate}>
          <PlusIcon />
          Nova tarefa
          <kbd>N</kbd>
        </button>

        <nav className="navigation" aria-label="Filtros de tarefas">
          <p className="nav-label">Tarefas</p>
          {navItems.map(({ id, label, icon: ItemIcon }) => (
            <button
              key={id}
              className={`nav-item ${filter === id ? 'nav-item--active' : ''}`}
              onClick={() => selectFilter(id)}
            >
              <ItemIcon />
              <span>{label}</span>
              <span className="nav-count">{counts[id]}</span>
            </button>
          ))}
        </nav>

        <div className="sidebar-spacer" />
        <div className="progress-card">
          <div className="progress-header">
            <span>Progresso geral</span>
            <strong>{completion}%</strong>
          </div>
          <div className="progress-track">
            <span style={{ width: `${completion}%` }} />
          </div>
          <p>{counts.completed} de {todos.length} tarefas concluídas</p>
        </div>
        <div className="profile">
          <span className="avatar">{initials}</span>
          <span><strong>{user.name}</strong><small>{user.email}</small></span>
          <button className="logout-button" onClick={logout} aria-label="Sair da conta" title="Sair">
            Sair
          </button>
        </div>
      </aside>

      <main className="main-content">
        <header className="topbar">
          <button className="icon-button menu-button" onClick={() => setSidebarOpen(true)} aria-label="Abrir menu">
            <MenuIcon />
          </button>
          <label className="search-box">
            <SearchIcon />
            <input
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Buscar tarefas..."
            />
            {search && <button onClick={() => setSearch('')} aria-label="Limpar busca"><CloseIcon /></button>}
          </label>
          <button className="icon-button theme-button" onClick={() => setDark(!dark)} aria-label="Alternar tema">
            {dark ? <SunIcon /> : <MoonIcon />}
          </button>
        </header>

        <section className="content">
          <div className="page-heading">
            <div>
              <span className="eyebrow">{filterTitles[filter].eyebrow}</span>
              <h1>{filterTitles[filter].title}</h1>
              <p className="current-date">{formatLongDate()}</p>
            </div>
            <button className="primary-button" onClick={openCreate}><PlusIcon /> Adicionar tarefa</button>
          </div>

          <div className="summary-grid">
            <article className="summary-card summary-card--today">
              <span className="summary-icon"><TodayIcon /></span>
              <span><strong>{counts.today}</strong><small>Para hoje</small></span>
            </article>
            <article className="summary-card">
              <span className="summary-icon"><UpcomingIcon /></span>
              <span><strong>{counts.upcoming}</strong><small>Próximas</small></span>
            </article>
            <article className="summary-card">
              <span className="summary-icon"><CompletedIcon /></span>
              <span><strong>{counts.completed}</strong><small>Concluídas</small></span>
            </article>
          </div>

          <div className="list-header">
            <h2>{search ? `Resultados para “${search}”` : 'Lista de tarefas'}</h2>
            <span>{visibleTodos.length} {visibleTodos.length === 1 ? 'tarefa' : 'tarefas'}</span>
          </div>

          <div className="todo-list">
            {visibleTodos.length > 0 ? visibleTodos.map((todo) => (
              <article className={`todo-card ${todo.completed ? 'todo-card--completed' : ''}`} key={todo.id}>
                <button
                  className="todo-checkbox"
                  onClick={() => toggleTodo(todo.id)}
                  aria-label={todo.completed ? 'Marcar como pendente' : 'Marcar como concluída'}
                >
                  {todo.completed && <CheckIcon />}
                </button>
                <div className="todo-body" onDoubleClick={() => openEdit(todo)}>
                  <div className="todo-title-row">
                    <h3>{todo.title}</h3>
                    <span className={`priority priority--${todo.priority}`}>
                      <FlagIcon /> {priorityLabels[todo.priority]}
                    </span>
                  </div>
                  {todo.description && <p>{todo.description}</p>}
                  <div className="todo-meta">
                    {todo.dueDate && (
                      <span className={todo.dueDate < dateKey(new Date()) && !todo.completed ? 'overdue' : ''}>
                        <CalendarIcon /> {formatDueDate(todo.dueDate)}
                      </span>
                    )}
                    {todo.category && <span className="category-dot"><i /> {todo.category}</span>}
                  </div>
                </div>
                <div className="task-actions">
                  <button className="task-menu-button" onClick={() => setMenuOpen(menuOpen === todo.id ? null : todo.id)} aria-label="Opções">
                    <MoreIcon />
                  </button>
                  {menuOpen === todo.id && (
                    <div className="task-menu">
                      <button onClick={() => openEdit(todo)}><EditIcon /> Editar</button>
                      <button className="danger" onClick={() => deleteTodo(todo.id)}><TrashIcon /> Excluir</button>
                    </div>
                  )}
                </div>
              </article>
            )) : (
              <div className="empty-state">
                <span><CheckIcon /></span>
                <h3>{search ? 'Nenhuma tarefa encontrada' : 'Tudo limpo por aqui'}</h3>
                <p>{search ? 'Tente buscar por outro termo.' : 'Crie uma tarefa para começar a organizar seu dia.'}</p>
                {!search && <button className="primary-button" onClick={openCreate}><PlusIcon /> Criar tarefa</button>}
              </div>
            )}
          </div>
        </section>
      </main>

      {modalOpen && (
        <TodoModal
          todo={editingTodo}
          onClose={() => setModalOpen(false)}
          onSave={saveTodo}
        />
      )}
      {toast && <div className="toast"><CheckIcon /> {toast}</div>}
    </div>
  )
}

interface AuthScreenProps {
  dark: boolean
  onToggleTheme: () => void
  onAuthenticated: (user: User) => Promise<void>
}

function AuthScreen({ dark, onToggleTheme, onAuthenticated }: AuthScreenProps) {
  const [mode, setMode] = useState<'login' | 'register'>('login')
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [submitting, setSubmitting] = useState(false)

  const submit = async (event: React.FormEvent) => {
    event.preventDefault()
    setError('')
    setSubmitting(true)

    try {
      const result = mode === 'login'
        ? await api.login(email, password)
        : await api.register(name, email, password)
      await onAuthenticated(result.user)
    } catch (submitError) {
      setError(submitError instanceof Error ? submitError.message : 'Não foi possível entrar')
    } finally {
      setSubmitting(false)
    }
  }

  const changeMode = () => {
    setMode((current) => current === 'login' ? 'register' : 'login')
    setError('')
  }

  return (
    <main className="auth-screen">
      <button className="icon-button auth-theme-button" onClick={onToggleTheme} aria-label="Alternar tema">
        {dark ? <SunIcon /> : <MoonIcon />}
      </button>
      <section className="auth-card">
        <div className="auth-brand">
          <span className="brand-mark"><CheckIcon /></span>
          <span>Todovist</span>
        </div>
        <span className="eyebrow">{mode === 'login' ? 'Bem-vindo de volta' : 'Crie seu espaço'}</span>
        <h1>{mode === 'login' ? 'Entre na sua conta' : 'Comece a organizar'}</h1>
        <p className="auth-description">
          {mode === 'login'
            ? 'Acesse suas tarefas de qualquer lugar.'
            : 'Seus dados ficam protegidos e vinculados à sua conta.'}
        </p>

        <form onSubmit={submit}>
          {mode === 'register' && (
            <label className="field">
              <span>Nome</span>
              <input
                autoFocus
                autoComplete="name"
                value={name}
                onChange={(event) => setName(event.target.value)}
                placeholder="Seu nome"
                minLength={2}
                maxLength={80}
                required
              />
            </label>
          )}
          <label className="field">
            <span>E-mail</span>
            <input
              autoFocus={mode === 'login'}
              type="email"
              autoComplete="email"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              placeholder="voce@exemplo.com"
              required
            />
          </label>
          <label className="field">
            <span>Senha</span>
            <input
              type="password"
              autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              placeholder="Mínimo de 8 caracteres"
              minLength={8}
              maxLength={128}
              required
            />
          </label>
          {error && <p className="auth-error" role="alert">{error}</p>}
          <button className="primary-button auth-submit" type="submit" disabled={submitting}>
            {submitting ? 'Aguarde...' : mode === 'login' ? 'Entrar' : 'Criar conta'}
          </button>
        </form>

        <p className="auth-switch">
          {mode === 'login' ? 'Ainda não tem conta?' : 'Já tem uma conta?'}
          <button type="button" onClick={changeMode}>
            {mode === 'login' ? 'Criar conta' : 'Entrar'}
          </button>
        </p>
      </section>
    </main>
  )
}

interface TodoModalProps {
  todo: Todo | null
  onClose: () => void
  onSave: (todo: Todo) => void
}

function TodoModal({ todo, onClose, onSave }: TodoModalProps) {
  const [title, setTitle] = useState(todo?.title ?? '')
  const [description, setDescription] = useState(todo?.description ?? '')
  const [dueDate, setDueDate] = useState(todo?.dueDate ?? dateKey(new Date()))
  const [priority, setPriority] = useState<Priority>(todo?.priority ?? 'medium')
  const [category, setCategory] = useState(todo?.category ?? 'Pessoal')

  useEffect(() => {
    const handleKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', handleKey)
    return () => window.removeEventListener('keydown', handleKey)
  }, [onClose])

  const submit = (event: React.FormEvent) => {
    event.preventDefault()
    if (!title.trim()) return
    onSave({
      id: todo?.id ?? crypto.randomUUID(),
      title: title.trim(),
      description: description.trim(),
      dueDate,
      priority,
      category: category.trim(),
      completed: todo?.completed ?? false,
      createdAt: todo?.createdAt ?? new Date().toISOString(),
    })
  }

  return (
    <div className="modal-backdrop" role="presentation" onMouseDown={(event) => event.target === event.currentTarget && onClose()}>
      <div className="modal" role="dialog" aria-modal="true" aria-labelledby="modal-title">
        <div className="modal-header">
          <div>
            <span className="eyebrow">{todo ? 'Editar detalhes' : 'Organize seu dia'}</span>
            <h2 id="modal-title">{todo ? 'Editar tarefa' : 'Nova tarefa'}</h2>
          </div>
          <button className="icon-button" onClick={onClose} aria-label="Fechar"><CloseIcon /></button>
        </div>
        <form onSubmit={submit}>
          <label className="field">
            <span>Título</span>
            <input autoFocus value={title} onChange={(event) => setTitle(event.target.value)} placeholder="O que precisa ser feito?" required />
          </label>
          <label className="field">
            <span>Descrição <small>opcional</small></span>
            <textarea value={description} onChange={(event) => setDescription(event.target.value)} placeholder="Adicione alguns detalhes..." rows={3} />
          </label>
          <div className="form-grid">
            <label className="field">
              <span>Prazo</span>
              <input type="date" value={dueDate} onChange={(event) => setDueDate(event.target.value)} />
            </label>
            <label className="field">
              <span>Categoria</span>
              <input value={category} onChange={(event) => setCategory(event.target.value)} placeholder="Ex.: Trabalho" />
            </label>
          </div>
          <fieldset className="priority-picker">
            <legend>Prioridade</legend>
            <div>
              {(['low', 'medium', 'high'] as Priority[]).map((level) => (
                <button
                  type="button"
                  key={level}
                  className={priority === level ? `selected selected--${level}` : ''}
                  onClick={() => setPriority(level)}
                >
                  <i /> {priorityLabels[level]}
                </button>
              ))}
            </div>
          </fieldset>
          <div className="modal-footer">
            <button type="button" className="secondary-button" onClick={onClose}>Cancelar</button>
            <button type="submit" className="primary-button">{todo ? 'Salvar alterações' : 'Criar tarefa'}</button>
          </div>
        </form>
      </div>
    </div>
  )
}

export default App
