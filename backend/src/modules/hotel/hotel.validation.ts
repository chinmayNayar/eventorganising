import { z } from 'zod';

const objectId = z.string().regex(/^[0-9a-fA-F]{24}$/, 'Invalid id');

export const createRoomSchema = z.object({
  body: z.object({
    serviceListingId: objectId,
    name: z.string().min(1),
    roomType: z.string().max(50).optional(),
    capacity: z.number().int().min(1).optional().default(1),
    pricePerNight: z.number().positive(),
  }),
});