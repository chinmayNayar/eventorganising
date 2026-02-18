import type { PrismaClient } from '@prisma/client';
import { HttpError } from '../../middleware/errorHandler.js';

export function listBookingsForVendor(prisma: PrismaClient, ownerId: string) {
  return prisma.booking.findMany({
    where: { service: { ownerId } },
    orderBy: { createdAt: 'desc' },
    include: {
      user: { select: { id: true, fullName: true, email: true } },
      service: { select: { id: true, title: true, listingType: true } },
      room: { select: { id: true, name: true } },
    },
  });
}

export async function updateBookingByVendor(
  prisma: PrismaClient,
  bookingId: string,
  ownerId: string,
  data: { status?: 'REQUESTED' | 'CONFIRMED' | 'COMPLETED' | 'CANCELLED' }
) {
  const booking = await prisma.booking.findUnique({
    where: { id: bookingId },
    include: { service: { select: { ownerId: true } } },
  });
  if (!booking) throw new HttpError(404, 'Booking not found');
  if (booking.service.ownerId !== ownerId) throw new HttpError(403, 'Forbidden');
  if (!data.status) throw new HttpError(400, 'status required');
  return prisma.booking.update({
    where: { id: bookingId },
    data: { status: data.status },
    include: {
      service: { select: { id: true, title: true } },
      user: { select: { id: true, fullName: true, email: true } },
    },
  });
}