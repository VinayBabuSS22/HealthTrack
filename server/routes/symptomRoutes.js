const express = require('express');
const { createHealthLog } = require('../controllers/symptomController');
const {
  validateCreateHealthLogRequest,
} = require('../middleware/validateCreateHealthLog');
const { requireAuth, requireCsrf } = require('../middleware/auth');

const router = express.Router();

router.use(requireAuth);
router.post('/', requireCsrf, validateCreateHealthLogRequest, createHealthLog);

module.exports = router;
