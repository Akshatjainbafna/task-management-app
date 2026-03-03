import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { Link, useNavigate } from 'react-router-dom'
import { useDispatch } from 'react-redux'
import { useMutation } from '@tanstack/react-query'
import { setCredentials } from '../store/slices/authSlice'
import { authApi, LoginInput } from '../api/auth'
import { loginSchema, type LoginForm } from '../lib/validation'
import ThemeToggle from '../components/ThemeToggle'
import { useToast } from '../contexts/ToastContext'

export default function Login() {
  const navigate = useNavigate()
  const dispatch = useDispatch()
  const toast = useToast()
  const { register, handleSubmit, formState: { errors }, setError } = useForm<LoginForm>({
    resolver: zodResolver(loginSchema),
  })

  const loginMutation = useMutation({
    mutationFn: (data: LoginInput) => authApi.login(data),
    onSuccess: async (tokenData) => {
      localStorage.setItem('token', tokenData.access_token)
      const user = await authApi.getMe()
      dispatch(setCredentials({ user, token: tokenData.access_token }))
      navigate('/dashboard')
    },
    onError: (err: Error) => {
      setError('root', { message: err.message })
      toast.error(err.message)
    },
  })

  return (
    <div className="layout">
      <header className="header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <h1>Task Management</h1>
        <ThemeToggle />
      </header>
      <main className="main" style={{ display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
        <div className="card" style={{ maxWidth: 400, width: '100%' }}>
          <h2>Login</h2>
          <form onSubmit={handleSubmit((data) => loginMutation.mutate(data))}>
            {errors.root && <div className="error-msg">{errors.root.message}</div>}
            <div className="form-group">
              <label htmlFor="username">Username</label>
              <input id="username" {...register('username')} autoComplete="username" />
              {errors.username && <div className="error">{errors.username.message}</div>}
            </div>
            <div className="form-group">
              <label htmlFor="password">Password</label>
              <input id="password" type="password" {...register('password')} autoComplete="current-password" />
              {errors.password && <div className="error">{errors.password.message}</div>}
            </div>
            <button type="submit" className="btn btn-primary" disabled={loginMutation.isPending}>
              {loginMutation.isPending ? 'Logging in...' : 'Login'}
            </button>
          </form>
          <p style={{ marginTop: '1rem', fontSize: '0.875rem' }}>
            Don't have an account? <Link to="/register">Register</Link>
          </p>
        </div>
      </main>
    </div>
  )
}
