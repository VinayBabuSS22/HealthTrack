const test = require('node:test');
const assert = require('node:assert/strict');
const { formatInTimeZone } = require('date-fns-tz');
const DailyHealthLog = require('../models/DailyHealthLog');
const { buildSeedRecords } = require('../scripts/seed');

test('builds valid records for each of the last 30 Kolkata dates', async () => {
  const now = new Date('2026-12-07T18:00:00.000Z');
  const records = buildSeedRecords(now);
  const dateKeys = records.map((record) =>
    formatInTimeZone(record.timestamp, 'Asia/Kolkata', 'yyyy-MM-dd')
  );
  const timestamps = records.map((record) => record.timestamp.getTime());

  assert.equal(records.length, 30);
  assert.equal(new Set(dateKeys).size, 30);
  assert.equal(new Set(timestamps).size, 30);
  assert.equal(dateKeys[0], '2026-11-08');
  assert.equal(dateKeys[29], '2026-12-07');
  assert(records.some((record) => record.symptoms.length > 1));
  assert(records.every((record) => !Object.hasOwn(record, 'medicines')));

  for (const record of records) {
    assert.equal(record.patientId, 'PAT001');
    assert.equal(record.source, 'seed');
    assert(record.symptoms.every(({ severity }) => severity >= 1 && severity <= 10));
  }

  await Promise.all(records.map((record) => new DailyHealthLog(record).validate()));
});

test('builds repeatable timestamps for the same run date', () => {
  const now = new Date('2026-12-07T18:00:00.000Z');
  const firstRun = buildSeedRecords(now);
  const secondRun = buildSeedRecords(now);

  assert.deepEqual(
    firstRun.map(({ timestamp }) => timestamp.toISOString()),
    secondRun.map(({ timestamp }) => timestamp.toISOString())
  );
});

test('rejects fractional severity and descriptions over the schema limit', async () => {
  const invalidRecords = [
    {
      patientId: 'PAT001',
      timestamp: new Date('2026-12-07T12:15:00.000Z'),
      symptoms: [{ description: 'Headache', severity: 1.5 }],
    },
    {
      patientId: 'PAT001',
      timestamp: new Date('2026-12-07T12:15:00.000Z'),
      symptoms: [{ description: 'x'.repeat(121), severity: 1 }],
    },
  ];

  for (const record of invalidRecords) {
    await assert.rejects(new DailyHealthLog(record).validate(), {
      name: 'ValidationError',
    });
  }
});
