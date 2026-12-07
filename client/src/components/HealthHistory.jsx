import {
  Activity,
  CalendarDays,
  Clock3,
  ClipboardList,
  LoaderCircle,
  Pill,
  RefreshCw,
} from 'lucide-react'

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
  if (Number.isNaN(date.getTime())) {
    return { date: 'Date unavailable', time: '' }
  }

  return {
    date: dateFormatter.format(date),
    time: timeFormatter.format(date),
  }
}

function HealthHistory({ records, status, error, onRetry }) {
  const orderedRecords = [...records].sort(
    (first, second) => new Date(first.timestamp) - new Date(second.timestamp),
  )

  return (
    <section className="history-section" aria-labelledby="history-heading">
      <header className="history-section-header">
        <div>
          <p className="section-kicker">YOUR JOURNAL</p>
          <h2 id="history-heading">Health history</h2>
          <p className="history-description">
            Saved updates, from oldest to newest. Times shown in IST.
          </p>
        </div>
        {status === 'ready' && orderedRecords.length > 0 && (
          <span className="history-count">
            {orderedRecords.length} {orderedRecords.length === 1 ? 'update' : 'updates'}
          </span>
        )}
      </header>

      {status === 'loading' && (
        <div className="history-state" role="status">
          <LoaderCircle size={19} className="spin" aria-hidden="true" />
          <span>Loading your saved health updates…</span>
        </div>
      )}

      {status === 'error' && (
        <div className="history-error" role="alert">
          <p>{error}</p>
          <button
            className="text-button"
            type="button"
            onClick={onRetry}
            aria-label="Retry loading health history"
          >
            <RefreshCw size={15} aria-hidden="true" />
            Try again
          </button>
        </div>
      )}

      {status === 'ready' && orderedRecords.length === 0 && (
        <div className="history-empty">
          <span className="history-empty-icon">
            <ClipboardList size={22} aria-hidden="true" />
          </span>
          <h3>No health updates yet</h3>
          <p>Your saved health updates will appear here.</p>
        </div>
      )}

      {status === 'ready' && orderedRecords.length > 0 && (
        <ol className="history-list">
          {orderedRecords.map((record, index) => {
            const formatted = formatTimestamp(record.timestamp)

            return (
              <li className="history-item" key={record._id}>
                <article className="history-entry">
                  <header className="history-entry-date">
                    <span className="history-date-icon">
                      <CalendarDays size={17} aria-hidden="true" />
                    </span>
                    <div>
                      <h3>{formatted.date}</h3>
                      <p>
                        <Clock3 size={12} aria-hidden="true" />
                        {formatted.time} IST
                      </p>
                    </div>
                    <span className="history-entry-number">
                      {String(index + 1).padStart(2, '0')}
                    </span>
                  </header>

                  <div className="history-entry-content">
                    <section className="history-detail">
                      <h4>
                        <Activity size={14} aria-hidden="true" />
                        Symptoms
                      </h4>
                      <ul className="history-symptoms">
                        {record.symptoms.map((symptom, symptomIndex) => (
                          <li key={`${symptom.description}-${symptomIndex}`}>
                            <span>{symptom.description}</span>
                            <span className="severity-value">{symptom.severity} / 10</span>
                          </li>
                        ))}
                      </ul>
                    </section>

                    <section className="history-detail medicine-detail">
                      <h4>
                        <Pill size={14} aria-hidden="true" />
                        Medicines used
                      </h4>
                      {record.medicines.length > 0 ? (
                        <ul className="history-medicines">
                          {record.medicines.map((medicine, medicineIndex) => (
                            <li key={`${medicine.name}-${medicineIndex}`}>
                              <span className="medicine-name">{medicine.name}</span>
                              {medicine.dosage && (
                                <span className="medicine-meta">{medicine.dosage}</span>
                              )}
                              {medicine.notes && (
                                <span className="medicine-notes">{medicine.notes}</span>
                              )}
                            </li>
                          ))}
                        </ul>
                      ) : (
                        <p className="no-medicines">No medicines reported.</p>
                      )}
                    </section>
                  </div>
                </article>
              </li>
            )
          })}
        </ol>
      )}
    </section>
  )
}

export default HealthHistory
