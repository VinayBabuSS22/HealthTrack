import {
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import { Download, LoaderCircle, RefreshCw } from 'lucide-react'

const tickFormatter = new Intl.DateTimeFormat('en-IN', {
  timeZone: 'Asia/Kolkata',
  day: 'numeric',
  month: 'short',
})

const fullDateFormatter = new Intl.DateTimeFormat('en-IN', {
  timeZone: 'Asia/Kolkata',
  weekday: 'short',
  day: 'numeric',
  month: 'long',
  year: 'numeric',
})

function dateFromKey(dateKey) {
  const [year, month, day] = dateKey.split('-').map(Number)
  return new Date(Date.UTC(year, month - 1, day, 12))
}

function formatTick(dateKey) {
  return tickFormatter.format(dateFromKey(dateKey))
}

function SeverityTooltip({ active, payload, label }) {
  if (!active || !payload?.length) {
    return null
  }

  const value = Number(payload[0].value)

  return (
    <div className="chart-tooltip">
      <p>{fullDateFormatter.format(dateFromKey(label))}</p>
      <span>Daily average severity</span>
      <strong>{value.toFixed(2)} / 10</strong>
    </div>
  )
}

function SymptomSeverityChart({
  data,
  status,
  error,
  onRetry,
  onDownloadReport,
  reportStatus,
  reportError,
}) {
  return (
    <section className="analytics-card" aria-labelledby="analytics-heading">
      <header className="analytics-header">
        <div>
          <h2 id="analytics-heading">Your Health Analytics</h2>
          <p className="analytics-subtitle">Average symptom severity over the last 30 days.</p>
        </div>
        <button
          className="button button-soft analytics-report-button"
          type="button"
          onClick={onDownloadReport}
          disabled={reportStatus === 'downloading'}
        >
          {reportStatus === 'downloading' ? (
            <LoaderCircle size={15} className="spin" aria-hidden="true" />
          ) : (
            <Download size={15} aria-hidden="true" />
          )}
          {reportStatus === 'downloading' ? 'Preparing Report…' : 'Download Report'}
        </button>
      </header>

      {status === 'loading' && (
        <div className="analytics-state" role="status">
          <LoaderCircle size={20} className="spin" aria-hidden="true" />
          <span>Loading symptom trends…</span>
        </div>
      )}

      {status === 'error' && (
        <div className="analytics-error" role="alert">
          <p>{error}</p>
          <button
            className="text-button"
            type="button"
            onClick={onRetry}
            aria-label="Retry loading symptom trends"
          >
            <RefreshCw size={15} aria-hidden="true" />
            Try again
          </button>
        </div>
      )}

      {status === 'ready' && data.length === 0 && (
        <div className="analytics-empty">
          <p>No symptom records in the last 30 days.</p>
          <span>Daily averages will appear here after a symptom is recorded.</span>
        </div>
      )}

      {status === 'ready' && data.length > 0 && (
        <>
          <div className="chart-frame">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart
                data={data}
                margin={{ top: 14, right: 12, bottom: 0, left: -14 }}
              >
                <CartesianGrid
                  stroke="var(--ht-border)"
                  strokeDasharray="4 5"
                  vertical={false}
                />
                <XAxis
                  dataKey="date"
                  tickFormatter={formatTick}
                  tick={{ fill: 'var(--ht-muted)', fontSize: 10 }}
                  tickLine={false}
                  axisLine={false}
                  minTickGap={18}
                  tickMargin={10}
                />
                <YAxis
                  domain={[1, 10]}
                  ticks={Array.from({ length: 10 }, (_, index) => index + 1)}
                  interval={0}
                  tick={{ fill: 'var(--ht-muted)', fontSize: 10 }}
                  tickLine={false}
                  axisLine={false}
                  width={34}
                />
                <Tooltip
                  content={<SeverityTooltip />}
                  cursor={{ stroke: 'var(--ht-border)', strokeDasharray: '4 4' }}
                />
                <Line
                  type="linear"
                  dataKey="averageSeverity"
                  name="Daily average severity"
                  stroke="var(--ht-health)"
                  strokeWidth={2.5}
                  dot={{ r: 3, fill: 'var(--ht-surface)', strokeWidth: 2, stroke: 'var(--ht-health)' }}
                  activeDot={{ r: 5, fill: 'var(--ht-health)', stroke: 'var(--ht-surface)', strokeWidth: 2 }}
                  connectNulls={false}
                />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </>
      )}
      {reportError && (
        <p className="report-download-error" role="alert">
          {reportError}
        </p>
      )}
    </section>
  )
}

export default SymptomSeverityChart
