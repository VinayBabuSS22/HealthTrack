const express = require('express');
const {
  getCurrentPatient,
  getPatientHistory,
} = require('../controllers/patientController');
const { getPatientAnalytics } = require('../controllers/analyticsController');

const router = express.Router();

router.get('/current', getCurrentPatient);
router.get('/:patientId/analytics', getPatientAnalytics);
router.get('/:patientId/symptoms', getPatientHistory);

module.exports = router;
