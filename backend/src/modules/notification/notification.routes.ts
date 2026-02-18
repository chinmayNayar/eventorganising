import { Router } from 'express';

import { authGuard } from '../../middleware/authMiddleware.js';
import { listMine, markRead } from './notification.controller.js';

const router = Router();

router.get('/', authGuard, listMine);
router.patch('/:id/read', authGuard, markRead);

export default router;