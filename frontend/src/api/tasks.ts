import { api, apiBlob } from '../lib/api'

export type TaskStatus = 'todo' | 'in_progress' | 'done'
export type TaskPriority = 'low' | 'medium' | 'high'

export interface Task {
  id: number
  title: string
  description: string | null
  status: TaskStatus
  priority: TaskPriority
  due_date: string | null
  tags: string | null
  created_by: number
  assigned_to: number | null
  created_at: string
  updated_at: string | null
}

export interface TaskCreate {
  title: string
  description?: string
  status?: TaskStatus
  priority?: TaskPriority
  due_date?: string
  tags?: string
  assigned_to?: number
}

export interface TaskListParams {
  skip?: number
  limit?: number
  status?: TaskStatus
  priority?: TaskPriority
  search?: string
  assigned_to_me?: boolean
  sort_by?: string
  sort_order?: string
}

function queryString(params: Record<string, string | number | boolean | undefined>): string {
  const search = new URLSearchParams()
  Object.entries(params).forEach(([k, v]) => {
    if (v !== undefined && v !== '') search.set(k, String(v))
  })
  const q = search.toString()
  return q ? `?${q}` : ''
}

function toRecord(p: TaskListParams | undefined): Record<string, string | number | boolean | undefined> {
  if (!p) return {}
  const r: Record<string, string | number | boolean | undefined> = {
    skip: p.skip,
    limit: p.limit,
    status: p.status,
    priority: p.priority,
    search: p.search,
    sort_by: p.sort_by,
    sort_order: p.sort_order,
  }
  if (p.assigned_to_me === true) r.assigned_to_me = true
  return r
}

export const tasksApi = {
  list: (params?: TaskListParams) =>
    api<Task[]>(`/tasks${queryString(toRecord(params))}`),
  get: (id: number) => api<Task>(`/tasks/${id}`),
  create: (data: TaskCreate) =>
    api<Task>('/tasks', { method: 'POST', body: JSON.stringify(data) }),
  update: (id: number, data: Partial<TaskCreate>) =>
    api<Task>(`/tasks/${id}`, { method: 'PATCH', body: JSON.stringify(data) }),
  delete: (id: number) =>
    api<void>(`/tasks/${id}`, { method: 'DELETE' }),
  bulkCreate: (tasks: TaskCreate[]) =>
    api<Task[]>('/tasks/bulk', { method: 'POST', body: JSON.stringify({ tasks }) }),
  export: () => apiBlob('/tasks/export'),
}
