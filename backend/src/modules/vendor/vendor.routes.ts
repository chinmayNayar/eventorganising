import { Router } from 'express';

import { authGuard } from '../../middleware/authMiddleware.js';
import { requireRoles } from '../../utils/roles.js';
import { validate } from '../../middleware/validation.js';
import { postVendorService, getVendorBookings, patchVendorBooking } from './vendor.controller.js';
import { createServiceSchema } from '../service/service.validation.js';
import { patchVendorBookingSchema } from './vendor.validation.js';

const router = Router();

router.use(authGuard, requireRoles('PROVIDER', 'VENDOR'));

router.post('/services', validate(createServiceSchema), postVendorService);
router.get('/bookings', getVendorBookings);
router.patch('/booking/:id', validate(patchVendorBookingSchema), patchVendorBooking);

export default router;