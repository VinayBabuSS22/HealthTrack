import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { ClipboardList, Filter, LoaderCircle, RefreshCw } from 'lucide-react'
import { filterAndSortHistoryRecords } from '../utils/historyRecords.js'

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

const dateFilterOptions = [
  { value: 'all', label: 'All records' },
  { value: '30', label: 'Last 30 days' },
  { value: '90', label: 'Last 90 days' },
]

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

function capitalizeFirstLetter(value) {
  const text = String(value ?? '').trim()
  return text ? `${text.charAt(0).toLocaleUpperCase()}${text.slice(1)}` : text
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
  showFilter = false,
}) {
  const [dateFilter, setDateFilter] = useState({ range: 'all', asOf: null })
  const [isFilterOpen, setIsFilterOpen] = useState(false)
  const visibleRecords = useMemo(
    () => filterAndSortHistoryRecords(records, dateFilter.range, dateFilter.asOf),
    [dateFilter, records],
  )

  const allSymptoms = useMemo(
    () =>
      visibleRecords.flatMap((record) =>
        (record.symptoms || []).map((symptom, index) => ({
          key: `${record._id}-${index}`,
          timestamp: record.timestamp,
          description: capitalizeFirstLetter(
            getSymptomLabel(symptom.description, patientName),
          ),
          severity: symptom.severity,
        })),
      ),
    [patientName, visibleRecords],
  )
  const selectedFilterLabel =
    dateFilterOptions.find(({ value }) => value === dateFilter.range)?.label ||
    'All records'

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
                <button
                  className={`history-filter-trigger${isFilterOpen ? ' active' : ''}`}
                  type="button"
                  aria-label={`Filter symptom history: ${selectedFilterLabel}`}
                  aria-expanded={isFilterOpen}
                  aria-controls="history-filter-options"
                  onClick={() => setIsFilterOpen((open) => !open)}
                >
                  <Filter size={17} aria-hidden="true" />
                </button>
                {isFilterOpen && (
                  <div
                    className="history-filter-options"
                    id="history-filter-options"
                    role="group"
                    aria-label="Filter symptom history by date"
                  >
                    {dateFilterOptions.map(({ value, label }) => (
                      <button
                        className="history-filter-option"
                        type="button"
                        key={value}
                        aria-pressed={dateFilter.range === value}
                        onClick={() => {
                          setDateFilter({ range: value, asOf: new Date() })
                          setIsFilterOpen(false)
                        }}
                      >
                        {label}
                      </button>
                    ))}
                  </div>
                )}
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
          <h3>
            {showFilter && dateFilter.range !== 'all' && records.length > 0
              ? `No symptom records in the last ${dateFilter.range} days`
              : 'No symptom records yet'}
          </h3>
          <p>
            {showFilter && dateFilter.range !== 'all' && records.length > 0
              ? 'Try another date range or choose All records.'
              : 'Your recorded symptoms will appear here.'}
          </p>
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
                    <span
                      className="severity-value"
                      style={{
                        '--severity-color': `var(--ht-severity-${symptom.severity}, var(--ht-health))`,
                      }}
                    >
                      {symptom.severity}/10
                    </span>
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
