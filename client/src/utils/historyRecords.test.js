import assert from 'node:assert/strict'
import test from 'node:test'
import { filterAndSortHistoryRecords } from './historyRecords.js'

test('filters by inclusive Asia/Kolkata calendar dates and sorts oldest first', () => {
  const records = [
    { _id: 'latest', timestamp: '2026-12-09T11:00:00.000Z' },
    { _id: 'start-day', timestamp: '2026-11-09T18:30:00.000Z' },
    { _id: 'before-start', timestamp: '2026-11-09T18:29:59.999Z' },
    { _id: 'earlier-today', timestamp: '2026-12-09T09:00:00.000Z' },
    { _id: 'older', timestamp: '2026-10-01T00:00:00.000Z' },
  ]

  const filtered = filterAndSortHistoryRecords(
    records,
    '30',
    new Date('2026-12-09T10:00:00.000Z'),
  )

  assert.deepEqual(
    filtered.map(({ _id }) => _id),
    ['start-day', 'earlier-today'],
  )
});

test('keeps all records and orders equal timestamps by id', () => {
  const records = [
    { _id: 'b', timestamp: '2026-12-09T10:00:00.000Z' },
    { _id: 'older', timestamp: '2026-12-08T10:00:00.000Z' },
    { _id: 'a', timestamp: '2026-12-09T10:00:00.000Z' },
  ]

  const sorted = filterAndSortHistoryRecords(records, 'all', null)

  assert.deepEqual(
    sorted.map(({ _id }) => _id),
    ['older', 'a', 'b'],
  )
});
