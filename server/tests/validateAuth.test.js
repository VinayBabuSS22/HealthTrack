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
  password: 'StrongPass123!',
  confirmPassword: 'StrongPass123!',
};

test('normalizes valid registration fields', () => {
  assert.deepEqual(validateRegistration(validRegistration), {
    name: 'Aarav Sharma',
    email: 'aarav@example.com',
    password: 'StrongPass123!',
  });
});

test('accepts an eight-character password that meets all complexity requirements', () => {
  const password = 'Aa1!5678'
  assert.equal(
    validateRegistration({
      ...validRegistration,
      password,
      confirmPassword: password,
    }).password,
    password,
  );
});

test('rejects invalid registration details and short, long, or mismatched passwords', () => {
  for (const input of [
    { ...validRegistration, email: 'invalid' },
    { ...validRegistration, name: ' ' },
    { ...validRegistration, password: '1234567', confirmPassword: '1234567' },
    { ...validRegistration, password: '12345678', confirmPassword: '12345678' },
    { ...validRegistration, password: 'strongpass123!', confirmPassword: 'strongpass123!' },
    { ...validRegistration, password: 'STRONGPASS123!', confirmPassword: 'STRONGPASS123!' },
    { ...validRegistration, password: 'StrongPass!!!!', confirmPassword: 'StrongPass!!!!' },
    { ...validRegistration, password: 'StrongPass1234', confirmPassword: 'StrongPass1234' },
    {
      ...validRegistration,
      password: 'a'.repeat(129),
      confirmPassword: 'a'.repeat(129),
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
