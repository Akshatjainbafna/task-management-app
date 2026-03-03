import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { Link, useNavigate } from 'react-router-dom'
import { useDispatch } from 'react-redux'
import { useMutation } from '@tanstack/react-query'
import { setCredentials } from '../store/slices/authSlice'
import { authApi, RegisterInput } from '../api/auth'
import { registerSchema, type RegisterForm } from '../lib/validation'
import ThemeToggle from '../components/ThemeToggle'
import { useToast } from '../contexts/ToastContext'

export default function Register() {
  const navigate = useNavigate()
  const dispatch = useDispatch()
  const toast = useToast()
  const { register, handleSubmit, formState: { errors }, setError } = useForm<RegisterForm>({
    resolver: zodResolver(registerSchema),
  })

  const registerMutation = useMutation({
    mutationFn: (data: RegisterInput) => authApi.register(data),
    onError: (err: Error) => {
      setError('root', { message: err.message })
      toast.error(err.message)
    },
  })

  const onSubmit = async (data: RegisterForm) => {
    await registerMutation.mutateAsync(data)
    const tokenRes = await authApi.login({ username: data.username, password: data.password })
    localStorage.setItem('token', tokenRes.access_token)
    const me = await authApi.getMe()
    dispatch(setCredentials({ user: me, token: tokenRes.access_token }))
    navigate('/dashboard')
  }

  return (
    <div className="layout">
      <header className="header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <h1>Task Management</h1>
        <ThemeToggle />
      </header>
      <main className="main" style={{ display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
        <div className="card" style={{ maxWidth: 400, width: '100%' }}>
          <h2>Register</h2>
          <form onSubmit={handleSubmit(onSubmit)}>
            {errors.root && <div className="error-msg">{errors.root.message}</div>}
            <div className="form-group">
              <label htmlFor="email">Email</label>
              <input id="email" type="email" {...register('email')} autoComplete="email" />
              {errors.email && <div className="error">{errors.email.message}</div>}
            </div>
            <div className="form-group">
              <label htmlFor="username">Username</label>
              <input id="username" {...register('username')} autoComplete="username" />
              {errors.username && <div className="error">{errors.username.message}</div>}
            </div>
            <div className="form-group">
              <label htmlFor="password">Password</label>
              <input id="password" type="password" {...register('password')} autoComplete="new-password" />
              {errors.password && <div className="error">{errors.password.message}</div>}
            </div>
            <div className="form-group">
              <label htmlFor="full_name">Full name (optional)</label>
              <input id="full_name" {...register('full_name')} />
            </div>
            <button type="submit" className="btn btn-primary" disabled={registerMutation.isPending}>
              {registerMutation.isPending ? 'Creating account...' : 'Register'}
            </button>
          </form>
          <p style={{ marginTop: '1rem', fontSize: '0.875rem' }}>
            Already have an account? <Link to="/login">Login</Link>
          </p>
        </div>
      </main>
    </div>
  )
}
