import { z } from 'zod';

const objectId = z.string().regex(/^[0-9a-fA-F]{24}$/, 'Invalid id');

export const createBookingSchema = z.object({
  body: z.object({
    serviceId: objectId,
    roomId: objectId.optional(),
    packageId: objectId.optional(),
    couponCode: z.string().max(50).optional(),
    bookingType: z.enum(['EVENT', 'HOTEL_STAY', 'CONSULTATION']).optional().default('EVENT'),
    scheduledDate: z.string().datetime(),
    checkIn: z.string().datetime().optional(),
    checkOut: z.string().datetime().optional(),
    slotStart: z.string().datetime().optional(),
    slotEnd: z.string().datetime().optional(),
    guests: z.number().int().min(1).optional(),
  }),
});

export const createReviewSchema = z.object({
  body: z.object({
    bookingId: objectId,
    serviceId: objectId.optional(),
    rating: z.number().int().min(1).max(5),
    comment: z.string().max(2000).optional(),
  }),
});