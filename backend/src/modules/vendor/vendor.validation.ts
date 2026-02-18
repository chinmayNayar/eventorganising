import { z } from 'zod';

export const patchVendorBookingSchema = z.object({
  body: z.object({
    status: z.enum(['REQUESTED', 'CONFIRMED', 'COMPLETED', 'CANCELLED']),
  }),
});