import { Router } from 'express';

import { authGuard } from '../../middleware/authMiddleware.js';
import { requireRoles } from '../../utils/roles.js';
import { validate } from '../../middleware/validation.js';
import { postHotelRoom, getHotelBookings } from './hotel.controller.js';
import { createRoomSchema } from './hotel.validation.js';

const router = Router();

router.use(authGuard, requireRoles('HOTEL'));

router.post('/rooms', validate(createRoomSchema), postHotelRoom);
router.get('/bookings', getHotelBookings);

export default router;