import type { PrismaClient } from '@prisma/client';
import { HttpError } from '../../middleware/errorHandler.js';

export function listServices(prisma: PrismaClient, filters?: { listingType?: string; search?: string; location?: string }) {
  const where: Record<string, unknown> = { status: 'PUBLISHED' };
  if (filters?.listingType) where.listingType = filters.listingType;
  if (filters?.location) where.location = { contains: filters.location };
  if (filters?.search) {
    where.OR = [
      { title: { contains: filters.search } },
      { description: { contains: filters.search } },
    ];
  }
  return prisma.serviceListing.findMany({
    where: where as object,
    include: { category: { select: { id: true, name: true } } },
    orderBy: { publishedAt: 'desc' },
  });
}

export function listVendors(prisma: PrismaClient) {
  return prisma.serviceProvider.findMany({
    where: { status: 'APPROVED' },
    include: { user: { select: { id: true, fullName: true, email: true } } },
  });
}

export function listHotels(prisma: PrismaClient) {
  return prisma.serviceListing.findMany({
    where: { status: 'PUBLISHED', listingType: 'HOTEL_RESORT' },
    include: { category: { select: { id: true, name: true } }, rooms: true },
    orderBy: { publishedAt: 'desc' },
  });
}

export function listBookingsByUserId(prisma: PrismaClient, requestedUserId: string, requestUserId: string, isAdmin: boolean) {
  if (requestedUserId !== requestUserId && !isAdmin) {
    throw new HttpError(403, 'Forbidden');
  }
  return prisma.booking.findMany({
    where: { userId: requestedUserId },
    orderBy: { createdAt: 'desc' },
    include: {
      service: { select: { id: true, title: true, listingType: true, location: true } },
      room: { select: { id: true, name: true, pricePerNight: true } },
      package: { select: { id: true, name: true, price: true } },
      payment: { select: { id: true, amount: true, status: true } },
      consultancyBooking: { select: { id: true, expertServiceId: true } },
    },
  });
}