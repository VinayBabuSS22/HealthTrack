const express = require('express');
const rateLimit = require('express-rate-limit');
const {
  getSessionProfile,
  login,
  logout,
  register,
} = require('../controllers/authController');
const { requireAuth, requireCsrf, issueCsrfToken } = require('../middleware/auth');
const {
  validateLoginRequest,
  validateRegistrationRequest,
} = require('../middleware/validateAuth');

const router = express.Router();
const authRateLimit = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 10,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    success: false,
    error: { message: 'Too many authentication attempts. Try again later.' },
  },
});

router.get('/csrf', issueCsrfToken);
router.get('/me', requireAuth, getSessionProfile);
router.post(
  '/register',
  authRateLimit,
  requireCsrf,
  validateRegistrationRequest,
  register,
);
router.post('/login', authRateLimit, requireCsrf, validateLoginRequest, login);
router.post('/logout', requireCsrf, requireAuth, logout);

module.exports = router;
