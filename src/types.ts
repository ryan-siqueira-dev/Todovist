export type Priority = 'low' | 'medium' | 'high'
export type Filter = 'all' | 'today' | 'upcoming' | 'completed'

export interface User {
  id: number
  name: string
  email: string
  isAdmin: boolean
}

export interface Todo {
  id: string
  title: string
  description: string
  completed: boolean
  priority: Priority
  dueDate: string
  category: string
  createdAt: string
}

export type TodoInput = Omit<Todo, 'id' | 'createdAt'>

export interface TodoExport {
  version: 1
  application: string
  exportedAt: string
  todos: Todo[]
}

export interface InstanceInfo {
  name: string
  allowRegistration: boolean
  version: string
}

export interface InstanceSettings extends InstanceInfo {
  editable: {
    name: boolean
    allowRegistration: boolean
  }
}
