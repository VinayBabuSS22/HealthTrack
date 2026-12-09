const bcrypt = require('bcrypt');
const mongoose = require('mongoose');
const User = require('../models/User');
const Patient = require('../models/Patient');
const HttpError = require('../utils/HttpError');
const { generateCsrfToken } = require('../middleware/auth');
const getSessionCookieOptions = require('../utils/sessionCookieOptions');
const {
  allocatePatientId,
  initializePatientIdCounter,
} = require('../services/patientIdService');

const PASSWORD_ROUNDS = 12;
const INVALID_CREDENTIALS = 'Email or password is incorrect.';

function publicUser(user) {
  return {
    userId: String(user._id),
    name: user.name,
    email: user.email,
  };
}

function regenerateSession(req, userId) {
  return new Promise((resolve, reject) => {
    req.session.regenerate((error) => {
      if (error) {
        reject(error);
        return;
      }

      req.session.userId = String(userId);
      req.session.csrfToken = generateCsrfToken();
      const csrfToken = req.session.csrfToken;
      req.session.save((saveError) => {
        if (saveError) {
          reject(saveError);
          return;
        }

        resolve(csrfToken);
      });
    });
  });
}

async function register(req, res) {
  const { name, email, password } = req.validatedAuthInput;
  const passwordHash = await bcrypt.hash(password, PASSWORD_ROUNDS);
  await initializePatientIdCounter();
  const dbSession = await mongoose.startSession();
  let user;
  let patient;

  try {
    await dbSession.withTransaction(async () => {
      const existingUser = await User.findOne({ email }).session(dbSession);
      if (existingUser) {
        throw new HttpError(409, 'An account with this email already exists.');
      }

      [user] = await User.create(
        [{ name, email, passwordHash }],
        { session: dbSession },
      );
      const patientId = await allocatePatientId(dbSession);
      [patient] = await Patient.create(
        [
          {
            patientId,
            name,
            ownerUserId: user._id,
          },
        ],
        { session: dbSession },
      );
    });
  } catch (error) {
    if (error.code === 11000 && error.keyPattern?.email) {
      throw new HttpError(409, 'An account with this email already exists.');
    }
    throw error;
  } finally {
    await dbSession.endSession();
  }

  const csrfToken = await regenerateSession(req, user._id);
  return res.status(201).json({
    success: true,
    data: {
      user: publicUser(user),
      patient: { patientId: patient.patientId, name: patient.name },
      csrfToken,
    },
  });
}

async function login(req, res) {
  const { email, password } = req.validatedAuthInput;
  const user = await User.findOne({ email }).select('+passwordHash');

  if (!user) {
    await bcrypt.hash(password, PASSWORD_ROUNDS);
    throw new HttpError(401, INVALID_CREDENTIALS);
  }

  const passwordMatches = await bcrypt.compare(password, user.passwordHash);
  if (!passwordMatches) {
    throw new HttpError(401, INVALID_CREDENTIALS);
  }

  const patient = await Patient.findOne({ ownerUserId: user._id })
    .select('patientId name')
    .lean();
  if (!patient) {
    throw new HttpError(401, INVALID_CREDENTIALS);
  }

  const csrfToken = await regenerateSession(req, user._id);
  return res.json({
    success: true,
    data: {
      user: publicUser(user),
      patient,
      csrfToken,
    },
  });
}

async function getSessionProfile(req, res) {
  return res.json({
    success: true,
    data: {
      user: req.authenticatedUser,
      patient: req.patient,
    },
  });
}

function getCookieOptions() {
  return {
    ...getSessionCookieOptions(),
    path: '/',
  };
}

async function logout(req, res, next) {
  req.session.destroy((error) => {
    if (error) {
      return next(error);
    }

    res.clearCookie('healthtrack.sid', getCookieOptions());
    return res.status(204).end();
  });
}

module.exports = { getSessionProfile, login, logout, register };
