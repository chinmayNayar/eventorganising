import type { PrismaClient } from '@prisma/client';
import { HttpError } from '../../middleware/errorHandler.js';

export async function createDispute(
  prisma: PrismaClient,
  userId: string,
  data: { bookingId: string; reason: string; description?: string }
) {
  const booking = await prisma.booking.findUnique({
    where: { id: data.bookingId },
    select: { userId: true },
  });
  if (!booking) throw new HttpError(404, 'Booking not found');
  if (booking.userId !== userId) throw new HttpError(403, 'Forbidden');
  return prisma.dispute.create({
    data: {
      bookingId: data.bookingId,
      raisedById: userId,
      reason: data.reason,
      description: data.description,
    },
    include: { booking: { select: { id: true, status: true, serviceId: true } } },
  });
}

export function listMyDisputes(prisma: PrismaClient, userId: string) {
  return prisma.booking.findMany({
    where: { userId },
    select: { id: true },
  }).then((bookings) =>
    prisma.dispute.findMany({
      where: { bookingId: { in: bookings.map((b) => b.id) } },
      include: { booking: { select: { id: true, status: true, scheduledDate: true } } },
      orderBy: { createdAt: 'desc' },
    })
  );
}

export function listAllDisputes(prisma: PrismaClient, status?: string) {
  const where = status ? { status: status as 'OPEN' | 'IN_PROGRESS' | 'RESOLVED' | 'CLOSED' } : {};
  return prisma.dispute.findMany({
    where,
    include: { booking: { include: { service: { select: { title: true } }, user: { select: { email: true, fullName: true } } } } },
    orderBy: { createdAt: 'desc' },
  });
}

export async function updateDisputeStatus(
  prisma: PrismaClient,
  disputeId: string,
  data: { status?: string; resolution?: string },
  adminId: string
) {
  const dispute = await prisma.dispute.findUnique({ where: { id: disputeId } });
  if (!dispute) throw new HttpError(404, 'Dispute not found');
  const update: Record<string, unknown> = {};
  if (data.status) update.status = data.status;
  if (data.resolution != null) update.resolution = data.resolution;
  if (data.status === 'RESOLVED' || data.status === 'CLOSED') {
    update.resolvedById = adminId;
    update.resolvedAt = new Date();
  }
  return prisma.dispute.update({
    where: { id: disputeId },
    data: update,
    include: { booking: true },
  });
}