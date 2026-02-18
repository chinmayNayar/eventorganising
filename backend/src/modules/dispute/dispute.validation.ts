import { z } from 'zod';

const objectId = z.string().regex(/^[0-9a-fA-F]{24}$/, 'Invalid id');

export const createDisputeSchema = z.object({
  body: z.object({
    bookingId: objectId,
    reason: z.string().min(1).max(200),
    description: z.string().max(2000).optional(),
  }),
});

export const updateDisputeSchema = z.object({
  body: z.object({
    status: z.enum(['OPEN', 'IN_PROGRESS', 'RESOLVED', 'CLOSED']).optional(),
    resolution: z.string().max(2000).optional(),
  }),
});