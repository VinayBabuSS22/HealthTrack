import { useEffect, useState } from 'react'
import {
  ClipboardPlus,
  HeartPulse,
  History,
  LayoutDashboard,
  LoaderCircle,
  LogOut,
  Menu,
  Settings,
  UserRound,
  X,
} from 'lucide-react'
import {
  Link,
  Navigate,
  NavLink,
  Outlet,
  Route,
  Routes,
  useNavigate,
} from 'react-router-dom'
import { useAuth } from './hooks/useAuth.js'
import FullHistoryPage from './pages/FullHistoryPage.jsx'
import RecordSymptomPage from './pages/RecordSymptomPage.jsx'
import SettingsPage from './pages/SettingsPage.jsx'
import SignInPage from './pages/SignInPage.jsx'
import SignUpPage from './pages/SignUpPage.jsx'
import DashboardPage from './pages/DashboardPage.jsx'
import './App.css'

const navigationItems = [
  { to: '/dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { to: '/record-symptom', label: 'Record Symptom', icon: ClipboardPlus },
  { to: '/history', label: 'Full History', icon: History },
  { to: '/settings', label: 'Settings', icon: Settings },
]

function AuthenticatedLayout() {
  const { patient, signOut } = useAuth()
  const navigate = useNavigate()
  const [sidebarOpen, setSidebarOpen] = useState(false)
  const [logoutError, setLogoutError] = useState('')

  useEffect(() => {
    if (!sidebarOpen) return undefined

    const closeOnEscape = (event) => {
      if (event.key === 'Escape') setSidebarOpen(false)
    }

    window.addEventListener('keydown', closeOnEscape)
    return () => window.removeEventListener('keydown', closeOnEscape)
  }, [sidebarOpen])

  const handleSignOut = async () => {
    setLogoutError('')
    try {
      await signOut()
      navigate('/signin', { replace: true })
    } catch (error) {
      setLogoutError(
        error.response
          ? 'You could not be signed out. Please try again.'
          : 'Could not connect to HealthTrack to end your session.',
      )
    }
  }

  return (
    <div className="app-shell">
      <header className="topbar">
        <button
          className="menu-toggle"
          type="button"
          aria-label={sidebarOpen ? 'Close navigation menu' : 'Open navigation menu'}
          aria-expanded={sidebarOpen}
          aria-controls="app-navigation"
          onClick={() => setSidebarOpen((open) => !open)}
        >
          {sidebarOpen ? <X size={21} /> : <Menu size={21} />}
        </button>
        <Link className="brand" to="/dashboard" aria-label="HealthTrack dashboard">
          <span className="brand-mark">
            <HeartPulse size={21} strokeWidth={2.2} aria-hidden="true" />
          </span>
          <span>HealthTrack</span>
        </Link>
        <div className="header-patient" aria-label="Signed in user">
          <span className="header-avatar">
            <UserRound size={18} aria-hidden="true" />
          </span>
          <span className="header-patient-copy">
            <strong>{patient?.name}</strong>
            <span>{patient?.patientId}</span>
          </span>
        </div>
      </header>

      {sidebarOpen && (
        <button
          className="navigation-backdrop"
          type="button"
          aria-label="Close navigation menu"
          onClick={() => setSidebarOpen(false)}
        />
      )}
      <aside
        id="app-navigation"
        className={`navigation-drawer${sidebarOpen ? ' open' : ''}`}
        aria-label="Main navigation"
        aria-hidden={!sidebarOpen}
      >
        <nav className="navigation-links">
          {navigationItems.map(({ to, label, icon: Icon }) => (
            <NavLink
              key={to}
              to={to}
              end
              className={({ isActive }) =>
                `navigation-link${isActive ? ' active' : ''}`
              }
              onClick={() => setSidebarOpen(false)}
              tabIndex={sidebarOpen ? 0 : -1}
            >
              <Icon size={18} aria-hidden="true" />
              <span>{label}</span>
            </NavLink>
          ))}
        </nav>
        <div className="navigation-footer">
          <button
            className="navigation-link sign-out-link"
            type="button"
            onClick={handleSignOut}
            disabled={!sidebarOpen}
          >
            <LogOut size={18} aria-hidden="true" />
            <span>Sign Out</span>
          </button>
        </div>
      </aside>

      <main className="authenticated-main">
        {logoutError && (
          <p className="logout-error" role="alert">
            {logoutError}
          </p>
        )}
        <Outlet />
      </main>
    </div>
  )
}

function App() {
  const { status, error, refreshAuth } = useAuth()

  if (status === 'loading') {
    return (
      <main className="auth-page" role="status">
        <div className="auth-loading">
          <LoaderCircle size={22} className="spin" aria-hidden="true" />
          <span>Checking your HealthTrack session…</span>
        </div>
      </main>
    )
  }

  if (status === 'error') {
    return (
      <main className="auth-page">
        <section className="auth-card" role="alert">
          <h1>HealthTrack is unavailable</h1>
          <p>{error}</p>
          <button
            className="button button-primary auth-submit"
            type="button"
            onClick={refreshAuth}
          >
            Try again
          </button>
        </section>
      </main>
    )
  }

  const isAuthenticated = status === 'authenticated'

  return (
    <Routes>
      <Route
        path="/signin"
        element={isAuthenticated ? <Navigate to="/dashboard" replace /> : <SignInPage />}
      />
      <Route
        path="/signup"
        element={isAuthenticated ? <Navigate to="/dashboard" replace /> : <SignUpPage />}
      />
      <Route
        element={
          isAuthenticated ? (
            <AuthenticatedLayout />
          ) : (
            <Navigate to="/signin" replace />
          )
        }
      >
        <Route path="/dashboard" element={<DashboardPage />} />
        <Route path="/record-symptom" element={<RecordSymptomPage />} />
        <Route path="/history" element={<FullHistoryPage />} />
        <Route path="/settings" element={<SettingsPage />} />
      </Route>
      <Route
        path="*"
        element={
          <Navigate to={isAuthenticated ? '/dashboard' : '/signin'} replace />
        }
      />
    </Routes>
  )
}

export default App
