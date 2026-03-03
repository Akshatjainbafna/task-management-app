import { api } from '../lib/api'
import type { User } from '../store/slices/authSlice'

export interface RegisterInput {
  email: string
  username: string
  password: string
  full_name?: string
}

export interface LoginInput {
  username: string
  password: string
}

export interface TokenResponse {
  access_token: string
  token_type: string
}

export const authApi = {
  register: (data: RegisterInput) => api<User>('/auth/register', { method: 'POST', body: JSON.stringify(data) }),
  login: (data: LoginInput) => api<TokenResponse>('/auth/login', { method: 'POST', body: JSON.stringify(data) }),
  getMe: () => api<User>('/auth/me'),
}
