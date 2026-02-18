import type { PrismaClient } from '@prisma/client';
import { HttpError } from '../../middleware/errorHandler.js';

export async function createTicket(
  prisma: PrismaClient,
  requesterId: string,
  data: { subject: string; description?: string; message?: string; bookingId?: string; priority?: string; category?: string }
) {
  const description = data.description ?? data.message ?? '';
  return prisma.supportTicket.create({
    data: {
      requesterId,
      subject: data.subject,
      description,
      bookingId: data.bookingId ?? undefined,
      priority: (data.priority as 'LOW' | 'MEDIUM' | 'HIGH' | 'URGENT') || 'MEDIUM',
      category: data.category,
    },
    include: {
      requester: { select: { id: true, email: true, fullName: true } },
      booking: { select: { id: true, status: true, serviceId: true } },
    },
  });
}

export async function listTickets(
  prisma: PrismaClient,
  userId: string,
  isSupport: boolean,
  filters: { status?: string; assigneeId?: string } = {}
) {
  const where: Record<string, unknown> = {};
  if (!isSupport) {
    where.requesterId = userId;
  } else {
    if (filters.assigneeId === 'me') where.assigneeId = userId;
    else if (filters.assigneeId) where.assigneeId = filters.assigneeId;
    if (filters.status) where.status = filters.status;
  }

  return prisma.supportTicket.findMany({
    where,
    orderBy: { createdAt: 'desc' },
    include: {
      requester: { select: { id: true, email: true, fullName: true } },
      assignee: { select: { id: true, email: true, fullName: true } },
      booking: { select: { id: true, status: true } },
    },
  });
}

export async function getTicketById(prisma: PrismaClient, ticketId: string, userId: string, isSupport: boolean) {
  const ticket = await prisma.supportTicket.findUnique({
    where: { id: ticketId },
    include: {
      requester: { select: { id: true, email: true, fullName: true } },
      assignee: { select: { id: true, email: true, fullName: true } },
      booking: { select: { id: true, status: true, serviceId: true } },
      replies: {
        orderBy: { createdAt: 'asc' },
        include: { user: { select: { id: true, fullName: true, email: true } } },
      },
    },
  });
  if (!ticket) throw new HttpError(404, 'Ticket not found');
  if (!isSupport && ticket.requesterId !== userId) {
    throw new HttpError(403, 'Forbidden');
  }
  if (!isSupport && ticket.replies && Array.isArray(ticket.replies)) {
    const filtered = ticket.replies.filter((r) => !r.isInternal);
    (ticket as { replies: typeof ticket.replies }).replies = filtered;
  }
  return ticket;
}

export async function addReply(
  prisma: PrismaClient,
  ticketId: string,
  userId: string,
  data: { message: string; isInternal?: boolean },
  isSupport: boolean
) {
  const ticket = await prisma.supportTicket.findUnique({ where: { id: ticketId } });
  if (!ticket) throw new HttpError(404, 'Ticket not found');
  if (!isSupport && ticket.requesterId !== userId) throw new HttpError(403, 'Forbidden');
  if (data.isInternal && !isSupport) throw new HttpError(403, 'Only support can add internal replies');

  return prisma.ticketReply.create({
    data: {
      ticketId,
      userId,
      message: data.message,
      isInternal: data.isInternal ?? false,
    },
    include: { user: { select: { id: true, fullName: true, email: true } } },
  });
}

export async function updateTicketStatus(
  prisma: PrismaClient,
  ticketId: string,
  status: string,
  isSupport: boolean
) {
  if (!isSupport) throw new HttpError(403, 'Only support can update ticket status');
  const ticket = await prisma.supportTicket.findUnique({ where: { id: ticketId } });
  if (!ticket) throw new HttpError(404, 'Ticket not found');

  return prisma.supportTicket.update({
    where: { id: ticketId },
    data: {
      status: status as 'OPEN' | 'IN_PROGRESS' | 'WAITING_CUSTOMER' | 'RESOLVED' | 'CLOSED',
      ...(status === 'CLOSED' || status === 'RESOLVED' ? { closedAt: new Date() } : {}),
    },
    include: {
      requester: { select: { id: true, email: true, fullName: true } },
      assignee: { select: { id: true, email: true, fullName: true } },
    },
  });
}

export async function assignTicket(
  prisma: PrismaClient,
  ticketId: string,
  assigneeId: string | null,
  isSupport: boolean
) {
  if (!isSupport) throw new HttpError(403, 'Only support can assign tickets');
  const ticket = await prisma.supportTicket.findUnique({ where: { id: ticketId } });
  if (!ticket) throw new HttpError(404, 'Ticket not found');

  return prisma.supportTicket.update({
    where: { id: ticketId },
    data: { assigneeId: assigneeId || undefined },
    include: {
      requester: { select: { id: true, email: true, fullName: true } },
      assignee: { select: { id: true, email: true, fullName: true } },
      booking: { select: { id: true, status: true } },
    },
  });
}

export async function setAdminReply(
  prisma: PrismaClient,
  ticketId: string,
  adminReply: string,
  isAdminOrSupport: boolean
) {
  if (!isAdminOrSupport) throw new HttpError(403, 'Only admin/support can add admin reply');
  const ticket = await prisma.supportTicket.findUnique({ where: { id: ticketId } });
  if (!ticket) throw new HttpError(404, 'Ticket not found');

  return prisma.supportTicket.update({
    where: { id: ticketId },
    data: { adminReply },
    include: {
      requester: { select: { id: true, email: true, fullName: true } },
      assignee: { select: { id: true, email: true, fullName: true } },
      booking: { select: { id: true, status: true } },
    },
  });
}