import { Router } from 'express';
import rateLimit from 'express-rate-limit';

import { login, ownerLogin, register } from './auth.controller.js';

const router = Router();
const loginLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: 10,
    standardHeaders: true,
    legacyHeaders: false,
    message: {
        success: false,
        message: 'Too many sign-in attempts. Please try again later.'
    }
});
const registrationLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: 5,
    standardHeaders: true,
    legacyHeaders: false,
    message: {
        success: false,
        message: 'Too many registration attempts. Please try again later.'
    }
});

router.post('/owner/login', loginLimiter, ownerLogin);
router.post('/login', loginLimiter, login);
router.post('/register', registrationLimiter, register);

export default router;
