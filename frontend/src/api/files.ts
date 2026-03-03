import { api, apiFormData, apiBlob } from '../lib/api'

export interface TaskFile {
  id: number
  task_id: number
  filename: string
  content_type: string | null
  file_size: number | null
  created_at: string
}

export const filesApi = {
  list: (taskId: number) => api<TaskFile[]>(`/tasks/${taskId}/files`),
  upload: (taskId: number, files: File[]) => {
    const form = new FormData()
    files.forEach((f) => form.append('files', f))
    return apiFormData<TaskFile[]>(`/tasks/${taskId}/files`, form)
  },
  download: (taskId: number, fileId: number) => apiBlob(`/tasks/${taskId}/files/${fileId}`),
  delete: (taskId: number, fileId: number) =>
    api<void>(`/tasks/${taskId}/files/${fileId}`, { method: 'DELETE' }),
}
