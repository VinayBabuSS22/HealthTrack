import { useState } from 'react'
import { Eye, EyeOff, HeartPulse, LoaderCircle } from 'lucide-react'
import { Link, useNavigate } from 'react-router-dom'
import { useAuth } from '../hooks/useAuth.js'

function SignInPage() {
  const { signIn } = useAuth()
  const navigate = useNavigate()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [error, setError] = useState('')
  const [isSubmitting, setIsSubmitting] = useState(false)

  const handleSubmit = async (event) => {
    event.preventDefault()
    setError('')

    if (!email.trim() || !password) {
      setError('Enter your email address and password.')
      return
    }

    setIsSubmitting(true)
    try {
      await signIn({ email: email.trim(), password })
      navigate('/dashboard', { replace: true })
    } catch (requestError) {
      setError(
        requestError.response?.data?.error?.message ||
          (requestError.response
            ? 'Sign in failed. Please try again.'
            : 'Could not connect to HealthTrack. Check your connection and try again.'),
      )
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <main className="auth-page">
      <section className="auth-card" aria-labelledby="signin-heading">
        <Link className="auth-brand" to="/signin" aria-label="HealthTrack sign in">
          <span className="brand-mark">
            <HeartPulse size={21} strokeWidth={2.2} aria-hidden="true" />
          </span>
          <span>HealthTrack</span>
        </Link>
        <div className="auth-heading">
          <p className="section-kicker">WELCOME BACK</p>
          <h1 id="signin-heading">Sign in to your account</h1>
          <p>Your private health journal is ready when you are.</p>
        </div>

        <form className="auth-form" onSubmit={handleSubmit} noValidate>
          <div className="auth-field">
            <label htmlFor="signin-email">Email address</label>
            <input
              id="signin-email"
              type="email"
              autoComplete="email"
              maxLength={254}
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              required
            />
          </div>
          <div className="auth-field">
            <label htmlFor="signin-password">Password</label>
            <div className="password-input-wrap">
              <input
                id="signin-password"
                type={showPassword ? 'text' : 'password'}
                autoComplete="current-password"
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                required
              />
              <button
                className="password-visibility"
                type="button"
                onClick={() => setShowPassword((visible) => !visible)}
                aria-label={showPassword ? 'Hide password' : 'Show password'}
              >
                {showPassword ? (
                  <EyeOff size={17} aria-hidden="true" />
                ) : (
                  <Eye size={17} aria-hidden="true" />
                )}
              </button>
            </div>
          </div>

          {error && (
            <p className="auth-error" role="alert">
              {error}
            </p>
          )}

          <button className="button button-primary auth-submit" type="submit" disabled={isSubmitting}>
            {isSubmitting && (
              <LoaderCircle size={16} className="spin" aria-hidden="true" />
            )}
            {isSubmitting ? 'Signing in…' : 'Sign in'}
          </button>
        </form>

        <p className="auth-switch">
          New to HealthTrack? <Link to="/signup">Create an account</Link>
        </p>
      </section>
      <p className="auth-disclaimer">
        HealthTrack records information you provide. It does not diagnose conditions or recommend treatment.
      </p>
    </main>
  )
}

export default SignInPage
