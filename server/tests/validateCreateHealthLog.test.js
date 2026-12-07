const test = require('node:test');
const assert = require('node:assert/strict');
const { validateCreateHealthLog } = require('../middleware/validateCreateHealthLog');

function assertInvalid(input) {
  assert.throws(
    () => validateCreateHealthLog(input),
    (error) => error.statusCode === 400
  );
}

test('normalizes multiple symptoms and accepts no medicines', () => {
  const result = validateCreateHealthLog({
    patientId: ' PAT001 ',
    symptoms: [
      { description: ' Headache ', severity: 8 },
      { description: 'Fever', severity: 6 },
    ],
  });

  assert.deepEqual(result, {
    patientId: 'PAT001',
    symptoms: [
      { description: 'Headache', severity: 8 },
      { description: 'Fever', severity: 6 },
    ],
    medicines: [],
  });
});

test('accepts multiple medicines and trims optional fields', () => {
  const result = validateCreateHealthLog({
    patientId: 'PAT001',
    symptoms: [{ description: 'Cough', severity: 4 }],
    medicines: [
      { name: ' Medicine A ', dosage: ' 10 mg ', notes: ' After lunch ' },
      { name: 'Medicine B' },
    ],
  });

  assert.deepEqual(result.medicines, [
    { name: 'Medicine A', dosage: '10 mg', notes: 'After lunch' },
    { name: 'Medicine B' },
  ]);
});

test('rejects malformed, incomplete, out-of-range, and client-timestamp input', () => {
  const invalidInputs = [
    null,
    [],
    {},
    { patientId: 'PAT001', symptoms: [] },
    { patientId: 'PAT001', symptoms: [{ description: ' ', severity: 4 }] },
    { patientId: 'PAT001', symptoms: [{ description: 'Pain', severity: 0 }] },
    { patientId: 'PAT001', symptoms: [{ description: 'Pain', severity: 11 }] },
    { patientId: 'PAT001', symptoms: [{ description: 'Pain' }] },
    { patientId: 'PAT001', symptoms: [{ description: 'Pain', severity: '8' }] },
    {
      patientId: 'PAT001',
      symptoms: [{ description: 'Pain', severity: 8 }],
      medicines: [{}],
    },
    {
      patientId: 'PAT001',
      symptoms: [{ description: 'Pain', severity: 8 }],
      timestamp: '2026-01-01T00:00:00.000Z',
    },
  ];

  for (const input of invalidInputs) {
    assertInvalid(input);
  }
});
