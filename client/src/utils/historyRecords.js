const dateKeyFormatter = new Intl.DateTimeFormat('en-CA', {
  timeZone: 'Asia/Kolkata',
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
})

function getDateKey(date) {
  const parts = dateKeyFormatter.formatToParts(date)
  const values = Object.fromEntries(parts.map(({ type, value }) => [type, value]))
  return `${values.year}-${values.month}-${values.day}`
}

function getStartDateKey(dateKey, days) {
  const [year, month, day] = dateKey.split('-').map(Number)
  return new Date(Date.UTC(year, month - 1, day - days + 1))
    .toISOString()
    .slice(0, 10)
}

export function filterAndSortHistoryRecords(records, range, asOf) {
  let visibleRecords = records

  if (range !== 'all' && asOf) {
    const days = Number(range)
    const endDate = getDateKey(asOf)
    const startDate = getStartDateKey(endDate, days)

    visibleRecords = records.filter((record) => {
      const timestamp = new Date(record.timestamp)
      if (Number.isNaN(timestamp.getTime()) || timestamp > asOf) {
        return false
      }

      const dateKey = getDateKey(timestamp)
      return dateKey >= startDate && dateKey <= endDate
    })
  }

  return [...visibleRecords].sort((first, second) => {
    const timeDifference =
      new Date(first.timestamp).getTime() - new Date(second.timestamp).getTime()
    return timeDifference || String(first._id).localeCompare(String(second._id))
  })
}
