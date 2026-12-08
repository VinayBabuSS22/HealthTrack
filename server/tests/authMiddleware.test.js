const test = require('node:test');
const assert = require('node:assert/strict');
const HttpError = require('../utils/HttpError');
const { requireAuth, requireCsrf, requireOwnedPatient } = require('../middleware/auth');

test('rejects requests without a session identity', async () => {
  await assert.rejects(
    requireAuth({ session: {} }, {}, () => {}),
    (error) => error instanceof HttpError && error.statusCode === 401,
  );
});

test('hides another patient profile behind a not-found response', () => {
  let nextError;
  requireOwnedPatient(
    { params: { patientId: 'PAT-OTHER' }, patient: { patientId: 'PAT-OWN' } },
    {},
    (error) => {
      nextError = error;
    },
  );

  assert(nextError instanceof HttpError);
  assert.equal(nextError.statusCode, 404);
});

test('rejects state-changing requests without a valid CSRF token', () => {
  let nextError;
  requireCsrf(
    {
      get: () => undefined,
      session: { csrfToken: 'expected-token' },
    },
    {},
    (error) => {
      nextError = error;
    },
  );

  assert(nextError instanceof HttpError);
  assert.equal(nextError.statusCode, 403);
});

test('rejects malformed CSRF tokens without throwing', () => {
  let nextError;
  requireCsrf(
    {
      get: (name) => (name === 'x-csrf-token' ? 'é'.repeat(43) : undefined),
      session: { csrfToken: 'a'.repeat(43) },
    },
    {},
    (error) => {
      nextError = error;
    },
  );

  assert(nextError instanceof HttpError);
  assert.equal(nextError.statusCode, 403);
});
