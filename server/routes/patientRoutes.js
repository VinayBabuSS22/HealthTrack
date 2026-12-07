const express = require('express');
const {
  getCurrentPatient,
  getPatientHistory,
} = require('../controllers/patientController');

const router = express.Router();

router.get('/current', getCurrentPatient);
router.get('/:patientId/symptoms', getPatientHistory);

module.exports = router;
