const express = require('express');
const { createHealthLog } = require('../controllers/symptomController');
const {
  validateCreateHealthLogRequest,
} = require('../middleware/validateCreateHealthLog');

const router = express.Router();

router.post('/', validateCreateHealthLogRequest, createHealthLog);

module.exports = router;
