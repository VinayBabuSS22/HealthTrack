const test = require('node:test');
const assert = require('node:assert/strict');
const { spawnSync } = require('node:child_process');
const path = require('node:path');

const serverDirectory = path.resolve(__dirname, '..');
const sessionSecret = 'test-session-secret-with-at-least-32-characters';

function loadProductionConfig(clientOrigin) {
  return spawnSync(process.execPath, ['-e', "require('./server.js')"], {
    cwd: serverDirectory,
    encoding: 'utf8',
    env: {
      ...process.env,
      NODE_ENV: 'production',
      SESSION_SECRET: sessionSecret,
      CLIENT_ORIGIN: clientOrigin,
    },
  });
}

test('production startup rejects a missing frontend origin', () => {
  const result = loadProductionConfig('');

  assert.notEqual(result.status, 0);
  assert.match(result.stderr, /CLIENT_ORIGIN must be set/);
});

test('production startup rejects a localhost frontend origin', () => {
  const result = loadProductionConfig('http://localhost:5173');

  assert.notEqual(result.status, 0);
  assert.match(result.stderr, /public frontend HTTPS origin/);
});

test('production startup accepts an exact public HTTPS frontend origin', () => {
  const result = loadProductionConfig('https://healthtrack.example');

  assert.equal(result.status, 0, result.stderr);
});
