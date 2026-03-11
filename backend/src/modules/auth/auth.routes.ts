import { Router } from 'express';

import { authGuard } from '../../middleware/authMiddleware.js';
import { validate } from '../../middleware/validation.js';
import { login, logout, profile, refresh, register, sendOtp, verifyOtp, forgotPassword } from './auth.controller.js';
import {
  loginSchema,
  logoutSchema,
  refreshSchema,
  registerSchema,
  sendOtpSchema,
  verifyOtpSchema,
  forgotPasswordSchema,
} from './auth.validation.js';

const router = Router();

router.post('/forgot-password', validate(forgotPasswordSchema), forgotPassword);
router.post('/register', validate(registerSchema), register);
router.post('/login', validate(loginSchema), login);
router.post('/refresh', validate(refreshSchema), refresh);
router.post('/logout', validate(logoutSchema), logout);
router.post('/send-otp', validate(sendOtpSchema), sendOtp);
router.post('/verify-otp', validate(verifyOtpSchema), verifyOtp);
router.get('/profile', authGuard, profile);

export default router;

