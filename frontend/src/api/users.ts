import { api } from '../lib/api'

export interface UserListItem {
  id: number
  email: string
  username: string
  full_name: string | null
  is_active: boolean
}

export const usersApi = {
  list: () => api<UserListItem[]>('/users'),
}
