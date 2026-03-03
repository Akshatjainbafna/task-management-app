import { useState } from 'react'
import { Outlet, NavLink, useNavigate } from 'react-router-dom'
import { useDispatch } from 'react-redux'
import { logout } from '../store/slices/authSlice'
import { useAppSelector } from '../hooks/redux'
import ThemeToggle from './ThemeToggle'

export default function Layout() {
  const [navOpen, setNavOpen] = useState(false)
  const dispatch = useDispatch()
  const navigate = useNavigate()
  const user = useAppSelector((s) => s.auth.user)

  const handleLogout = () => {
    setNavOpen(false)
    dispatch(logout())
    navigate('/login')
  }

  const closeNav = () => setNavOpen(false)

  return (
    <div className="layout">
      <header className="header header-wrap" style={{ position: 'sticky', top: 0, zIndex: 1000 }}>
        <h1>Task Management</h1>
        <button
          type="button"
          className="nav-toggle"
          aria-label="Toggle menu"
          onClick={() => setNavOpen((o) => !o)}
        >
          {navOpen ? '✕' : '☰'}
        </button>
        <nav className={`nav ${navOpen ? 'nav-open' : ''}`}>
          <ThemeToggle />
          <NavLink to="/dashboard" className={({ isActive }) => (isActive ? 'active' : '')} onClick={closeNav}>Dashboard</NavLink>
          <NavLink to="/tasks" className={({ isActive }) => (isActive ? 'active' : '')} onClick={closeNav}>Tasks</NavLink>
          <NavLink to="/analytics" className={({ isActive }) => (isActive ? 'active' : '')} onClick={closeNav}>Analytics</NavLink>
          <NavLink to="/profile" className={({ isActive }) => (isActive ? 'active' : '')} onClick={closeNav}>Profile</NavLink>
          <span style={{ color: 'var(--text-muted)', fontSize: '0.875rem', padding: '0.5rem 0.75rem' }}>
            {user?.username}
          </span>
          <button type="button" onClick={handleLogout}>Logout</button>
        </nav>
      </header>
      <main className="main">
        <div className="app">
          <Outlet />
        </div>
      </main>
    </div>
  )
}
