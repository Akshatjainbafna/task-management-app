import { useEffect } from 'react'
import { useParams, useNavigate, Link } from 'react-router-dom'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { tasksApi, type TaskCreate } from '../api/tasks'
import { usersApi } from '../api/users'
import { taskSchema, type TaskFormValues } from '../lib/validation'
import { useToast } from '../contexts/ToastContext'

export default function TaskForm() {
  const { id } = useParams<{ id: string }>()
  const navigate = useNavigate()
  const queryClient = useQueryClient()
  const toast = useToast()
  const isEdit = id !== undefined && id !== 'new'
  const taskId = isEdit ? Number(id) : 0

  const { data: task } = useQuery({
    queryKey: ['task', taskId],
    queryFn: () => tasksApi.get(taskId),
    enabled: isEdit && !Number.isNaN(taskId),
    staleTime: 5 * 60 * 1000, // 5 min – use cache after first fetch
  })

  const { data: users = [] } = useQuery({
    queryKey: ['users'],
    queryFn: () => usersApi.list(),
    staleTime: 5 * 60 * 1000, // 5 min – cache until user list changes
  })

  const { register, handleSubmit, reset, formState: { errors } } = useForm<TaskFormValues>({
    resolver: zodResolver(taskSchema),
    defaultValues: {
      title: '',
      description: '',
      status: 'todo',
      priority: 'medium',
      due_date: '',
      tags: '',
      assigned_to: '',
    },
  })

  useEffect(() => {
    if (task) {
      reset({
        title: task.title,
        description: task.description || '',
        status: task.status,
        priority: task.priority,
        due_date: task.due_date ? task.due_date.slice(0, 16) : '',
        tags: task.tags || '',
        assigned_to: task.assigned_to != null ? String(task.assigned_to) : '',
      })
    }
  }, [task, reset])

  const createMutation = useMutation({
    mutationFn: (data: TaskCreate) => tasksApi.create(data),
    onSuccess: (t) => {
      queryClient.invalidateQueries({ queryKey: ['tasks'] })
      toast.success('Task created')
      navigate(`/tasks/${t.id}`)
    },
    onError: (err: Error) => toast.error(err.message),
  })

  const updateMutation = useMutation({
    mutationFn: (data: Partial<TaskCreate>) => tasksApi.update(taskId, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['task', taskId] })
      queryClient.invalidateQueries({ queryKey: ['tasks'] })
      toast.success('Task updated')
      navigate(`/tasks/${taskId}`)
    },
    onError: (err: Error) => toast.error(err.message),
  })

  const onSubmit = (data: TaskFormValues) => {
    const payload: TaskCreate & { due_date?: string } = {
      title: data.title,
      description: data.description || undefined,
      status: (data.status as 'todo' | 'in_progress' | 'done') || 'todo',
      priority: (data.priority as 'low' | 'medium' | 'high') || 'medium',
      tags: data.tags || undefined,
      assigned_to: data.assigned_to != null && data.assigned_to !== '' ? Number(data.assigned_to) : undefined,
    }
    if (data.due_date) payload.due_date = new Date(data.due_date).toISOString()
    if (isEdit) updateMutation.mutate(payload)
    else createMutation.mutate(payload)
  }

  const mutating = createMutation.isPending || updateMutation.isPending

  return (
    <>
      <div style={{ marginBottom: '1rem' }}>
        <Link to={isEdit ? `/tasks/${taskId}` : '/tasks'}>← Back</Link>
      </div>
      <div className="card">
        <h2>{isEdit ? 'Edit task' : 'New task'}</h2>
        <form onSubmit={handleSubmit(onSubmit)}>
          <div className="form-group">
            <label htmlFor="title">Title *</label>
            <input id="title" {...register('title')} />
            {errors.title && <div className="error">{errors.title.message}</div>}
          </div>
          <div className="form-group">
            <label htmlFor="description">Description (Markdown supported)</label>
            <textarea id="description" rows={4} {...register('description')} />
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))', gap: '1rem' }}>
            <div className="form-group">
              <label>Status</label>
              <select {...register('status')}>
                <option value="todo">Todo</option>
                <option value="in_progress">In progress</option>
                <option value="done">Done</option>
              </select>
            </div>
            <div className="form-group">
              <label>Priority</label>
              <select {...register('priority')}>
                <option value="low">Low</option>
                <option value="medium">Medium</option>
                <option value="high">High</option>
              </select>
            </div>
            <div className="form-group">
              <label>Due date</label>
              <input type="datetime-local" {...register('due_date')} />
            </div>
            <div className="form-group">
              <label htmlFor="assigned_to">Assign to</label>
              <select id="assigned_to" {...register('assigned_to')}>
                <option value="">Unassigned</option>
                {users.map((u) => (
                  <option key={u.id} value={u.id}>
                    {u.full_name || u.username} ({u.username})
                  </option>
                ))}
              </select>
            </div>
          </div>
          <div className="form-group">
            <label htmlFor="tags">Tags (comma-separated)</label>
            <input id="tags" {...register('tags')} placeholder="e.g. bug, frontend" />
          </div>
          <div className="form-actions" style={{ marginTop: '1rem' }}>
            <button type="submit" className="btn btn-primary" disabled={mutating}>
              {mutating ? 'Saving...' : isEdit ? 'Update' : 'Create'}
            </button>
            <Link to={isEdit ? `/tasks/${taskId}` : '/tasks'} className="btn btn-secondary">Cancel</Link>
          </div>
        </form>
      </div>
    </>
  )
}
