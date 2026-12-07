const express = require('express');
const {
  getCurrentPatient,
  getPatientHistory,
} = require('../controllers/patientController');
const { getPatientAnalytics } = require('../controllers/analyticsController');
const { getPatientReport } = require('../controllers/reportController');

const router = express.Router();

router.get('/current', getCurrentPatient);
router.get('/:patientId/analytics', getPatientAnalytics);
router.get('/:patientId/report', getPatientReport);
router.get('/:patientId/symptoms', getPatientHistory);

module.exports = router;
