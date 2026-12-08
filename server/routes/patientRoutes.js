const express = require('express');
const {
  getCurrentPatient,
  getPatientHistory,
} = require('../controllers/patientController');
const { getPatientAnalytics } = require('../controllers/analyticsController');
const { getPatientReport } = require('../controllers/reportController');
const { requireAuth, requireOwnedPatient } = require('../middleware/auth');

const router = express.Router();

router.use(requireAuth);
router.get('/current', getCurrentPatient);
router.get('/:patientId/analytics', requireOwnedPatient, getPatientAnalytics);
router.get('/:patientId/report', requireOwnedPatient, getPatientReport);
router.get('/:patientId/symptoms', requireOwnedPatient, getPatientHistory);

module.exports = router;
