import { z } from 'zod';

const objectIdRegex = /^[0-9a-fA-F]{24}$/;
const objectId = z.string().regex(objectIdRegex, 'Invalid ObjectId format');

export const bookingSchema = z.object({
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
    metadata: z.record(z.unknown()).optional(),
  }),
});

export const rescheduleSchema = z.object({
  body: z.object({
    scheduledDate: z.string().datetime().optional(),
    checkIn: z.string().datetime().optional(),
    checkOut: z.string().datetime().optional(),
    slotStart: z.string().datetime().optional(),
    slotEnd: z.string().datetime().optional(),
  }),
});

