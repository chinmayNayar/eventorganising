import { z } from 'zod';

export const validateSchema = z.object({
  body: z.object({
    code: z.string().min(1).max(50),
    amount: z.number().positive(),
  }),
});

export const createCouponSchema = z.object({
  body: z.object({
    code: z.string().min(1).max(50),
    discountType: z.enum(['PERCENT', 'FIXED']).default('PERCENT'),
    discountValue: z.number().positive(),
    minAmount: z.number().positive().optional(),
    maxUses: z.number().int().min(0).optional(),
    validFrom: z.string().datetime(),
    validTo: z.string().datetime(),
  }),
});

export const updateCouponSchema = z.object({
  body: z.object({
    isActive: z.boolean().optional(),
    validFrom: z.string().datetime().optional(),
    validTo: z.string().datetime().optional(),
  }),
});