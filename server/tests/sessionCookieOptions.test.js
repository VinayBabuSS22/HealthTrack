const test = require('node:test');
const assert = require('node:assert/strict');
const getSessionCookieOptions = require('../utils/sessionCookieOptions');

test('uses a cross-site secure cookie only in production', (context) => {
  const originalNodeEnv = process.env.NODE_ENV;
  context.after(() => {
    if (originalNodeEnv === undefined) {
      delete process.env.NODE_ENV;
    } else {
      process.env.NODE_ENV = originalNodeEnv;
    }
  });

  process.env.NODE_ENV = 'development';
  assert.deepEqual(getSessionCookieOptions(), {
    httpOnly: true,
    secure: false,
    sameSite: 'lax',
  });

  process.env.NODE_ENV = 'production';
  assert.deepEqual(getSessionCookieOptions(), {
    httpOnly: true,
    secure: true,
    sameSite: 'none',
  });
});
