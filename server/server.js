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

const app = express();
const port = Number(process.env.PORT) || 5000;
const clientOrigin = process.env.CLIENT_ORIGIN || 'http://localhost:5173';
const sessionLifetimeMs = 8 * 60 * 60 * 1000;
const sessionSecret = process.env.SESSION_SECRET;
let apiConfigured = false;

if (process.env.NODE_ENV === 'production' && (!sessionSecret || sessionSecret.length < 32)) {
  throw new Error('SESSION_SECRET must contain at least 32 characters in production.');
}

app.use(helmet());
app.use(cors({ origin: clientOrigin, credentials: true }));
app.use(morgan(':method :status :response-time ms'));
app.use(express.json({ limit: '16kb' }));
if (process.env.NODE_ENV === 'production') {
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
        httpOnly: true,
        secure: process.env.NODE_ENV === 'production',
        sameSite: 'lax',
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

  return app.listen(port, () => {
    console.log(`HealthTrack API listening on port ${port}.`);
  });
}

if (require.main === module) {
  startServer().catch((error) => {
    console.error('Unable to start HealthTrack API:', error.message);
    process.exitCode = 1;
  });
}

module.exports = { app, startServer };