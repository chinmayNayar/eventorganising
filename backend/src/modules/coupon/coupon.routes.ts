import { Router } from 'express';

import { validate } from '../../middleware/validation.js';
import { validateCoupon } from './coupon.controller.js';
import { validateSchema } from './coupon.validation.js';

const router = Router();

router.post('/validate', validate(validateSchema), validateCoupon);

export default router;