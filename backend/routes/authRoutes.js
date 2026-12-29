const express = require('express');
const { rateLimit } = require('express-rate-limit');

const {
    login,
    refresh,
    logout,
    getCurrentUser
} = require('../controllers/authController');

const authenticate = require('../middleware/authMiddleware');
const originGuard = require('../middleware/originGuard');

const {
    loginRules
} = require('../validators/authValidators');

const router = express.Router();

const loginLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: 10,
    standardHeaders: 'draft-7',
    legacyHeaders: false,

    message: {
        success: false,
        code: 'LOGIN_RATE_LIMITED',
        message: 'Too many login attempts. Try again later.'
    }
});

const refreshLimiter = rateLimit({
    windowMs: 60 * 1000,
    limit: 30,
    standardHeaders: 'draft-7',
    legacyHeaders: false,

    message: {
        success: false,
        code: 'REFRESH_RATE_LIMITED',
        message: 'Too many refresh attempts. Try again shortly.'
    }
});

router.post(
    '/login',
    originGuard,
    loginLimiter,
    loginRules,
    login
);

router.post(
    '/refresh',
    originGuard,
    refreshLimiter,
    refresh
);

router.post(
    '/logout',
    originGuard,
    logout
);

router.get(
    '/me',
    authenticate,
    getCurrentUser
);

module.exports = router;