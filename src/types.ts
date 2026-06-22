export type Priority = 'low' | 'medium' | 'high'
export type Filter = 'all' | 'today' | 'upcoming' | 'completed'

export interface User {
  id: number
  name: string
  email: string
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
