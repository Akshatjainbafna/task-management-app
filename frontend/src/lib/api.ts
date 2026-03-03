import { store } from '../store'
import { logout } from '../store/slices/authSlice'

const API_BASE = '/api'

function getToken(): string | null {
  return localStorage.getItem('token')
}

function handleUnauthorized(): void {
  store.dispatch(logout())
  window.location.href = '/login'
}

export async function api<T>(
  path: string,
  options: RequestInit = {}
): Promise<T> {
  const token = getToken()
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...(options.headers as Record<string, string>),
  }
  if (token) {
    headers['Authorization'] = `Bearer ${token}`
  }
  const res = await fetch(`${API_BASE}${path}`, {
    ...options,
    headers,
  })
  if (res.status === 401) {
    handleUnauthorized()
    throw new Error('Unauthorized')
  }
  if (res.status === 204) {
    return undefined as T
  }
  const data = await res.json().catch(() => ({}))
  if (!res.ok) {
    const msg = Array.isArray(data.detail)
      ? data.detail.map((d: { msg?: string }) => d.msg).filter(Boolean).join(', ') || res.statusText
      : (typeof data.detail === 'string' ? data.detail : data.detail?.msg) || res.statusText
    throw new Error(msg || 'Request failed')
  }
  return data as T
}

export async function apiFormData<T>(path: string, formData: FormData): Promise<T> {
  const token = getToken()
  const headers: Record<string, string> = {}
  if (token) {
    headers['Authorization'] = `Bearer ${token}`
  }
  const res = await fetch(`${API_BASE}${path}`, {
    method: 'POST',
    body: formData,
    headers,
  })
  if (res.status === 401) {
    handleUnauthorized()
    throw new Error('Unauthorized')
  }
  if (res.status === 204) {
    return undefined as T
  }
  const data = await res.json().catch(() => ({}))
  if (!res.ok) {
    const msg = Array.isArray(data.detail)
      ? data.detail.map((d: { msg?: string }) => d.msg).filter(Boolean).join(', ')
      : (typeof data.detail === 'string' ? data.detail : data.detail?.msg) || res.statusText
    throw new Error(msg || 'Request failed')
  }
  return data as T
}

export async function apiBlob(path: string): Promise<Blob> {
  const token = getToken()
  const headers: Record<string, string> = {}
  if (token) {
    headers['Authorization'] = `Bearer ${token}`
  }
  const res = await fetch(`${API_BASE}${path}`, { headers })
  if (res.status === 401) {
    handleUnauthorized()
    throw new Error('Unauthorized')
  }
  if (!res.ok) {
    const text = await res.text()
    throw new Error(text || 'Download failed')
  }
  return res.blob()
}
