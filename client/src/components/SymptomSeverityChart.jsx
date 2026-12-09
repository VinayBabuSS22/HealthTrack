import {
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import { Download, LoaderCircle, RefreshCw, TrendingUp } from 'lucide-react'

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
          <p className="section-kicker">30-DAY ANALYTICS</p>
          <h2 id="analytics-heading">Your Health Analytics</h2>
          <p className="analytics-subtitle">Average symptom severity over the last 30 days.</p>
        </div>
        <span className="analytics-icon" aria-hidden="true">
          <TrendingUp size={19} />
        </span>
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
                  stroke="#e9f0f1"
                  strokeDasharray="4 5"
                  vertical={false}
                />
                <XAxis
                  dataKey="date"
                  tickFormatter={formatTick}
                  tick={{ fill: '#829398', fontSize: 10 }}
                  tickLine={false}
                  axisLine={false}
                  minTickGap={18}
                  tickMargin={10}
                />
                <YAxis
                  domain={[1, 10]}
                  ticks={[1, 3, 5, 7, 10]}
                  tick={{ fill: '#829398', fontSize: 10 }}
                  tickLine={false}
                  axisLine={false}
                  width={34}
                />
                <Tooltip
                  content={<SeverityTooltip />}
                  cursor={{ stroke: '#c7d9d9', strokeDasharray: '4 4' }}
                />
                <Line
                  type="linear"
                  dataKey="averageSeverity"
                  name="Daily average severity"
                  stroke="#278481"
                  strokeWidth={2.5}
                  dot={{ r: 3, fill: '#fff', strokeWidth: 2, stroke: '#278481' }}
                  activeDot={{ r: 5, fill: '#278481', stroke: '#fff', strokeWidth: 2 }}
                  connectNulls={false}
                />
              </LineChart>
            </ResponsiveContainer>
          </div>
          <p className="analytics-footnote">
            Based on all symptoms recorded on each date. Dates without entries are omitted.
          </p>
        </>
      )}
      <div className="analytics-report-action">
        {reportError && (
          <p className="report-download-error" role="alert">
            {reportError}
          </p>
        )}
        <button
          className="text-button"
          type="button"
          onClick={onDownloadReport}
          disabled={reportStatus === 'downloading'}
        >
          {reportStatus === 'downloading' ? (
            <LoaderCircle size={15} className="spin" aria-hidden="true" />
          ) : (
            <Download size={15} aria-hidden="true" />
          )}
          {reportStatus === 'downloading'
            ? 'Preparing PDF report…'
            : 'Download PDF Report'}
        </button>
      </div>
    </section>
  )
}

export default SymptomSeverityChart
