import type { PrismaClient } from '@prisma/client';
import { HttpError } from '../../middleware/errorHandler.js';

export async function createSlot(
  prisma: PrismaClient,
  ownerId: string,
  data: { serviceListingId: string; startTime: string; endTime: string }
) {
  const listing = await prisma.serviceListing.findUnique({
    where: { id: data.serviceListingId },
    select: { ownerId: true, listingType: true },
  });
  if (!listing) throw new HttpError(404, 'Service not found');
  if (listing.ownerId !== ownerId) throw new HttpError(403, 'Forbidden');
  if (listing.listingType !== 'CONSULTATION') throw new HttpError(400, 'Only consultation listings can have slots');
  const start = new Date(data.startTime);
  const end = new Date(data.endTime);
  if (end <= start) throw new HttpError(400, 'endTime must be after startTime');
  return prisma.expertSlot.create({
    data: {
      serviceListingId: data.serviceListingId,
      startTime: start,
      endTime: end,
    },
  });
}

export function listBookingsForExpert(prisma: PrismaClient, ownerId: string) {
  return prisma.booking.findMany({
    where: { service: { ownerId, listingType: 'CONSULTATION' } },
    orderBy: { createdAt: 'desc' },
    include: {
      user: { select: { id: true, fullName: true, email: true } },
      service: { select: { id: true, title: true } },
    },
  });
}