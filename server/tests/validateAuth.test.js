const test = require('node:test');
const assert = require('node:assert/strict');
const bcrypt = require('bcrypt');
const {
  validateLogin,
  validateRegistration,
} = require('../middleware/validateAuth');

const validRegistration = {
  name: 'Aarav Sharma',
  email: '  Aarav@example.com ',
  password: 'Aa1!5678',
  confirmPassword: 'Aa1!5678',
};

test('normalizes valid registration fields', () => {
  assert.deepEqual(validateRegistration(validRegistration), {
    name: 'Aarav Sharma',
    email: 'aarav@example.com',
    password: 'Aa1!5678',
  });
});

test('accepts passwords at the 8- and 128-character limits with all complexity requirements', () => {
  const passwords = ['Aa1!5678', `Aa1!${'x'.repeat(124)}`];

  for (const password of passwords) {
    assert.equal(
      validateRegistration({
        ...validRegistration,
        password,
        confirmPassword: password,
      }).password,
      password,
    );
  }
});

test('rejects invalid registration details and passwords that violate length or complexity requirements', () => {
  for (const input of [
    { ...validRegistration, email: 'invalid' },
    { ...validRegistration, name: ' ' },
    { ...validRegistration, password: 'Aa1!567', confirmPassword: 'Aa1!567' },
    { ...validRegistration, password: '12345678', confirmPassword: '12345678' },
    { ...validRegistration, password: 'aa1!5678', confirmPassword: 'aa1!5678' },
    { ...validRegistration, password: 'AA1!5678', confirmPassword: 'AA1!5678' },
    { ...validRegistration, password: 'Aab!bcde', confirmPassword: 'Aab!bcde' },
    { ...validRegistration, password: 'Aa125678', confirmPassword: 'Aa125678' },
    {
      ...validRegistration,
      password: `Aa1!${'x'.repeat(125)}`,
      confirmPassword: `Aa1!${'x'.repeat(125)}`,
    },
    { ...validRegistration, confirmPassword: 'DifferentPass123!' },
    { ...validRegistration, extra: true },
  ]) {
    assert.throws(() => validateRegistration(input), { statusCode: 400 });
  }
});

test('normalizes login email and rejects malformed credentials', () => {
  assert.deepEqual(validateLogin({ email: ' A@example.com ', password: 'x' }), {
    email: 'a@example.com',
    password: 'x',
  });
  assert.throws(() => validateLogin({ email: 'bad', password: 'x' }), {
    statusCode: 400,
  });
});

test('bcrypt stores a verifiable hash rather than the password', async () => {
  const password = 'StrongPass123!';
  const passwordHash = await bcrypt.hash(password, 4);

  assert.notEqual(passwordHash, password);
  assert.equal(await bcrypt.compare(password, passwordHash), true);
  assert.equal(await bcrypt.compare('WrongPass123!', passwordHash), false);
});
