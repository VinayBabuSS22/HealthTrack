const test = require('node:test');
const assert = require('node:assert/strict');
const { validateCreateHealthLog } = require('../middleware/validateCreateHealthLog');

function assertInvalid(input) {
  assert.throws(
    () => validateCreateHealthLog(input),
    (error) => error.statusCode === 400
  );
}

test('normalizes multiple symptom entries without accepting client ownership', () => {
  const result = validateCreateHealthLog({
    symptoms: [
      { description: ' Headache ', severity: 8 },
      { description: 'Fever', severity: 6 },
    ],
  });

  assert.deepEqual(result, {
    symptoms: [
      { description: 'Headache', severity: 8 },
      { description: 'Fever', severity: 6 },
    ],
  });
});

test('accepts descriptions up to 120 characters and rejects longer descriptions', () => {
  const description = 'x'.repeat(120);

  assert.equal(
    validateCreateHealthLog({
      symptoms: [{ description, severity: 10 }],
    }).symptoms[0].description.length,
    120,
  );
  assertInvalid({
    symptoms: [{ description: `${description}x`, severity: 10 }],
  });
});

test('rejects client-supplied patient identifiers and legacy fields', () => {
  const validSymptoms = [{ description: 'Pain', severity: 8 }];

  assertInvalid({
    patientId: 'PAT001',
    symptoms: validSymptoms,
    medicines: [{ name: 'Legacy entry' }],
  });
  assertInvalid({ patientId: 'PAT001', symptoms: validSymptoms });
  assertInvalid({
    symptoms: validSymptoms,
    timestamp: '2026-01-01T00:00:00.000Z',
  });
});

test('rejects malformed, incomplete, and out-of-range symptom input', () => {
  const invalidInputs = [
    null,
    [],
    {},
    { symptoms: [] },
    { symptoms: [{ description: ' ', severity: 4 }] },
    { symptoms: [{ description: 'Pain', severity: 0 }] },
    { symptoms: [{ description: 'Pain', severity: 11 }] },
    { symptoms: [{ description: 'Pain', severity: 1.5 }] },
    { symptoms: [{ description: 'Pain' }] },
    { symptoms: [{ description: 'Pain', severity: '8' }] },
  ];

  for (const input of invalidInputs) {
    assertInvalid(input);
  }
});
