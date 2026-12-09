const HttpError = require('../utils/HttpError');

const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function assertOnlyFields(body, allowedFields) {
  for (const field of Object.keys(body)) {
    if (!allowedFields.has(field)) {
      throw new HttpError(400, `Unexpected field "${field}" in request body.`);
    }
  }
}

function getObjectBody(body) {
  if (!body || typeof body !== 'object' || Array.isArray(body)) {
    throw new HttpError(400, 'Request body must be a JSON object.');
  }

  return body;
}

function validateRegistration(body) {
  const input = getObjectBody(body);
  assertOnlyFields(
    input,
    new Set(['name', 'email', 'password', 'confirmPassword']),
  );

  if (
    typeof input.name !== 'string' ||
    input.name.trim().length < 2 ||
    input.name.trim().length > 80 ||
    /[\u0000-\u001f\u007f]/.test(input.name)
  ) {
    throw new HttpError(400, 'Full name must be between 2 and 80 characters.');
  }

  if (
    typeof input.email !== 'string' ||
    input.email.length > 254 ||
    !emailPattern.test(input.email.trim())
  ) {
    throw new HttpError(400, 'Enter a valid email address.');
  }

  if (
    typeof input.password !== 'string' ||
    input.password.length < 8 ||
    input.password.length > 128 ||
    !/[A-Z]/.test(input.password) ||
    !/[a-z]/.test(input.password) ||
    !/[0-9]/.test(input.password) ||
    !/[^A-Za-z0-9\s]/.test(input.password)
  ) {
    throw new HttpError(
      400,
      'Password must be 8 to 128 characters and include an uppercase letter, a lowercase letter, a number, and a symbol.',
    );
  }

  if (
    typeof input.confirmPassword !== 'string' ||
    input.confirmPassword !== input.password
  ) {
    throw new HttpError(400, 'Passwords do not match.');
  }

  return {
    name: input.name.trim(),
    email: input.email.trim().toLowerCase(),
    password: input.password,
  };
}

function validateLogin(body) {
  const input = getObjectBody(body);
  assertOnlyFields(input, new Set(['email', 'password']));

  if (
    typeof input.email !== 'string' ||
    input.email.length > 254 ||
    !emailPattern.test(input.email.trim())
  ) {
    throw new HttpError(400, 'Enter a valid email address and password.');
  }

  if (
    typeof input.password !== 'string' ||
    input.password.length < 1 ||
    input.password.length > 128
  ) {
    throw new HttpError(400, 'Enter a valid email address and password.');
  }

  return {
    email: input.email.trim().toLowerCase(),
    password: input.password,
  };
}

function validateRegistrationRequest(req, res, next) {
  try {
    req.validatedAuthInput = validateRegistration(req.body);
    next();
  } catch (error) {
    next(error);
  }
}

function validateLoginRequest(req, res, next) {
  try {
    req.validatedAuthInput = validateLogin(req.body);
    next();
  } catch (error) {
    next(error);
  }
}

module.exports = {
  validateLogin,
  validateLoginRequest,
  validateRegistration,
  validateRegistrationRequest,
};
