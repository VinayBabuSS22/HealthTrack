import { lazy, Suspense, useCallback, useEffect, useState } from 'react'
import {
  Activity,
  Download,
  HeartPulse,
  LoaderCircle,
  LogOut,
  UserRound,
} from 'lucide-react'
import { Navigate, Route, Routes, useNavigate } from 'react-router-dom'
import HealthHistory from './components/HealthHistory.jsx'
import HealthLogForm from './components/HealthLogForm.jsx'
import { useAuth } from './hooks/useAuth.js'
import SignInPage from './pages/SignInPage.jsx'
import SignUpPage from './pages/SignUpPage.jsx'
import {
  createHealthLog,
  getCurrentPatient,
  getPatientAnalytics,
  getPatientHistory,
  getPatientReport,
} from './services/healthTrackApi.js'
import './App.css'

const SymptomSeverityChart = lazy(
  () => import('./components/SymptomSeverityChart.jsx'),
)

function getProfileErrorMessage(error) {
  return (
    error.response?.data?.error?.message ||
    (error.response
      ? 'The patient profile could not be loaded.'
      : 'Could not connect to HealthTrack. Check that the API server is running.')
  )
}

function getHistoryErrorMessage(error) {
  return (
    error.response?.data?.error?.message ||
    (error.response
      ? 'Health history could not be loaded.'
      : 'Could not connect to HealthTrack. Check that the API server is running.')
  )
}

function getAnalyticsErrorMessage(error) {
  return (
    error.response?.data?.error?.message ||
    (error.response
      ? 'Symptom severity trends could not be loaded.'
      : 'Could not connect to HealthTrack. Check that the API server is running.')
  )
}

function DashboardPage() {
  const { csrfToken, signOut } = useAuth()
  const navigate = useNavigate()
  const [patient, setPatient] = useState(null)
  const [profileStatus, setProfileStatus] = useState('loading')
  const [profileError, setProfileError] = useState('')
  const [historyRecords, setHistoryRecords] = useState([])
  const [historyStatus, setHistoryStatus] = useState('loading')
  const [historyError, setHistoryError] = useState('')
  const [analyticsData, setAnalyticsData] = useState([])
  const [analyticsStatus, setAnalyticsStatus] = useState('loading')
  const [analyticsError, setAnalyticsError] = useState('')
  const [reportStatus, setReportStatus] = useState('idle')
  const [reportError, setReportError] = useState('')
  const [logoutError, setLogoutError] = useState('')

  const refreshHistory = useCallback(async (patientId) => {
    setHistoryStatus('loading')
    setHistoryError('')

    try {
      const records = await getPatientHistory(patientId)
      setHistoryRecords(records)
      setHistoryStatus('ready')
    } catch (error) {
      setHistoryError(getHistoryErrorMessage(error))
      setHistoryStatus('error')
    }
  }, [])

  const refreshAnalytics = useCallback(async (patientId) => {
    setAnalyticsStatus('loading')
    setAnalyticsError('')

    try {
      const points = await getPatientAnalytics(patientId, 30)
      setAnalyticsData(points)
      setAnalyticsStatus('ready')
    } catch (error) {
      setAnalyticsError(getAnalyticsErrorMessage(error))
      setAnalyticsStatus('error')
    }
  }, [])

  const loadPatient = useCallback(async () => {
    setProfileStatus('loading')
    setProfileError('')

    try {
      const currentPatient = await getCurrentPatient()
      setPatient(currentPatient)
      setProfileStatus('ready')
      void refreshHistory(currentPatient.patientId)
      void refreshAnalytics(currentPatient.patientId)
    } catch (error) {
      setProfileError(getProfileErrorMessage(error))
      setProfileStatus('error')
    }
  }, [refreshAnalytics, refreshHistory])

  useEffect(() => {
    let isActive = true

    getCurrentPatient()
      .then((currentPatient) => {
        if (isActive) {
          setPatient(currentPatient)
          setProfileStatus('ready')
          void refreshHistory(currentPatient.patientId)
          void refreshAnalytics(currentPatient.patientId)
        }
      })
      .catch((error) => {
        if (isActive) {
          setProfileError(getProfileErrorMessage(error))
          setProfileStatus('error')
        }
      })

    return () => {
      isActive = false
    }
  }, [refreshAnalytics, refreshHistory])

  const handleLogSubmit = async (healthLog) => {
    await createHealthLog(healthLog, csrfToken)
    void refreshHistory(patient.patientId)
    void refreshAnalytics(patient.patientId)
  }

  const handleReportDownload = async () => {
    setReportStatus('downloading')
    setReportError('')

    try {
      const report = await getPatientReport(patient.patientId, 30)
      const reportUrl = URL.createObjectURL(report)
      const downloadLink = document.createElement('a')
      downloadLink.href = reportUrl
      downloadLink.download = `healthtrack-report-${patient.patientId}.pdf`
      document.body.appendChild(downloadLink)
      downloadLink.click()
      downloadLink.remove()
      window.setTimeout(() => URL.revokeObjectURL(reportUrl), 1000)
      setReportStatus('idle')
    } catch (error) {
      setReportError(
        error.response
          ? 'The health report could not be generated. Please try again.'
          : 'Could not connect to HealthTrack. Check that the API server is running.',
      )
      setReportStatus('error')
    }
  }

  const handleLogout = async () => {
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
        <a className="brand" href="/dashboard#home" aria-label="HealthTrack home">
          <span className="brand-mark">
            <HeartPulse size={21} strokeWidth={2.2} aria-hidden="true" />
          </span>
          <span>HealthTrack</span>
        </a>

        <div className="header-patient" aria-live="polite">
          {profileStatus === 'loading' ? (
            <span className="header-loading">
              <LoaderCircle size={16} className="spin" aria-hidden="true" />
              Loading profile
            </span>
          ) : profileStatus === 'ready' ? (
            <>
              <span className="header-avatar">
                <UserRound size={18} aria-hidden="true" />
              </span>
              <span className="header-patient-copy">
                <strong>{patient.name}</strong>
                <span>{patient.patientId}</span>
              </span>
            </>
          ) : (
            <span className="header-loading">Profile unavailable</span>
          )}
        </div>
        <button
          className="button button-secondary logout-button"
          type="button"
          onClick={handleLogout}
          aria-label="Sign out"
        >
          <LogOut size={15} aria-hidden="true" />
          <span>Sign out</span>
        </button>
      </header>

      <main id="home" className="dashboard">
        {logoutError && (
          <p className="logout-error" role="alert">
            {logoutError}
          </p>
        )}
        <section className="welcome-section" aria-labelledby="welcome-heading">
          <div className="welcome-copy">
            <p className="eyebrow">
              <Activity size={15} aria-hidden="true" />
              PERSONAL HEALTH JOURNAL
            </p>
            <h1 id="welcome-heading">
              {profileStatus === 'ready' ? `Hello, ${patient.name.split(' ')[0]}.` : 'Your health, in focus.'}
            </h1>
            <p className="welcome-description">
              Keep a clear record of how you feel, one day at a time.
            </p>
          </div>
          <div className="welcome-note">
            <span className="welcome-note-icon">
              <HeartPulse size={19} aria-hidden="true" />
            </span>
            <span>Small notes can make a helpful history.</span>
          </div>
        </section>

        {profileStatus === 'loading' && (
          <div className="profile-state" role="status">
            <LoaderCircle size={22} className="spin" aria-hidden="true" />
            <span>Loading your patient profile…</span>
          </div>
        )}

        {profileStatus === 'error' && (
          <section className="profile-error" role="alert">
            <div>
              <h2>We couldn’t load your profile</h2>
              <p>{profileError}</p>
            </div>
            <button className="button button-secondary" type="button" onClick={loadPatient}>
              Try again
            </button>
          </section>
        )}

        {profileStatus === 'ready' && (
          <>
            <div className="dashboard-grid">
              <section className="form-card" aria-labelledby="log-form-heading">
                <div className="card-heading">
                  <div>
                    <p className="section-kicker">HEALTH JOURNAL</p>
                    <h2 id="log-form-heading">Log a health update</h2>
                    <p className="card-description">
                      Record symptoms and how strongly you experienced them.
                    </p>
                  </div>
                  <span className="heading-icon">
                    <Activity size={21} aria-hidden="true" />
                  </span>
                </div>
                <HealthLogForm patient={patient} onSubmit={handleLogSubmit} />
              </section>

              <aside className="dashboard-sidebar" aria-label="Patient information">
                <section className="profile-card">
                  <p className="section-kicker">PATIENT PROFILE</p>
                  <div className="profile-identity">
                    <span className="profile-avatar" aria-hidden="true">
                      <UserRound size={23} />
                    </span>
                    <div>
                      <h2>{patient.name}</h2>
                      <p>Patient ID: {patient.patientId}</p>
                    </div>
                  </div>
                  <p className="profile-card-note">
                    Your health updates are saved to this patient profile.
                  </p>
                </section>

                <section className="guide-card">
                  <div className="guide-heading">
                    <span className="guide-icon">
                      <HeartPulse size={19} aria-hidden="true" />
                    </span>
                    <h2>A helpful health log</h2>
                  </div>
                  <ol className="guide-list">
                    <li>
                      <span>01</span>
                      <p>Describe each symptom in your own words.</p>
                    </li>
                    <li>
                      <span>02</span>
                      <p>Choose a severity from 1 to 10 for each one.</p>
                    </li>
                    <li>
                      <span>03</span>
                      <p>Record how strongly each symptom affected you.</p>
                    </li>
                  </ol>
                </section>

                <section className="disclaimer-card">
                  <p className="disclaimer-title">A note about your entries</p>
                  <p>
                    HealthTrack records information you provide. It does not diagnose
                    conditions or recommend treatment.
                  </p>
                </section>
              </aside>
            </div>
            <Suspense
              fallback={
                <div className="analytics-state" role="status">
                  <LoaderCircle size={20} className="spin" aria-hidden="true" />
                  <span>Loading symptom trends…</span>
                </div>
              }
            >
              <SymptomSeverityChart
                data={analyticsData}
                status={analyticsStatus}
                error={analyticsError}
                onRetry={() => refreshAnalytics(patient.patientId)}
              />
            </Suspense>
            <section className="report-download" aria-labelledby="report-download-heading">
              <div>
                <p className="section-kicker">SHAREABLE SUMMARY</p>
                <h2 id="report-download-heading">Your health report</h2>
                <p className="report-download-description">
                  Download a PDF of your reported health updates from the last 30 days.
                </p>
                {reportStatus === 'error' && (
                  <p className="report-download-error" role="alert">
                    {reportError}
                  </p>
                )}
              </div>
              <button
                className="button button-primary report-download-button"
                type="button"
                onClick={handleReportDownload}
                disabled={reportStatus === 'downloading'}
              >
                {reportStatus === 'downloading' ? (
                  <LoaderCircle size={16} className="spin" aria-hidden="true" />
                ) : (
                  <Download size={16} aria-hidden="true" />
                )}
                {reportStatus === 'downloading'
                  ? 'Preparing report…'
                  : 'Download Health Report'}
              </button>
            </section>
            <HealthHistory
              records={historyRecords}
              status={historyStatus}
              error={historyError}
              onRetry={() => refreshHistory(patient.patientId)}
            />
          </>
        )}

        <footer className="dashboard-footer">
          <span>HealthTrack</span>
          <span>For personal record-keeping</span>
        </footer>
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
        path="/dashboard"
        element={isAuthenticated ? <DashboardPage /> : <Navigate to="/signin" replace />}
      />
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
