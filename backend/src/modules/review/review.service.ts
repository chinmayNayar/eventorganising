import type { PrismaClient } from '@prisma/client';
import { HttpError } from '../../middleware/errorHandler.js';

/**
 * Create review. Requires bookingId; booking must be COMPLETED (prevent review without completed booking).
 * serviceId is derived from booking when bookingId is provided.
 */
export async function createReview(
  prisma: PrismaClient,
  userId: string,
  data: { serviceId?: string; bookingId: string; rating: number; comment?: string }
) {
  const booking = await prisma.booking.findFirst({
    where: { id: data.bookingId, userId },
    include: { service: { select: { id: true } } },
  });
  if (!booking) throw new HttpError(404, 'Booking not found or not yours');
  if (booking.status !== 'COMPLETED') {
    throw new HttpError(400, 'You can only review a completed booking');
  }
  const serviceId = data.serviceId ?? booking.serviceId;
  if (booking.serviceId !== serviceId) throw new HttpError(400, 'Booking does not match service');

  const existingByBooking = await prisma.review.findFirst({
    where: { bookingId: data.bookingId },
  });
  if (existingByBooking) throw new HttpError(409, 'You have already reviewed this booking');

  return prisma.review.create({
    data: {
      serviceId,
      userId,
      bookingId: data.bookingId,
      rating: data.rating,
      comment: data.comment,
    },
    include: {
      user: { select: { id: true, fullName: true } },
      booking: { select: { id: true } },
      service: { select: { id: true, title: true } },
    },
  });
}

export function listByService(prisma: PrismaClient, serviceId: string) {
  return prisma.review.findMany({
    where: { serviceId },
    orderBy: { createdAt: 'desc' },
    include: {
      user: { select: { id: true, fullName: true } },
    },
  });
}