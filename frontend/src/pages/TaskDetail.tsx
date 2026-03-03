import { useState, useEffect, useRef } from 'react'
import { useParams, Link, useNavigate } from 'react-router-dom'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import ReactMarkdown from 'react-markdown'
// @ts-expect-error No default export in dompurify
import DOMPurify from 'dompurify'
import { tasksApi, type Task } from '../api/tasks'
import type { Comment } from '../api/comments'
import type { TaskFile } from '../api/files'
import { commentsApi } from '../api/comments'
import { filesApi } from '../api/files'
import { useAppSelector } from '../hooks/redux'
import CommentForm from '../components/CommentForm'
import FileUpload from '../components/FileUpload'
import { useToast } from '../contexts/ToastContext'

const IMAGE_EXT = /\.(png|jpe?g|gif|webp)$/i
const IMAGE_TYPE = /^image\//

function isImageFile(f: TaskFile): boolean {
  if (f.content_type && IMAGE_TYPE.test(f.content_type)) return true
  return IMAGE_EXT.test(f.filename)
}

function FileThumbnail({
  taskId,
  file,
  onDownload,
}: {
  taskId: number
  file: TaskFile
  onDownload: () => void
}) {
  const [src, setSrc] = useState<string | null>(null)
  const objectUrlRef = useRef<string | null>(null)
  useEffect(() => {
    filesApi.download(taskId, file.id).then((blob) => {
      const url = URL.createObjectURL(blob)
      objectUrlRef.current = url
      setSrc(url)
    }).catch(() => setSrc(null))
    return () => {
      if (objectUrlRef.current) {
        URL.revokeObjectURL(objectUrlRef.current)
        objectUrlRef.current = null
      }
    }
  }, [taskId, file.id])
  if (!src) return <div className="file-thumbnail file-thumbnail-placeholder">Loading...</div>
  return (
    <button type="button" className="file-thumbnail" onClick={onDownload} title={file.filename}>
      <img src={src} alt={file.filename} />
    </button>
  )
}

export default function TaskDetail() {
  const { id } = useParams<{ id: string }>()
  const taskId = Number(id)
  const navigate = useNavigate()
  const queryClient = useQueryClient()
  const currentUserId = useAppSelector((s) => s.auth.user?.id)
  const toast = useToast()

  const deleteTaskMutation = useMutation({
    mutationFn: () => tasksApi.delete(taskId),
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ['tasks'] }); navigate('/tasks') },
    onError: (err: Error) => toast.error(err.message),
  })

  const { data: task, isLoading, error } = useQuery<Task>({
    queryKey: ['task', taskId],
    queryFn: () => tasksApi.get(taskId),
    enabled: !Number.isNaN(taskId),
    staleTime: 5 * 60 * 1000, // 5 min – use cache after first fetch
  })
  const { data: comments } = useQuery<Comment[]>({
    queryKey: ['comments', taskId],
    queryFn: () => commentsApi.list(taskId),
    enabled: !Number.isNaN(taskId),
    staleTime: 5 * 60 * 1000, // 5 min – cache until user adds/edits/deletes comment
  })
  const { data: files } = useQuery<TaskFile[]>({
    queryKey: ['files', taskId],
    queryFn: () => filesApi.list(taskId),
    enabled: !Number.isNaN(taskId),
    staleTime: 5 * 60 * 1000, // 5 min – cache until user uploads/deletes file
  })
  useEffect(() => {
    if (error) toast.error((error as Error).message)
  }, [error, toast])

  if (isLoading || !task) return <div className="loading">Loading...</div>
  if (error) return <div className="error-msg">{(error as Error).message}</div>

  const safeDescription = task.description ? DOMPurify.sanitize(task.description) : ''

  return (
    <>
      <div style={{ marginBottom: '1rem' }}>
        <Link to="/tasks">← Back to tasks</Link>
      </div>
      <div className="card">
        <div className="detail-actions" style={{ justifyContent: 'space-between', alignItems: 'flex-start' }}>
          <h2 style={{ margin: 0 }}>{task.title}</h2>
          <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
            <Link to={`/tasks/${task.id}/edit`} className="btn btn-secondary btn-sm">Edit</Link>
            <button
              type="button"
              className="btn btn-danger btn-sm"
              onClick={() => {
                if (window.confirm('Delete this task? This cannot be undone.')) deleteTaskMutation.mutate()
              }}
            >
              Delete
            </button>
          </div>
        </div>
        <div style={{ marginTop: '0.5rem' }}>
          <span className={`badge badge-${task.status}`}>{task.status}</span>
          <span className={`badge badge-${task.priority}`} style={{ marginLeft: '0.5rem' }}>{task.priority}</span>
          {task.due_date && <span style={{ marginLeft: '0.5rem', color: 'var(--text-muted)' }}>Due: {new Date(task.due_date).toLocaleDateString()}</span>}
        </div>
        {task.description && (
          <div className="markdown-body" style={{ marginTop: '1rem' }}>
            <ReactMarkdown>{safeDescription}</ReactMarkdown>
          </div>
        )}
        {task.tags && (
          <p style={{ marginTop: '0.5rem', fontSize: '0.875rem', color: 'var(--text-muted)' }}>Tags: {task.tags}</p>
        )}
      </div>

      <div className="card">
        <h3 style={{ marginBottom: '0.75rem' }}>Attachments</h3>
        <FileUpload taskId={taskId} />
        {files?.length ? (
          <ul style={{ listStyle: 'none', marginTop: '1rem' }}>
            {files.map((f) => {
              const triggerDownload = () => {
                filesApi.download(taskId, f.id).then((blob) => {
                  const url = URL.createObjectURL(blob)
                  const a = document.createElement('a')
                  a.href = url
                  a.download = f.filename
                  a.click()
                  URL.revokeObjectURL(url)
                })
              }
              return (
                <li key={f.id} className="attachment-row">
                  {isImageFile(f) ? (
                    <FileThumbnail taskId={taskId} file={f} onDownload={triggerDownload} />
                  ) : (
                    <button
                      type="button"
                      className="btn btn-secondary btn-sm"
                      style={{ textAlign: 'left' }}
                      onClick={triggerDownload}
                    >
                      {f.filename}
                    </button>
                  )}
                  <button
                    type="button"
                    className="btn btn-primary btn-sm"
                    onClick={triggerDownload}
                  >
                    Download
                  </button>
                  <button
                    type="button"
                    className="btn btn-danger btn-sm"
                    onClick={() => {
                      if (window.confirm(`Delete "${f.filename}"?`)) {
                        filesApi.delete(taskId, f.id).then(() => queryClient.invalidateQueries({ queryKey: ['files', taskId] })).catch((err: Error) => toast.error(err?.message || 'Failed to delete file'))
                      }
                    }}
                  >
                    Delete
                  </button>
                </li>
              )
            })}
          </ul>
        ) : (
          <p className="empty-state" style={{ padding: '1rem' }}>No files</p>
        )}
      </div>

      <div className="card">
        <h3 style={{ marginBottom: '0.75rem' }}>Comments</h3>
        <CommentForm taskId={taskId} />
        {comments?.length ? (
          <ul style={{ listStyle: 'none', marginTop: '1rem' }}>
            {comments.map((c) => (
              <li key={c.id} style={{ padding: '0.75rem', background: 'var(--bg)', borderRadius: 'var(--radius)', marginBottom: '0.5rem' }}>
                <div className="markdown-body">
                  <ReactMarkdown>{DOMPurify.sanitize(c.content)}</ReactMarkdown>
                </div>
                <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', marginTop: '0.25rem', display: 'flex', alignItems: 'center', gap: '0.5rem', flexWrap: 'wrap' }}>
                  {new Date(c.created_at).toLocaleString()}
                  {c.user_id === currentUserId && (
                    <>
                      <CommentForm taskId={taskId} commentId={c.id} initialContent={c.content} />
                      <button
                        type="button"
                        className="btn btn-danger btn-sm"
                        onClick={() => {
                          if (window.confirm('Delete this comment?')) {
                            commentsApi.delete(taskId, c.id).then(() => queryClient.invalidateQueries({ queryKey: ['comments', taskId] })).catch((err: Error) => toast.error(err?.message || 'Failed to delete comment'))
                          }
                        }}
                      >
                        Delete
                      </button>
                    </>
                  )}
                </div>
              </li>
            ))}
          </ul>
        ) : (
          <p className="empty-state" style={{ padding: '1rem' }}>No comments yet.</p>
        )}
      </div>
    </>
  )
}
