import { Router } from 'express';

import { authGuard } from '../../middleware/authMiddleware.js';
import { validate } from '../../middleware/validation.js';
import { initiatePayment, createPayment, getStatus } from './payment.controller.js';
import { createPaymentSchema, initiatePaymentSchema } from './payment.validation.js';

const router = Router();

router.post('/initiate', authGuard, validate(initiatePaymentSchema), initiatePayment);
router.post('/create', authGuard, validate(createPaymentSchema), createPayment);
router.get('/:id/status', authGuard, getStatus);

export default router;