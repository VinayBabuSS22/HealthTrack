const test = require('node:test');
const assert = require('node:assert/strict');
const errorHandler = require('../middleware/errorHandler');

test('production validation errors do not expose internal values', () => {
  const previousNodeEnv = process.env.NODE_ENV;
  process.env.NODE_ENV = 'production';

  const error = new Error('Cast to ObjectId failed for value "private-value"');
  error.name = 'CastError';
  let responseStatus;
  let responseBody;
  const response = {
    headersSent: false,
    status(status) {
      responseStatus = status;
      return this;
    },
    json(body) {
      responseBody = body;
      return this;
    },
  };

  try {
    errorHandler(error, {}, response, () => {});

    assert.equal(responseStatus, 400);
    assert.deepEqual(responseBody, {
      success: false,
      error: { message: 'Request data is invalid.' },
    });
  } finally {
    if (previousNodeEnv === undefined) {
      delete process.env.NODE_ENV;
    } else {
      process.env.NODE_ENV = previousNodeEnv;
    }
  }
});
