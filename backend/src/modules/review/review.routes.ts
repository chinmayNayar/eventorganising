import { Router } from 'express';

import { authGuard } from '../../middleware/authMiddleware.js';
import { validate } from '../../middleware/validation.js';
import { createReview } from './review.controller.js';
import { createReviewSchema } from './review.validation.js';

const router = Router();

router.post('/', authGuard, validate(createReviewSchema), createReview);

export default router;