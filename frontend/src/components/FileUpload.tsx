import { useState, useCallback } from 'react'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { filesApi } from '../api/files'
import { useToast } from '../contexts/ToastContext'

const MAX_FILE_SIZE_BYTES = 10 * 1024 * 1024 // 10 MB

interface FileUploadProps {
  taskId: number
}

function filterByMaxSize(files: File[], maxBytes: number): { valid: File[]; rejectedNames: string[] } {
  const valid: File[] = []
  const rejectedNames: string[] = []
  for (const f of files) {
    if (f.size <= maxBytes) valid.push(f)
    else rejectedNames.push(f.name)
  }
  return { valid, rejectedNames }
}

export default function FileUpload({ taskId }: FileUploadProps) {
  const [dragOver, setDragOver] = useState(false)
  const [sizeError, setSizeError] = useState<string | null>(null)
  const queryClient = useQueryClient()
  const toast = useToast()

  const uploadMutation = useMutation({
    mutationFn: (files: File[]) => filesApi.upload(taskId, files),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['files', taskId] })
      toast.success('File(s) uploaded')
    },
    onError: (err: Error) => toast.error(err.message),
  })

  const onDrop = useCallback(
    (e: React.DragEvent) => {
      e.preventDefault()
      setDragOver(false)
      setSizeError(null)
      const files = Array.from(e.dataTransfer.files)
      const { valid, rejectedNames } = filterByMaxSize(files, MAX_FILE_SIZE_BYTES)
      if (rejectedNames.length) setSizeError(`Skipped (max 10 MB): ${rejectedNames.join(', ')}`)
      if (valid.length) uploadMutation.mutate(valid)
    },
    [uploadMutation]
  )

  const onDragOver = useCallback((e: React.DragEvent) => {
    e.preventDefault()
    setDragOver(true)
  }, [])

  const onDragLeave = useCallback((e: React.DragEvent) => {
    e.preventDefault()
    setDragOver(false)
  }, [])

  const onFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files ? Array.from(e.target.files) : []
    e.target.value = ''
    setSizeError(null)
    const { valid, rejectedNames } = filterByMaxSize(files, MAX_FILE_SIZE_BYTES)
    if (rejectedNames.length) setSizeError(`Skipped (max 10 MB): ${rejectedNames.join(', ')}`)
    if (valid.length) uploadMutation.mutate(valid)
  }

  return (
    <div
      className={`dropzone ${dragOver ? 'dragover' : ''}`}
      onDrop={onDrop}
      onDragOver={onDragOver}
      onDragLeave={onDragLeave}
      onClick={() => document.getElementById('file-input')?.click()}
    >
      <input
        id="file-input"
        type="file"
        accept=".pdf,.doc,.docx,.txt,.png,.jpg,.jpeg,.gif"
        multiple
        style={{ display: 'none' }}
        onChange={onFileSelect}
      />
      <p>Drag and drop files here, or click to select (max 10 MB per file)</p>
      {uploadMutation.isPending && <p style={{ marginTop: '0.5rem', fontSize: '0.875rem' }}>Uploading...</p>}
      {uploadMutation.isError && (
        <p style={{ marginTop: '0.5rem', fontSize: '0.875rem', color: 'var(--danger)' }}>
          {(uploadMutation.error as Error).message}
        </p>
      )}
      {sizeError && (
        <p style={{ marginTop: '0.5rem', fontSize: '0.875rem', color: 'var(--danger)' }}>{sizeError}</p>
      )}
    </div>
  )
}
