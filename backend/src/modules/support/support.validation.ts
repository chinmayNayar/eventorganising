import { z } from 'zod';

const objectId = z.string().regex(/^[0-9a-fA-F]{24}$/, 'Invalid id');

export const createTicketSchema = z.object({
  body: z
    .object({
      subject: z.string().min(1).max(200),
      description: z.string().min(1).max(5000).optional(),
      message: z.string().min(1).max(5000).optional(),
      bookingId: objectId.optional(),
      priority: z.enum(['LOW', 'MEDIUM', 'HIGH', 'URGENT']).optional().default('MEDIUM'),
      category: z.string().max(100).optional(),
    })
    .refine((d) => (d.description ?? d.message)?.length, { message: 'description or message required' }),
});

export const adminReplySchema = z.object({
  body: z.object({
    adminReply: z.string().min(1).max(5000),
  }),
});

export const replySchema = z.object({
  body: z.object({
    message: z.string().min(1).max(5000),
    isInternal: z.boolean().optional().default(false),
  }),
});

export const updateTicketStatusSchema = z.object({
  body: z.object({
    status: z.enum(['OPEN', 'IN_PROGRESS', 'WAITING_CUSTOMER', 'RESOLVED', 'CLOSED']),
  }),
});

export const assignTicketSchema = z.object({
  body: z.object({
    assigneeId: z.string().optional(), // null to unassign
  }),
});