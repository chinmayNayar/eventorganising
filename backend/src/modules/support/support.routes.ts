import { Router } from 'express';

import { authGuard } from '../../middleware/authMiddleware.js';
import { requireRoles } from '../../utils/roles.js';
import { validate } from '../../middleware/validation.js';
import {
  createTicket,
  listTickets,
  getTicket,
  addReply,
  updateStatus,
  assign,
  setAdminReply,
} from './support.controller.js';
import {
  createTicketSchema,
  replySchema,
  updateTicketStatusSchema,
  assignTicketSchema,
  adminReplySchema,
} from './support.validation.js';

const router = Router();

router.use(authGuard);

router.post('/tickets', validate(createTicketSchema), createTicket);
router.get('/tickets', listTickets);
router.get('/tickets/:id', getTicket);
router.post('/tickets/:id/replies', validate(replySchema), addReply);
router.patch('/tickets/:id/status', validate(updateTicketStatusSchema), requireRoles('SUPPORT', 'ADMIN'), updateStatus);
router.patch('/tickets/:id/assign', validate(assignTicketSchema), requireRoles('SUPPORT', 'ADMIN'), assign);
router.patch('/tickets/:id/admin-reply', validate(adminReplySchema), requireRoles('SUPPORT', 'ADMIN'), setAdminReply);

export default router;