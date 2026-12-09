import { Activity } from 'lucide-react'
import { useNavigate } from 'react-router-dom'
import HealthLogForm from '../components/HealthLogForm.jsx'
import { useAuth } from '../hooks/useAuth.js'
import { createHealthLog } from '../services/healthTrackApi.js'

function RecordSymptomPage() {
  const { patient, csrfToken } = useAuth()
  const navigate = useNavigate()

  const handleSubmit = async (healthLog) => {
    await createHealthLog(healthLog, csrfToken)
    navigate('/dashboard', {
      replace: true,
      state: { notice: 'Your symptom record was saved successfully.' },
    })
  }

  return (
    <div className="dashboard record-page">
      <section className="form-card" aria-labelledby="record-symptom-heading">
        <div className="card-heading">
          <div>
            <p className="section-kicker">HEALTH JOURNAL</p>
            <h1 id="record-symptom-heading">Record Symptom</h1>
            <p className="card-description">
              Describe how you feel and select a severity from 1 to 10.
            </p>
          </div>
          <span className="heading-icon">
            <Activity size={21} aria-hidden="true" />
          </span>
        </div>
        <HealthLogForm
          patient={patient}
          onSubmit={handleSubmit}
          onCancel={() => navigate('/dashboard')}
        />
      </section>
    </div>
  )
}

export default RecordSymptomPage
