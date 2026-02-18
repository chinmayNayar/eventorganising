/**
 * Booking repository: Booking and related data access.
 */

import type { Prisma } from '@prisma/client';
import type { PrismaClient } from '@prisma/client';
import type { BookingStatus } from '@prisma/client';

export function findBookingById(prisma: PrismaClient, bookingId: string, include?: object) {
  return prisma.booking.findUnique({
    where: { id: bookingId },
    include: include ?? {
      service: { select: { id: true, title: true, listingType: true, location: true, ownerId: true, price: true } },
      room: true,
      payment: true,
      reviews: { select: { id: true, rating: true, comment: true, createdAt: true } },
      consultancyBooking: { select: { id: true, expertServiceId: true } },
    },
  });
}

export function createBooking(prisma: PrismaClient, data: Prisma.BookingCreateInput) {
  return prisma.booking.create({
    data,
    include: {
      service: { select: { id: true, title: true, listingType: true } },
      room: { select: { id: true, name: true, pricePerNight: true } },
      package: { select: { id: true, name: true, price: true } },
      coupon: true,
      consultancyBooking: true,
    },
  });
}

export function updateBookingStatus(prisma: PrismaClient, bookingId: string, status: BookingStatus) {
  return prisma.booking.update({
    where: { id: bookingId },
    data: { status },
  });
}

export function updateBooking(prisma: PrismaClient, bookingId: string, data: Prisma.BookingUpdateInput) {
  return prisma.booking.update({
    where: { id: bookingId },
    data,
    include: { service: { select: { id: true, title: true } } },
  });
}

export function listBookingsByUserId(prisma: PrismaClient, userId: string) {
  return prisma.booking.findMany({
    where: { userId },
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
