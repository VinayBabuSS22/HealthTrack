require('dotenv').config();

const express = require('express');
const connectDatabase = require('./config/db');

const app = express();
const port = Number(process.env.PORT) || 5000;

async function startServer() {
  await connectDatabase();

  app.listen(port, () => {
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