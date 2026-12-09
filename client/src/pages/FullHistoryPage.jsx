import { useCallback, useEffect, useState } from 'react'
import HealthHistory from '../components/HealthHistory.jsx'
import ScrollNavigationButtons from '../components/ScrollNavigationButtons.jsx'
import { useAuth } from '../hooks/useAuth.js'
import { getPatientHistory } from '../services/healthTrackApi.js'
import { getApiErrorMessage } from '../services/getApiErrorMessage.js'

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
      setError(getApiErrorMessage(requestError, 'Symptom history could not be loaded.'))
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
        description="All symptom records for your account"
        patientName={patient?.name}
        records={records}
        status={status}
        error={error}
        onRetry={loadHistory}
        showKicker={false}
        showFilter
      />
      <ScrollNavigationButtons />
    </div>
  )
}

export default FullHistoryPage
