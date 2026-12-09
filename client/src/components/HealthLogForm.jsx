import { useRef, useState } from 'react'
import { Plus, Trash2 } from 'lucide-react'
import { getApiErrorMessage } from '../services/getApiErrorMessage.js'

const severityColors = [
  'var(--ht-severity-1)',
  'var(--ht-severity-2)',
  'var(--ht-severity-3)',
  'var(--ht-severity-4)',
  'var(--ht-severity-5)',
  'var(--ht-severity-6)',
  'var(--ht-severity-7)',
  'var(--ht-severity-8)',
  'var(--ht-severity-9)',
  'var(--ht-severity-10)',
]

function HealthLogForm({ onSubmit, onCancel }) {
  const nextSymptomId = useRef(2)
  const [symptoms, setSymptoms] = useState([{ id: 1, description: '', severity: '1' }])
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

  const addSymptom = () => {
    setSymptoms((current) => [
      ...current,
      { id: nextSymptomId.current++, description: '', severity: '1' },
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

  const getSeverityColor = (severity) =>
    severityColors[Number(severity) - 1] || 'var(--ht-muted)'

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

    setErrors(nextErrors)
    if (Object.keys(nextErrors).length > 0) {
      setStatus({ type: 'error', message: 'Please fix the highlighted fields before saving.' })
      return
    }

    setIsSaving(true)
    try {
      await onSubmit({
        symptoms: symptoms.map(({ description, severity }) => ({
          description: description.trim(),
          severity: Number(severity),
        })),
      })

      setSymptoms([{ id: 1, description: '', severity: '1' }])
      nextSymptomId.current = 2
      setErrors({})
      setStatus({ type: 'success', message: 'Your health update was saved.' })
    } catch (error) {
      setStatus({
        type: 'error',
        message: getApiErrorMessage(
          error,
          'Your health update could not be saved. Please review it and try again.',
        ),
      })
    } finally {
      setIsSaving(false)
    }
  }

  return (
    <form className="health-log-form" onSubmit={handleSubmit} noValidate>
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
            const severityValue = Number(symptom.severity) || 1
            const severityColor = getSeverityColor(severityValue)

            return (
              <div
                className={`entry-row symptom-row${index > 0 ? ' has-remove' : ''}`}
                key={symptom.id}
              >
                <div className="symptom-fields">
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
                        descriptionError
                          ? `symptom-description-error-${symptom.id}`
                          : undefined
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
                    <label
                      className="field-label"
                      id={`symptom-severity-label-${symptom.id}`}
                      htmlFor={`symptom-severity-${symptom.id}`}
                    >
                      Severity
                    </label>
                    <div
                      className={`severity-slider${severityError ? ' invalid' : ''}`}
                      style={{
                        '--severity-color': severityColor,
                        '--severity-progress': `${((severityValue - 1) / 9) * 100}%`,
                        '--severity-fill': severityColor,
                      }}
                    >
                      <div className="severity-slider-track" aria-hidden="true">
                        {Array.from({ length: 10 }, (_, value) => value + 1).map((value) => (
                          <span
                            className={`severity-slider-stop${value <= severityValue ? ' active' : ''}`}
                            key={value}
                            style={{
                              left: `${((value - 1) / 9) * 100}%`,
                              '--stop-color':
                                value <= severityValue ? severityColor : getSeverityColor(value),
                            }}
                          >
                            <span className="severity-slider-dot" />
                            <span className="severity-slider-number">{value}</span>
                          </span>
                        ))}
                      </div>
                      <input
                        className="severity-slider-input"
                        id={`symptom-severity-${symptom.id}`}
                        type="range"
                        name={`symptom-severity-${symptom.id}`}
                        min="1"
                        max="10"
                        step="1"
                        value={severityValue}
                        onChange={(event) =>
                          updateSymptom(symptom.id, 'severity', event.target.value)
                        }
                        aria-labelledby={`symptom-severity-label-${symptom.id}`}
                        aria-valuetext={`${severityValue} out of 10`}
                        aria-invalid={Boolean(severityError)}
                        aria-describedby={[
                          `symptom-severity-help-${symptom.id}`,
                          severityError ? `symptom-severity-error-${symptom.id}` : '',
                        ]
                          .filter(Boolean)
                          .join(' ')}
                      />
                    </div>
                    <p
                      className="severity-instructions"
                      id={`symptom-severity-help-${symptom.id}`}
                    >
                      Severity is a personal rating from 1 (mild) to 10 (severe).
                    </p>
                    {severityError && (
                      <span
                        className="field-error"
                        id={`symptom-severity-error-${symptom.id}`}
                      >
                        {severityError}
                      </span>
                    )}
                  </div>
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
      </fieldset>

      {status.message && (
        <p className={`form-status ${status.type}`} role={status.type === 'error' ? 'alert' : 'status'}>
          {status.message}
        </p>
      )}

      <div className="form-actions">
        <div className="form-action-buttons">
          {onCancel && (
            <button
              className="button button-secondary"
              type="button"
              onClick={onCancel}
              disabled={isSaving}
            >
              Back to Dashboard
            </button>
          )}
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
      </div>
    </form>
  )
}

export default HealthLogForm
