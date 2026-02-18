import { Router } from 'express';

import { authGuard } from '../../middleware/authMiddleware.js';
import { validate } from '../../middleware/validation.js';
import { checkAvailabilityRoute, createBooking, listMyBookings, getBooking, cancelBooking, rescheduleBooking, completeBooking } from './booking.controller.js';
import { bookingSchema, rescheduleSchema } from './booking.validation.js';

const router = Router();

router.get('/availability', checkAvailabilityRoute);
router.post('/create', authGuard, validate(bookingSchema), createBooking);
router.get('/my', authGuard, listMyBookings);
router.get('/:id', authGuard, getBooking);
router.patch('/:id/cancel', authGuard, cancelBooking);
router.patch('/:id/reschedule', authGuard, validate(rescheduleSchema), rescheduleBooking);
router.patch('/:id/complete', authGuard, completeBooking);

export default router;

