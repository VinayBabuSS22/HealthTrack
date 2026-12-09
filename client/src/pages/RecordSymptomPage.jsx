import { NotebookPen } from 'lucide-react'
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
        <div className="card-heading record-card-heading">
          <div className="record-heading-copy">
            <NotebookPen className="record-heading-icon" size={22} aria-hidden="true" />
            <div>
              <h1 id="record-symptom-heading">Record Symptom</h1>
              <p className="card-description">
                Describe how you feel and select a severity from 1 to 10.
              </p>
            </div>
          </div>
          <div className="record-heading-patient" aria-label="Recording for">
            <strong>{patient.name}</strong>
            <span>{patient.patientId}</span>
          </div>
        </div>
        <HealthLogForm
          onSubmit={handleSubmit}
          onCancel={() => navigate('/dashboard')}
        />
      </section>
    </div>
  )
}

export default RecordSymptomPage
