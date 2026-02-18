import { z } from 'zod';

const objectIdRegex = /^[0-9a-fA-F]{24}$/;
const objectId = z.string().regex(objectIdRegex, 'Invalid ObjectId format');

export const createReviewSchema = z.object({
  body: z.object({
    bookingId: objectId,
    serviceId: objectId.optional(), // derived from booking if omitted
    rating: z.number().int().min(1).max(5),
    comment: z.string().max(2000).optional(),
  }),
});