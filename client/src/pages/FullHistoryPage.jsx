import { useCallback, useEffect, useState } from 'react'
import HealthHistory from '../components/HealthHistory.jsx'
import { useAuth } from '../hooks/useAuth.js'
import { getPatientHistory } from '../services/healthTrackApi.js'

function FullHistoryPage() {
  const { patient } = useAuth()
  const [records, setRecords] = useState([])
  const [status, setStatus] = useState('loading')
  const [error, setError] = useState('')

  const loadHistory = useCallback(async () => {
    setStatus('loading')
    setError('')
    try {
      setRecords(await getPatientHistory(patient.patientId))
      setStatus('ready')
    } catch (requestError) {
      setError(
        requestError.response?.data?.error?.message ||
          (requestError.response
            ? 'Symptom history could not be loaded.'
            : 'Could not connect to HealthTrack. Check that the API server is running.'),
      )
      setStatus('error')
    }
  }, [patient.patientId])

  useEffect(() => {
    let isActive = true
    Promise.resolve().then(() => {
      if (isActive) void loadHistory()
    })

    return () => {
      isActive = false
    }
  }, [loadHistory])

  return (
    <div className="dashboard">
      <HealthHistory
        title="Your Symptom History"
        description="All symptom records for your account, oldest first."
        records={records}
        status={status}
        error={error}
        onRetry={loadHistory}
      />
    </div>
  )
}

export default FullHistoryPage
