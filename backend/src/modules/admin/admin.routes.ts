import { Router } from 'express';

import { authGuard } from '../../middleware/authMiddleware.js';
import { requireRoles } from '../../utils/roles.js';
import { dashboard, services, users, verifications, listVendors, approveVendor, kycPending, approveKyc, rejectKyc, createManager, updateManager, deleteManager, assignManager, createNodalOfficer, listNodalOfficers, assignOfficerToArea, listRecommendations, approveRecommendation, rejectRecommendation, listServiceCategories, createServiceCategory, updateServiceCategory, deleteServiceCategory, listBookings, listCommissions, reports, listCoupons, createCoupon, updateCoupon, deleteCoupon, listFormFields, getFormField, createFormField, updateFormField, deleteFormField, listVerificationCheckpoints, getVerificationCheckpoint, createVerificationCheckpoint, updateVerificationCheckpoint, deleteVerificationCheckpoint } from './admin.controller.js';
import { validate } from '../../middleware/validation.js';
import { createManagerSchema, updateManagerSchema, managerIdParamSchema, recommendationIdSchema, serviceCategoryIdSchema, assignManagerSchema } from './admin.validation.js';
import { createCouponSchema, updateCouponSchema } from '../coupon/coupon.validation.js';

const router = Router();

router.use(authGuard, requireRoles('ADMIN'));

router.get('/dashboard', dashboard);
router.get('/services', services);
router.get('/users', users);
router.get('/verifications', verifications);
router.get('/vendors', listVendors);
router.patch('/vendor/:id/approve', approveVendor);
router.get('/kyc-pending', kycPending);
router.post('/kyc/:id/approve', approveKyc);
router.post('/kyc/:id/reject', rejectKyc);
router.post('/managers', validate(createManagerSchema), createManager);
router.put('/managers/:id', validate(updateManagerSchema), updateManager);
router.delete('/managers/:id', validate(managerIdParamSchema), deleteManager);
router.post('/assign-manager', validate(assignManagerSchema), assignManager);

// Nodal Officer Routes
router.post('/nodal-officers', createNodalOfficer);
router.get('/nodal-officers', listNodalOfficers);
router.post('/nodal-officers/assign', assignOfficerToArea);
router.get('/recommendations', listRecommendations);
router.post('/recommendations/:id/approve', validate(recommendationIdSchema), approveRecommendation);
router.post('/recommendations/:id/reject', validate(recommendationIdSchema), rejectRecommendation);

// Service Category Routes
router.get('/service-categories', listServiceCategories);
router.post('/service-categories', createServiceCategory);
router.put('/service-categories/:id', validate(serviceCategoryIdSchema), updateServiceCategory);
router.delete('/service-categories/:id', validate(serviceCategoryIdSchema), deleteServiceCategory);

router.get('/bookings', listBookings);
router.get('/commissions', listCommissions);
router.get('/reports', reports);

router.get('/coupons', listCoupons);
router.post('/coupons', validate(createCouponSchema), createCoupon);
router.patch('/coupons/:id', validate(updateCouponSchema), updateCoupon);
router.delete('/coupons/:id', deleteCoupon);

// Form fields & verification checkpoints (stub - returns empty until models added)
router.get('/form-fields', listFormFields);
router.get('/form-fields/:id', getFormField);
router.post('/form-fields', createFormField);
router.put('/form-fields/:id', updateFormField);
router.delete('/form-fields/:id', deleteFormField);
router.get('/verification-checkpoints', listVerificationCheckpoints);
router.get('/verification-checkpoints/:id', getVerificationCheckpoint);
router.post('/verification-checkpoints', createVerificationCheckpoint);
router.put('/verification-checkpoints/:id', updateVerificationCheckpoint);
router.delete('/verification-checkpoints/:id', deleteVerificationCheckpoint);

export default router;

