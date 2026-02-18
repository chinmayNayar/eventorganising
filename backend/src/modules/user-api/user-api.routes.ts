import { Router } from 'express';

import { authGuard } from '../../middleware/authMiddleware.js';
import { validate } from '../../middleware/validation.js';
import { getServices, getVendors, getHotels, postBooking, getBookingsByUserId, postReview } from './user-api.controller.js';
import { createBookingSchema, createReviewSchema } from './user-api.validation.js';

const router = Router();

router.get('/services', getServices);
router.get('/vendors', getVendors);
router.get('/hotels', getHotels);
router.post('/bookings', authGuard, validate(createBookingSchema), postBooking);
router.get('/bookings/:userId', authGuard, getBookingsByUserId);
router.post('/reviews', authGuard, validate(createReviewSchema), postReview);

export default router;