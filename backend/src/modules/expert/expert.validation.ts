import { z } from 'zod';

const objectId = z.string().regex(/^[0-9a-fA-F]{24}$/, 'Invalid id');

export const createSlotSchema = z.object({
  body: z.object({
    serviceListingId: objectId,
    startTime: z.string().datetime(),
    endTime: z.string().datetime(),
  }),
});