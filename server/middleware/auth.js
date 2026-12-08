const { randomBytes, timingSafeEqual } = require('node:crypto');
const User = require('../models/User');
const Patient = require('../models/Patient');
const HttpError = require('../utils/HttpError');

function generateCsrfToken() {
  return randomBytes(32).toString('base64url');
}

function issueCsrfToken(req, res) {
  if (!req.session.csrfToken) {
    req.session.csrfToken = generateCsrfToken();
  }

  return res.json({
    success: true,
    data: { csrfToken: req.session.csrfToken },
  });
}

function requireCsrf(req, res, next) {
  const origin = req.get('origin');
  const allowedOrigin = process.env.CLIENT_ORIGIN || 'http://localhost:5173';
  const providedToken = req.get('x-csrf-token');
  const expectedToken = req.session?.csrfToken;

  if (origin && origin !== allowedOrigin) {
    return next(new HttpError(403, 'Request origin is not allowed.'));
  }

  const providedBuffer =
    typeof providedToken === 'string' ? Buffer.from(providedToken) : null;
  const expectedBuffer =
    typeof expectedToken === 'string' ? Buffer.from(expectedToken) : null;

  if (
    !providedBuffer ||
    !expectedBuffer ||
    providedBuffer.length !== expectedBuffer.length ||
    !timingSafeEqual(providedBuffer, expectedBuffer)
  ) {
    return next(new HttpError(403, 'A valid CSRF token is required.'));
  }

  return next();
}

async function requireAuth(req, res, next) {
  const userId = req.session?.userId;
  if (!userId) {
    throw new HttpError(401, 'Authentication is required.');
  }

  const user = await User.findById(userId).select('name email').lean();
  if (!user) {
    throw new HttpError(401, 'Authentication is required.');
  }

  const patient = await Patient.findOne({ ownerUserId: user._id })
    .select('patientId name')
    .lean();
  if (!patient) {
    throw new HttpError(403, 'No patient profile is linked to this account.');
  }

  req.authenticatedUser = {
    userId: String(user._id),
    name: user.name,
    email: user.email,
  };
  req.patient = patient;
  return next();
}

function requireOwnedPatient(req, res, next) {
  if (req.params.patientId !== req.patient.patientId) {
    return next(new HttpError(404, 'Patient not found.'));
  }

  return next();
}

module.exports = {
  generateCsrfToken,
  issueCsrfToken,
  requireAuth,
  requireCsrf,
  requireOwnedPatient,
};
