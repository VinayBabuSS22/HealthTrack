import { Link } from 'react-router-dom'
import { ClipboardList, LoaderCircle, RefreshCw } from 'lucide-react'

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

function HealthHistory({
  title = 'Your Symptom History',
  description = 'All recorded symptoms, oldest first.',
  records,
  status,
  error,
  onRetry,
  showViewAll = false,
}) {
  const orderedSymptoms = [...records]
    .sort((first, second) => {
      const timeDifference =
        new Date(first.timestamp).getTime() - new Date(second.timestamp).getTime()
      return timeDifference || String(first._id).localeCompare(String(second._id))
    })
    .flatMap((record) =>
      (record.symptoms || []).map((symptom, index) => ({
        key: `${record._id}-${index}`,
        timestamp: record.timestamp,
        description: symptom.description,
        severity: symptom.severity,
      })),
    )

  return (
    <section className="history-section" aria-labelledby="history-heading">
      <header className="history-section-header">
        <div>
          <p className="section-kicker">YOUR JOURNAL</p>
          <h2 id="history-heading">{title}</h2>
          <p className="history-description">{description}</p>
        </div>
        {status === 'ready' && (
          <div className="history-header-actions">
            <span className="history-count">
              {orderedSymptoms.length}{' '}
              {orderedSymptoms.length === 1 ? 'symptom' : 'symptoms'}
            </span>
            {showViewAll && (
              <Link className="text-button view-history-link" to="/history">
                View Full History <span aria-hidden="true">→</span>
              </Link>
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

      {status === 'ready' && orderedSymptoms.length === 0 && (
        <div className="history-empty">
          <span className="history-empty-icon">
            <ClipboardList size={22} aria-hidden="true" />
          </span>
          <h3>No symptom records yet</h3>
          <p>Your recorded symptoms will appear here.</p>
        </div>
      )}

      {status === 'ready' && orderedSymptoms.length > 0 && (
        <div className="history-table-scroll">
          <table className="history-table">
            <thead>
              <tr>
                <th scope="col">Date &amp; Time</th>
                <th scope="col">Symptom</th>
                <th scope="col">Severity</th>
              </tr>
            </thead>
            <tbody>
              {orderedSymptoms.map((symptom) => (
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
