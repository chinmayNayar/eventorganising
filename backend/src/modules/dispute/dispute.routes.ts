import { Router } from 'express';

import { authGuard } from '../../middleware/authMiddleware.js';
import { requireRoles } from '../../utils/roles.js';
import { validate } from '../../middleware/validation.js';
import { createDispute, listMyDisputes, listAllDisputes, updateDispute } from './dispute.controller.js';
import { createDisputeSchema, updateDisputeSchema } from './dispute.validation.js';

const router = Router();

router.post('/', authGuard, validate(createDisputeSchema), createDispute);
router.get('/my', authGuard, listMyDisputes);
router.get('/all', authGuard, requireRoles('ADMIN'), listAllDisputes);
router.patch('/:id', authGuard, requireRoles('ADMIN'), validate(updateDisputeSchema), updateDispute);

export default router;