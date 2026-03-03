import { api } from '../lib/api'

export interface Comment {
  id: number
  task_id: number
  user_id: number
  content: string
  created_at: string
  updated_at: string | null
}

export const commentsApi = {
  list: (taskId: number) => api<Comment[]>(`/tasks/${taskId}/comments`),
  add: (taskId: number, content: string) =>
    api<Comment>(`/tasks/${taskId}/comments`, {
      method: 'POST',
      body: JSON.stringify({ content }),
    }),
  update: (taskId: number, commentId: number, content: string) =>
    api<Comment>(`/tasks/${taskId}/comments/${commentId}`, {
      method: 'PATCH',
      body: JSON.stringify({ content }),
    }),
  delete: (taskId: number, commentId: number) =>
    api<void>(`/tasks/${taskId}/comments/${commentId}`, { method: 'DELETE' }),
}
