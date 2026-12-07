import { useRef, useState } from 'react'
import { Plus, Trash2 } from 'lucide-react'

function getSubmissionError(error) {
  if (error.response?.data?.error?.message) {
    return error.response.data.error.message
  }

  if (error.response) {
    return 'Your health update could not be saved. Please review it and try again.'
  }

  return 'Could not connect to HealthTrack. Your entries are still here; check your connection and try again.'
}

function HealthLogForm({ patient, onSubmit }) {
  const nextSymptomId = useRef(2)
  const nextMedicineId = useRef(1)
  const [symptoms, setSymptoms] = useState([{ id: 1, description: '', severity: '' }])
  const [medicines, setMedicines] = useState([])
  const [errors, setErrors] = useState({})
  const [status, setStatus] = useState({ type: '', message: '' })
  const [isSaving, setIsSaving] = useState(false)

  const updateSymptom = (id, field, value) => {
    setSymptoms((current) =>
      current.map((symptom) =>
        symptom.id === id ? { ...symptom, [field]: value } : symptom,
      ),
    )
    setErrors((current) => {
      const next = { ...current }
      delete next[`symptom-${id}-${field}`]
      return next
    })
    setStatus({ type: '', message: '' })
  }

  const updateMedicine = (id, field, value) => {
    setMedicines((current) =>
      current.map((medicine) =>
        medicine.id === id ? { ...medicine, [field]: value } : medicine,
      ),
    )
    setErrors((current) => {
      const next = { ...current }
      delete next[`medicine-${id}-name`]
      return next
    })
    setStatus({ type: '', message: '' })
  }

  const addSymptom = () => {
    setSymptoms((current) => [
      ...current,
      { id: nextSymptomId.current++, description: '', severity: '' },
    ])
    setStatus({ type: '', message: '' })
  }

  const removeSymptom = (id) => {
    setSymptoms((current) => current.filter((symptom) => symptom.id !== id))
    setErrors((current) => {
      const next = { ...current }
      delete next[`symptom-${id}-description`]
      delete next[`symptom-${id}-severity`]
      return next
    })
  }

  const addMedicine = () => {
    setMedicines((current) => [
      ...current,
      { id: nextMedicineId.current++, name: '', dosage: '', notes: '' },
    ])
    setStatus({ type: '', message: '' })
  }

  const removeMedicine = (id) => {
    setMedicines((current) => current.filter((medicine) => medicine.id !== id))
    setErrors((current) => {
      const next = { ...current }
      delete next[`medicine-${id}-name`]
      return next
    })
  }

  const handleSubmit = async (event) => {
    event.preventDefault()
    setStatus({ type: '', message: '' })

    const nextErrors = {}
    symptoms.forEach((symptom) => {
      if (!symptom.description.trim()) {
        nextErrors[`symptom-${symptom.id}-description`] = 'Enter a symptom description.'
      }

      const severity = Number(symptom.severity)
      if (!symptom.severity || !Number.isInteger(severity) || severity < 1 || severity > 10) {
        nextErrors[`symptom-${symptom.id}-severity`] = 'Choose a severity from 1 to 10.'
      }
    })

    medicines.forEach((medicine) => {
      if (!medicine.name.trim()) {
        nextErrors[`medicine-${medicine.id}-name`] = 'Enter a medicine name or remove this row.'
      }
    })

    setErrors(nextErrors)
    if (Object.keys(nextErrors).length > 0) {
      setStatus({ type: 'error', message: 'Please fix the highlighted fields before saving.' })
      return
    }

    setIsSaving(true)
    try {
      await onSubmit({
        patientId: patient.patientId,
        symptoms: symptoms.map(({ description, severity }) => ({
          description: description.trim(),
          severity: Number(severity),
        })),
        medicines: medicines.map(({ name, dosage, notes }) => ({
          name: name.trim(),
          ...(dosage.trim() ? { dosage: dosage.trim() } : {}),
          ...(notes.trim() ? { notes: notes.trim() } : {}),
        })),
      })

      setSymptoms([{ id: 1, description: '', severity: '' }])
      nextSymptomId.current = 2
      setMedicines([])
      nextMedicineId.current = 1
      setErrors({})
      setStatus({ type: 'success', message: 'Your health update was saved.' })
    } catch (error) {
      setStatus({ type: 'error', message: getSubmissionError(error) })
    } finally {
      setIsSaving(false)
    }
  }

  return (
    <form className="health-log-form" onSubmit={handleSubmit} noValidate>
      <section className="form-patient-context" aria-label="Patient details">
        <span className="context-label">Recording for</span>
        <span className="context-name">{patient.name}</span>
        <span className="context-id">{patient.patientId}</span>
      </section>

      <fieldset className="form-fieldset" disabled={isSaving}>
        <legend className="sr-only">Health update details</legend>
        <div className="form-section-heading">
          <div>
            <h3>Symptoms</h3>
            <p>Add one or more symptoms and rate each one.</p>
          </div>
          <span className="required-note">Required</span>
        </div>

        <div className="symptom-list">
          {symptoms.map((symptom, index) => {
            const descriptionError = errors[`symptom-${symptom.id}-description`]
            const severityError = errors[`symptom-${symptom.id}-severity`]

            return (
              <div className="entry-row symptom-row" key={symptom.id}>
                <div className="field-group">
                  <label htmlFor={`symptom-description-${symptom.id}`}>
                    Symptom {index + 1}
                  </label>
                  <input
                    id={`symptom-description-${symptom.id}`}
                    type="text"
                    maxLength={120}
                    autoComplete="off"
                    placeholder="e.g. Headache"
                    value={symptom.description}
                    onChange={(event) =>
                      updateSymptom(symptom.id, 'description', event.target.value)
                    }
                    aria-invalid={Boolean(descriptionError)}
                    aria-describedby={
                      descriptionError ? `symptom-description-error-${symptom.id}` : undefined
                    }
                  />
                  {descriptionError && (
                    <span
                      className="field-error"
                      id={`symptom-description-error-${symptom.id}`}
                    >
                      {descriptionError}
                    </span>
                  )}
                </div>

                <div className="field-group severity-field">
                  <label htmlFor={`symptom-severity-${symptom.id}`}>Severity</label>
                  <select
                    id={`symptom-severity-${symptom.id}`}
                    value={symptom.severity}
                    onChange={(event) =>
                      updateSymptom(symptom.id, 'severity', event.target.value)
                    }
                    aria-invalid={Boolean(severityError)}
                    aria-describedby={
                      severityError ? `symptom-severity-error-${symptom.id}` : undefined
                    }
                  >
                    <option value="">Select</option>
                    {Array.from({ length: 10 }, (_, value) => value + 1).map((value) => (
                      <option key={value} value={value}>
                        {value}
                      </option>
                    ))}
                  </select>
                  {severityError && (
                    <span
                      className="field-error"
                      id={`symptom-severity-error-${symptom.id}`}
                    >
                      {severityError}
                    </span>
                  )}
                </div>

                {index > 0 && (
                  <button
                    className="icon-button remove-button"
                    type="button"
                    onClick={() => removeSymptom(symptom.id)}
                    aria-label={`Remove symptom ${index + 1}`}
                    title="Remove symptom"
                  >
                    <Trash2 size={17} aria-hidden="true" />
                  </button>
                )}
              </div>
            )
          })}
        </div>

        <button className="text-button add-button" type="button" onClick={addSymptom}>
          <Plus size={17} aria-hidden="true" />
          Add another symptom
        </button>

        <div className="form-divider" />

        <div className="form-section-heading medicine-heading">
          <div>
            <h3>Medicines Used <span>(Optional)</span></h3>
            <p>Include medicines you used, if you’d like to record them.</p>
          </div>
        </div>

        {medicines.length > 0 && (
          <div className="medicine-list">
            {medicines.map((medicine, index) => {
              const nameError = errors[`medicine-${medicine.id}-name`]

              return (
                <div className="medicine-entry" key={medicine.id}>
                  <div className="medicine-entry-heading">
                    <span>Medicine {index + 1}</span>
                    <button
                      className="text-button remove-medicine-button"
                      type="button"
                      onClick={() => removeMedicine(medicine.id)}
                      aria-label={`Remove medicine ${index + 1}`}
                    >
                      <Trash2 size={15} aria-hidden="true" />
                      Remove
                    </button>
                  </div>
                  <div className="medicine-fields">
                    <div className="field-group">
                      <label htmlFor={`medicine-name-${medicine.id}`}>Medicine name</label>
                      <input
                        id={`medicine-name-${medicine.id}`}
                        type="text"
                        maxLength={100}
                        autoComplete="off"
                        placeholder="e.g. Paracetamol"
                        value={medicine.name}
                        onChange={(event) =>
                          updateMedicine(medicine.id, 'name', event.target.value)
                        }
                        aria-invalid={Boolean(nameError)}
                        aria-describedby={
                          nameError ? `medicine-name-error-${medicine.id}` : undefined
                        }
                      />
                      {nameError && (
                        <span
                          className="field-error"
                          id={`medicine-name-error-${medicine.id}`}
                        >
                          {nameError}
                        </span>
                      )}
                    </div>
                    <div className="field-group">
                      <label htmlFor={`medicine-dosage-${medicine.id}`}>
                        Dosage <span className="optional-label">Optional</span>
                      </label>
                      <input
                        id={`medicine-dosage-${medicine.id}`}
                        type="text"
                        maxLength={100}
                        placeholder="e.g. 500 mg"
                        value={medicine.dosage}
                        onChange={(event) =>
                          updateMedicine(medicine.id, 'dosage', event.target.value)
                        }
                      />
                    </div>
                    <div className="field-group medicine-notes-field">
                      <label htmlFor={`medicine-notes-${medicine.id}`}>
                        Notes <span className="optional-label">Optional</span>
                      </label>
                      <textarea
                        id={`medicine-notes-${medicine.id}`}
                        rows="2"
                        maxLength={300}
                        placeholder="Add a note if helpful"
                        value={medicine.notes}
                        onChange={(event) =>
                          updateMedicine(medicine.id, 'notes', event.target.value)
                        }
                      />
                    </div>
                  </div>
                </div>
              )
            })}
          </div>
        )}

        <button className="text-button add-button medicine-add-button" type="button" onClick={addMedicine}>
          <Plus size={17} aria-hidden="true" />
          Add medicine
        </button>
      </fieldset>

      {status.message && (
        <p className={`form-status ${status.type}`} role={status.type === 'error' ? 'alert' : 'status'}>
          {status.message}
        </p>
      )}

      <div className="form-actions">
        <p>Severity is a personal rating from 1 (mild) to 10 (severe).</p>
        <button className="button button-primary submit-button" type="submit" disabled={isSaving}>
          {isSaving ? (
            <>
              <span className="button-spinner" aria-hidden="true" />
              Saving…
            </>
          ) : (
            <>
              Save health update
              <span aria-hidden="true">→</span>
            </>
          )}
        </button>
      </div>
    </form>
  )
}

export default HealthLogForm
