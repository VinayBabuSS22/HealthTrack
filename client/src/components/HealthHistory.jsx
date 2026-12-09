import { useMemo } from 'react'
import { Link } from 'react-router-dom'
import { ClipboardList, Filter, LoaderCircle, RefreshCw } from 'lucide-react'

const dateFormatter = new Intl.DateTimeFormat('en-IN', {
  timeZone: 'Asia/Kolkata',
  day: 'numeric',
  month: 'short',
  year: 'numeric',
})

const timeFormatter = new Intl.DateTimeFormat('en-IN', {
  timeZone: 'Asia/Kolkata',
  hour: 'numeric',
  minute: '2-digit',
})

function formatTimestamp(timestamp) {
  const date = new Date(timestamp)
  if (Number.isNaN(date.getTime())) return 'Date unavailable'
  return `${dateFormatter.format(date)}, ${timeFormatter.format(date)} IST`
}

function getSymptomLabel(description, patientName) {
  let label = String(description || '').trim()

  if (patientName?.trim()) {
    const escapedName = patientName.trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
    label = label.replace(new RegExp(`^${escapedName}\\s*[-–—:]\\s*`, 'i'), '')
  }

  label = label.replace(/^TEST(?:\s+SEED)?\s*-\s*/i, '').trim()
  return label || description
}

function HealthHistory({
  title = 'Your Symptom History',
  description = 'All recorded symptoms, oldest first.',
  patientName,
  records,
  status,
  error,
  onRetry,
  showViewAll = false,
  showKicker = true,
  showColumnHeaders = true,
  sortOrder = 'asc',
  showFilter = false,
}) {
  const sortDirection = sortOrder === 'desc' ? -1 : 1
  const allSymptoms = useMemo(
    () =>
      [...records]
        .sort((first, second) => {
          const timeDifference =
            new Date(first.timestamp).getTime() - new Date(second.timestamp).getTime()
          return (
            sortDirection *
            (timeDifference || String(first._id).localeCompare(String(second._id)))
          )
        })
        .flatMap((record) =>
          (record.symptoms || []).map((symptom, index) => ({
            key: `${record._id}-${index}`,
            timestamp: record.timestamp,
            description: getSymptomLabel(symptom.description, patientName),
            severity: symptom.severity,
          })),
        ),
    [patientName, records, sortDirection],
  )
  return (
    <section className="history-section" aria-labelledby="history-heading">
      <header className="history-section-header">
        <div className="history-header-copy">
          {showKicker && <p className="section-kicker">YOUR JOURNAL</p>}
          <div className="history-title-row">
            <h2 id="history-heading">{title}</h2>
          </div>
          <p className="history-description">{description}</p>
        </div>
        {(showFilter || (status === 'ready' && showViewAll)) && (
          <div className="history-header-actions">
            {showFilter && (
              <div className="history-filter">
                <span
                  className="history-filter-trigger active"
                  aria-hidden="true"
                  title="Filter"
                >
                  <Filter size={17} aria-hidden="true" />
                </span>
              </div>
            )}
            {showViewAll && (
              status === 'ready' && (
                <Link className="text-button view-history-link" to="/history">
                  View Full History <span aria-hidden="true">→</span>
                </Link>
              )
            )}
          </div>
        )}
      </header>

      {status === 'loading' && (
        <div className="history-state" role="status">
          <LoaderCircle size={19} className="spin" aria-hidden="true" />
          <span>Loading symptom records…</span>
        </div>
      )}

      {status === 'error' && (
        <div className="history-error" role="alert">
          <p>{error}</p>
          <button
            className="text-button"
            type="button"
            onClick={onRetry}
            aria-label="Retry loading symptom history"
          >
            <RefreshCw size={15} aria-hidden="true" />
            Try again
          </button>
        </div>
      )}

      {status === 'ready' && allSymptoms.length === 0 && (
        <div className="history-empty">
          <span className="history-empty-icon">
            <ClipboardList size={22} aria-hidden="true" />
          </span>
          <h3>No symptom records yet</h3>
          <p>Your recorded symptoms will appear here.</p>
        </div>
      )}

      {status === 'ready' && allSymptoms.length > 0 && (
        <div className="history-table-scroll">
          <table className="history-table">
            {showColumnHeaders && (
              <thead>
                <tr>
                  <th scope="col">Date &amp; Time</th>
                  <th scope="col">Symptom</th>
                  <th scope="col">Severity</th>
                </tr>
              </thead>
            )}
            <tbody>
              {allSymptoms.map((symptom) => (
                <tr key={symptom.key}>
                  <td>{formatTimestamp(symptom.timestamp)}</td>
                  <td>{symptom.description}</td>
                  <td>
                    <span className="severity-value">{symptom.severity}/10</span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  )
}

export default HealthHistory
