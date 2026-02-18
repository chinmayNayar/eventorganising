import { z } from 'zod';

const objectIdRegex = /^[0-9a-fA-F]{24}$/;
const objectId = z.string().regex(objectIdRegex, 'Invalid ObjectId format');

export const initiatePaymentSchema = z.object({
  body: z.object({
    bookingId: objectId,
  }),
});

export const createPaymentSchema = z.object({
  body: z.object({
    bookingId: objectId,
    amount: z.number().positive(),
    currency: z.string().length(3).optional().default('INR'),
  }),
});