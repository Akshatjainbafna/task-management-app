import { useEffect } from 'react'
import { useQuery } from '@tanstack/react-query'
import { authApi } from '../api/auth'
import { useAppSelector } from '../hooks/redux'
import { useToast } from '../contexts/ToastContext'

export default function Profile() {
  const user = useAppSelector((s) => s.auth.user)
  const toast = useToast()
  const { data: profile, isLoading, error } = useQuery({
    queryKey: ['profile'],
    queryFn: () => authApi.getMe(),
    initialData: user ?? undefined,
  })

  useEffect(() => {
    if (error) toast.error((error as Error).message)
  }, [error, toast])

  if (isLoading && !profile) return <div className="loading">Loading profile...</div>
  if (error) return <div className="error-msg">{(error as Error).message}</div>
  if (!profile) return null

  return (
    <>
      <h2>Profile</h2>
      <div className="card" style={{ maxWidth: 400 }}>
        <div className="form-group">
          <label>Username</label>
          <p>{profile.username}</p>
        </div>
        <div className="form-group">
          <label>Email</label>
          <p>{profile.email}</p>
        </div>
        <div className="form-group">
          <label>Full name</label>
          <p>{profile.full_name || '—'}</p>
        </div>
      </div>
    </>
  )
}
