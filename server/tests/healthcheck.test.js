const test = require('node:test');
const assert = require('node:assert/strict');
const { once } = require('node:events');
const mongoose = require('mongoose');
const { app } = require('../server');

test('health endpoint reports database readiness without exposing details', async () => {
  const server = app.listen(0, '127.0.0.1');
  await once(server, 'listening');

  try {
    const address = server.address();
    const response = await fetch(`http://127.0.0.1:${address.port}/health`);
    const body = await response.json();
    const connected = mongoose.connection.readyState === 1;

    assert.equal(response.status, connected ? 200 : 503);
    assert.deepEqual(body, { status: connected ? 'ok' : 'unavailable' });
  } finally {
    server.closeAllConnections();
    await new Promise((resolve) => server.close(resolve));
  }
});
