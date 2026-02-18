import { Router } from 'express';

import { authGuard } from '../../middleware/authMiddleware.js';
import { requireRoles } from '../../utils/roles.js';
import { validate } from '../../middleware/validation.js';
import { postExpertSlot, getExpertBookings } from './expert.controller.js';
import { createSlotSchema } from './expert.validation.js';

const router = Router();

router.use(authGuard, requireRoles('EXPERT_MENTOR'));

router.post('/slots', validate(createSlotSchema), postExpertSlot);
router.get('/bookings', getExpertBookings);

export default router;