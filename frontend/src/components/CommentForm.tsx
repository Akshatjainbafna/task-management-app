import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { commentsApi } from '../api/comments'
import { commentSchema, type CommentFormValues } from '../lib/validation'
import { useToast } from '../contexts/ToastContext'

interface CommentFormProps {
  taskId: number
  commentId?: number
  initialContent?: string
}

export default function CommentForm({ taskId, commentId, initialContent }: CommentFormProps) {
  const [editing, setEditing] = useState(false)
  const queryClient = useQueryClient()
  const toast = useToast()
  const { register, handleSubmit, reset, formState: { errors } } = useForm<CommentFormValues>({
    resolver: zodResolver(commentSchema),
    defaultValues: { content: initialContent || '' },
  })

  const addMutation = useMutation({
    mutationFn: (content: string) => commentsApi.add(taskId, content),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['comments', taskId] })
      reset({ content: '' })
      toast.success('Comment added')
    },
    onError: (err: Error) => toast.error(err.message),
  })

  const updateMutation = useMutation({
    mutationFn: ({ id, content }: { id: number; content: string }) =>
      commentsApi.update(taskId, id, content),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['comments', taskId] })
      setEditing(false)
      reset({ content: initialContent || '' })
      toast.success('Comment updated')
    },
    onError: (err: Error) => toast.error(err.message),
  })

  if (commentId != null && initialContent != null) {
    if (!editing) {
      return (
        <button type="button" className="btn btn-secondary btn-sm" onClick={() => setEditing(true)} style={{ marginLeft: '0.5rem' }}>
          Edit
        </button>
      )
    }
    return (
      <form
        onSubmit={handleSubmit((data) => updateMutation.mutate({ id: commentId, content: data.content }))}
        style={{ display: 'inline', marginLeft: '0.5rem' }}
      >
        <input {...register('content')} defaultValue={initialContent} style={{ width: 200, padding: '0.25rem' }} />
        {errors.content && <span className="error">{errors.content.message}</span>}
        <button type="submit" className="btn btn-primary btn-sm">Save</button>
        <button type="button" className="btn btn-secondary btn-sm" onClick={() => setEditing(false)}>Cancel</button>
      </form>
    )
  }

  return (
    <form onSubmit={handleSubmit((data) => addMutation.mutate(data.content))} style={{ marginBottom: '1rem' }}>
      <div className="form-group">
        <textarea {...register('content')} rows={3} placeholder="Add a comment (Markdown supported)..." />
        {errors.content && <div className="error">{errors.content.message}</div>}
      </div>
      <button type="submit" className="btn btn-primary" disabled={addMutation.isPending}>
        {addMutation.isPending ? 'Posting...' : 'Add comment'}
      </button>
    </form>
  )
}
