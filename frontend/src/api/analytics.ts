import { api } from '../lib/api'

export interface OverviewResponse {
  total_tasks: number
  by_status: Record<string, number>
  by_priority: Record<string, number>
}

export interface PerformanceResponse {
  tasks_created: number
  tasks_assigned: number
  tasks_completed: number
  completion_rate: number
}

export interface TrendsResponse {
  period_days: number
  tasks_by_day: { date: string; count: number }[]
}

export const analyticsApi = {
  overview: () => api<OverviewResponse>('/analytics/overview'),
  performance: () => api<PerformanceResponse>('/analytics/performance'),
  trends: (days?: number) =>
    api<TrendsResponse>(`/analytics/trends${days != null ? `?days=${days}` : ''}`),
}
