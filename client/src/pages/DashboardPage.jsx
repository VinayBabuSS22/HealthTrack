import { useCallback, useEffect, useMemo, useState } from 'react'
import { Activity, ClipboardPlus } from 'lucide-react'
import { useLocation, useNavigate } from 'react-router-dom'
import HealthHistory from '../components/HealthHistory.jsx'
import SymptomSeverityChart from '../components/SymptomSeverityChart.jsx'
import { useAuth } from '../hooks/useAuth.js'
import {
  getPatientAnalytics,
  getPatientHistory,
  getPatientReport,
} from '../services/healthTrackApi.js'

const dateKeyFormatter = new Intl.DateTimeFormat('en-CA', {
  timeZone: 'Asia/Kolkata',
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
})

function getDateKey(date) {
  const parts = dateKeyFormatter.formatToParts(date)
  const values = Object.fromEntries(parts.map(({ type, value }) => [type, value]))
  return `${values.year}-${values.month}-${values.day}`
}

function getRecentRecords(records, now = new Date()) {
  const [year, month, day] = getDateKey(now).split('-').map(Number)
  const firstDay = new Date(Date.UTC(year, month - 1, day - 29))
    .toISOString()
    .slice(0, 10)
  const lastDay = getDateKey(now)

  return records.filter((record) => {
    const timestamp = new Date(record.timestamp)
    if (Number.isNaN(timestamp.getTime()) || timestamp > now) return false
    const dateKey = getDateKey(timestamp)
    return dateKey >= firstDay && dateKey <= lastDay
  })
}

function getRequestErrorMessage(error, fallback) {
  return (
    error.response?.data?.error?.message ||
    (error.response
      ? fallback
      : 'Could not connect to HealthTrack. Check that the API server is running.')
  )
}

function getGreeting(date = new Date()) {
  const hour = date.getHours()
  if (hour < 12) return 'Good morning'
  if (hour < 18) return 'Good afternoon'
  return 'Good evening'
}

function DashboardPage() {
  const { user, patient } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()
  const [historyRecords, setHistoryRecords] = useState([])
  const [historyStatus, setHistoryStatus] = useState('loading')
  const [historyError, setHistoryError] = useState('')
  const [analyticsData, setAnalyticsData] = useState([])
  const [analyticsStatus, setAnalyticsStatus] = useState('loading')
  const [analyticsError, setAnalyticsError] = useState('')
  const [reportStatus, setReportStatus] = useState('idle')
  const [reportError, setReportError] = useState('')

  const refreshHistory = useCallback(async () => {
    setHistoryStatus('loading')
    setHistoryError('')
    try {
      const records = await getPatientHistory(patient.patientId)
      setHistoryRecords(records)
      setHistoryStatus('ready')
    } catch (error) {
      setHistoryError(getRequestErrorMessage(error, 'Health history could not be loaded.'))
      setHistoryStatus('error')
    }
  }, [patient.patientId])

  const refreshAnalytics = useCallback(async () => {
    setAnalyticsStatus('loading')
    setAnalyticsError('')
    try {
      const points = await getPatientAnalytics(patient.patientId, 30)
      setAnalyticsData(points)
      setAnalyticsStatus('ready')
    } catch (error) {
      setAnalyticsError(
        getRequestErrorMessage(error, 'Symptom severity trends could not be loaded.'),
      )
      setAnalyticsStatus('error')
    }
  }, [patient.patientId])

  useEffect(() => {
    let isActive = true
    Promise.resolve().then(() => {
      if (isActive) {
        void refreshHistory()
        void refreshAnalytics()
      }
    })

    return () => {
      isActive = false
    }
  }, [refreshHistory, refreshAnalytics])

  const recentRecords = useMemo(
    () => getRecentRecords(historyRecords),
    [historyRecords],
  )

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
          ? 'The PDF report could not be generated. Please try again.'
          : 'Could not connect to HealthTrack. Check that the API server is running.',
      )
      setReportStatus('error')
    }
  }

  const firstName = user?.name?.trim().split(/\s+/)[0] || patient.name

  return (
    <div className="dashboard">
      {location.state?.notice && (
        <p className="form-status success dashboard-notice" role="status">
          {location.state.notice}
        </p>
      )}
      <section className="welcome-section" aria-labelledby="welcome-heading">
        <div className="welcome-copy">
          <p className="eyebrow">
            <Activity size={15} aria-hidden="true" />
            PERSONAL HEALTH JOURNAL
          </p>
          <h1 id="welcome-heading">
            {getGreeting()}, {firstName}.
          </h1>
          <p className="welcome-description">
            Here&apos;s an overview of your symptom activity.
          </p>
        </div>
        <button
          className="button button-primary record-symptom-button"
          type="button"
          onClick={() => navigate('/record-symptom')}
        >
          <ClipboardPlus size={16} aria-hidden="true" />
          Record Symptom
        </button>
      </section>

      <SymptomSeverityChart
        data={analyticsData}
        status={analyticsStatus}
        error={analyticsError}
        onRetry={refreshAnalytics}
        onDownloadReport={handleReportDownload}
        reportStatus={reportStatus}
        reportError={reportError}
      />

      <HealthHistory
        title="Recent Symptom Activity"
        description="Symptom records from the last 30 days, oldest first."
        records={recentRecords}
        status={historyStatus}
        error={historyError}
        onRetry={refreshHistory}
        showViewAll
      />

      <footer className="dashboard-footer">
        <span>HealthTrack</span>
        <span>For personal record-keeping</span>
      </footer>
    </div>
  )
}

export default DashboardPage
