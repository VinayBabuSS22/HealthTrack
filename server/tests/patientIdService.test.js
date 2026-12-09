const test = require('node:test');
const assert = require('node:assert/strict');
const {
  formatPatientId,
  getPatientSequence,
} = require('../services/patientIdService');

test('formats sequential patient IDs with five digits', () => {
  assert.equal(formatPatientId(1), 'PAT00001');
  assert.equal(formatPatientId(2), 'PAT00002');
});

test('reads numbered patient IDs with at least five digits for counter initialization', () => {
  assert.equal(getPatientSequence('PAT00001'), 1);
  assert.equal(getPatientSequence('PAT01000'), 1000);
  assert.equal(getPatientSequence('PAT100000'), 100000);
  assert.equal(getPatientSequence('PAT001'), 0);
  assert.equal(getPatientSequence('PAT-LEGACY'), 0);
});
