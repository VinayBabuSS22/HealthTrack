require('dotenv').config();

const { randomBytes } = require('node:crypto');
const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const morgan = require('morgan');
const session = require('express-session');
const { MongoStore } = require('connect-mongo');
const mongoose = require('mongoose');
const connectDatabase = require('./config/db');
const errorHandler = require('./middleware/errorHandler');
const authRoutes = require('./routes/authRoutes');
const patientRoutes = require('./routes/patientRoutes');
const symptomRoutes = require('./routes/symptomRoutes');
const HttpError = require('./utils/HttpError');
const getSessionCookieOptions = require('./utils/sessionCookieOptions');

const app = express();
const port = Number(process.env.PORT) || 5000;
const isProduction = process.env.NODE_ENV === 'production';
const clientUrl = process.env.CLIENT_URL || 'http://localhost:5173';
const sessionLifetimeMs = 8 * 60 * 60 * 1000;
const sessionSecret = process.env.SESSION_SECRET;
let apiConfigured = false;

if (isProduction) {
  if (!sessionSecret || sessionSecret.length < 32) {
    throw new Error('SESSION_SECRET must contain at least 32 characters in production.');
  }

  if (!process.env.CLIENT_URL) {
    throw new Error('CLIENT_URL must be set to the frontend HTTPS origin in production.');
  }

  let parsedClientUrl;
  try {
    parsedClientUrl = new URL(clientUrl);
  } catch {
    throw new Error('CLIENT_URL must be a valid frontend HTTPS origin in production.');
  }

  if (
    parsedClientUrl.protocol !== 'https:' ||
    parsedClientUrl.origin !== clientUrl ||
    ['localhost', '127.0.0.1', '[::1]'].includes(parsedClientUrl.hostname)
  ) {
    throw new Error('CLIENT_URL must be the exact public frontend HTTPS origin in production.');
  }
}

app.use(helmet());
app.use(cors({ origin: clientUrl, credentials: true }));
app.use(morgan(':method :status :response-time ms'));
app.use(express.json({ limit: '16kb' }));
app.get('/health', (req, res) => {
  const databaseConnected = mongoose.connection.readyState === 1;
  return res
    .status(databaseConnected ? 200 : 503)
    .json({ status: databaseConnected ? 'ok' : 'unavailable' });
});

if (isProduction) {
  app.set('trust proxy', 1);
}

function configureApi() {
  if (apiConfigured) {
    return;
  }

  app.use(
    session({
      name: 'healthtrack.sid',
      secret: sessionSecret || randomBytes(48).toString('base64'),
      store: MongoStore.create({
        client: mongoose.connection.getClient(),
        collectionName: 'sessions',
        ttl: sessionLifetimeMs / 1000,
      }),
      resave: false,
      saveUninitialized: false,
      rolling: true,
      cookie: {
        ...getSessionCookieOptions(),
        maxAge: sessionLifetimeMs,
      },
    }),
  );

  app.use('/api/auth', authRoutes);
  app.use('/api/patients', patientRoutes);
  app.use('/api/symptoms', symptomRoutes);

  app.use((req, res, next) => {
    next(new HttpError(404, 'API route not found.'));
  });
  app.use(errorHandler);
  apiConfigured = true;
}

async function startServer() {
  await connectDatabase();
  configureApi();

  return app.listen(port, '0.0.0.0', () => {
    console.log(`HealthTrack API listening on port ${port}.`);
  });
}

if (require.main === module) {
  startServer().catch((error) => {
    if (isProduction) {
      console.error('Unable to start HealthTrack API. Check server configuration and MongoDB connectivity.');
    } else {
      console.error('Unable to start HealthTrack API:', error.message);
    }
    process.exitCode = 1;
  });
}

module.exports = { app, startServer };