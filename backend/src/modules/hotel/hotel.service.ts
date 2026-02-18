import type { PrismaClient } from '@prisma/client';
import { HttpError } from '../../middleware/errorHandler.js';

export async function createRoom(
  prisma: PrismaClient,
  ownerId: string,
  data: { serviceListingId: string; name: string; roomType?: string; capacity?: number; pricePerNight: number }
) {
  const listing = await prisma.serviceListing.findUnique({
    where: { id: data.serviceListingId },
    select: { ownerId: true, listingType: true },
  });
  if (!listing) throw new HttpError(404, 'Service not found');
  if (listing.ownerId !== ownerId) throw new HttpError(403, 'Forbidden');
  if (listing.listingType !== 'HOTEL_RESORT') throw new HttpError(400, 'Only hotel listings can have rooms');
  return prisma.room.create({
    data: {
      serviceListingId: data.serviceListingId,
      name: data.name,
      roomType: data.roomType,
      capacity: data.capacity ?? 1,
      pricePerNight: data.pricePerNight,
    },
  });
}

export function listBookingsForHotel(prisma: PrismaClient, ownerId: string) {
  return prisma.booking.findMany({
    where: { service: { ownerId, listingType: 'HOTEL_RESORT' } },
    orderBy: { createdAt: 'desc' },
    include: {
      user: { select: { id: true, fullName: true, email: true } },
      service: { select: { id: true, title: true } },
      room: { select: { id: true, name: true, pricePerNight: true } },
    },
  });
}