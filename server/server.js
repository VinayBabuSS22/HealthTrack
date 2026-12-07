require('dotenv').config();

const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const morgan = require('morgan');
const connectDatabase = require('./config/db');
const errorHandler = require('./middleware/errorHandler');
const patientRoutes = require('./routes/patientRoutes');
const symptomRoutes = require('./routes/symptomRoutes');
const HttpError = require('./utils/HttpError');

const app = express();
const port = Number(process.env.PORT) || 5000;
const clientOrigin = process.env.CLIENT_ORIGIN || 'http://localhost:5173';

app.use(helmet());
app.use(cors({ origin: clientOrigin }));
app.use(morgan('tiny'));
app.use(express.json({ limit: '16kb' }));

app.use('/api/patients', patientRoutes);
app.use('/api/symptoms', symptomRoutes);

app.use((req, res, next) => {
  next(new HttpError(404, 'API route not found.'));
});
app.use(errorHandler);

async function startServer() {
  await connectDatabase();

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