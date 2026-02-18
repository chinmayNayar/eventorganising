import type { Prisma } from '@prisma/client';
import type { PrismaClient } from '@prisma/client';
import { HttpError } from '../../middleware/errorHandler.js';
import * as couponService from '../coupon/coupon.service.js';
import { checkAvailability } from './availability.service.js';
import * as bookingRepository from './booking.repository.js';

/** Allowed transitions: REQUESTED -> PENDING_PAYMENT -> CONFIRMED -> COMPLETED; any -> CANCELLED */
export const BOOKING_STATUS_TRANSITIONS: Record<string, string[]> = {
  REQUESTED: ['PENDING_PAYMENT', 'CANCELLED'],
  PENDING_PAYMENT: ['CONFIRMED', 'CANCELLED'],
  CONFIRMED: ['COMPLETED', 'CANCELLED'],
  COMPLETED: [],
  CANCELLED: [],
};

export function canTransition(current: string, next: string): boolean {
  const allowed = BOOKING_STATUS_TRANSITIONS[current];
  return allowed ? allowed.includes(next) : false;
}

export async function createBooking(
  prisma: PrismaClient,
  userId: string,
  data: {
    serviceId: string;
    roomId?: string;
    packageId?: string;
    couponCode?: string;
    bookingType?: 'EVENT' | 'HOTEL_STAY' | 'CONSULTATION';
    scheduledDate: string;
    checkIn?: string;
    checkOut?: string;
    slotStart?: string;
    slotEnd?: string;
    guests?: number;
    metadata?: Record<string, unknown>;
  }
) {
  const service = await prisma.serviceListing.findUnique({
    where: { id: data.serviceId },
    select: { status: true, ownerId: true, price: true },
  });
  if (!service) throw new HttpError(404, 'Service not found');
  if (service.status !== 'PUBLISHED') throw new HttpError(400, 'Service is not available for booking');

  const availability = await checkAvailability(prisma, {
    serviceId: data.serviceId,
    bookingType: (data.bookingType as 'EVENT' | 'HOTEL_STAY' | 'CONSULTATION') || 'EVENT',
    scheduledDate: data.scheduledDate,
    checkIn: data.checkIn,
    checkOut: data.checkOut,
    roomId: data.roomId,
    slotStart: data.slotStart,
    slotEnd: data.slotEnd,
  });
  if (!availability.available) {
    throw new HttpError(400, availability.message ?? 'Not available');
  }

  if (data.roomId) {
    const room = await prisma.room.findFirst({
      where: { id: data.roomId, serviceListingId: data.serviceId, status: 'AVAILABLE' },
    });
    if (!room) throw new HttpError(400, 'Room not found or not available for this service');
  }

  let packagePrice: number | null = null;
  if (data.packageId) {
    const pkg = await prisma.package.findFirst({
      where: { id: data.packageId, serviceListingId: data.serviceId, isActive: true },
    });
    if (!pkg) throw new HttpError(400, 'Invalid package for this service');
    packagePrice = pkg.price;
  }
  const bookingAmount = packagePrice ?? service.price;
  let couponId: string | undefined;
  if (data.couponCode) {
    const couponResult = await couponService.validateCoupon(prisma, data.couponCode, bookingAmount);
    couponId = couponResult.id;
  }

  const bookingType = (data.bookingType as 'EVENT' | 'HOTEL_STAY' | 'CONSULTATION') || 'EVENT';

  const createInput: Prisma.BookingCreateInput = {
    user: { connect: { id: userId } },
    service: { connect: { id: data.serviceId } },
    status: 'REQUESTED',
    bookingType,
    scheduledDate: new Date(data.scheduledDate),
    checkIn: data.checkIn ? new Date(data.checkIn) : undefined,
    checkOut: data.checkOut ? new Date(data.checkOut) : undefined,
    slotStart: data.slotStart ? new Date(data.slotStart) : undefined,
    slotEnd: data.slotEnd ? new Date(data.slotEnd) : undefined,
    guests: data.guests,
    metadata: (data.metadata ?? undefined) as Prisma.InputJsonValue | undefined,
  };
  if (data.roomId) createInput.room = { connect: { id: data.roomId } };
  if (data.packageId) createInput.package = { connect: { id: data.packageId } };
  if (couponId) createInput.coupon = { connect: { id: couponId } };

  const booking = await bookingRepository.createBooking(prisma, createInput);

  if (bookingType === 'CONSULTATION') {
    await prisma.consultancyBooking.create({
      data: {
        bookingId: booking.id,
        expertServiceId: data.serviceId,
      },
    });
  }

  return prisma.booking.findUniqueOrThrow({
    where: { id: booking.id },
    include: {
      service: { select: { id: true, title: true, listingType: true } },
      room: { select: { id: true, name: true, pricePerNight: true } },
      package: { select: { id: true, name: true, price: true } },
      coupon: true,
      consultancyBooking: { select: { id: true, expertServiceId: true } },
    },
  });
}

export async function getBookingById(prisma: PrismaClient, bookingId: string, userId: string) {
  const booking = await bookingRepository.findBookingById(prisma, bookingId, {
    service: { select: { id: true, title: true, listingType: true, location: true } },
    room: { select: { id: true, name: true, pricePerNight: true } },
    package: { select: { id: true, name: true, price: true } },
    payment: true,
    reviews: { select: { id: true, rating: true, comment: true, createdAt: true } },
    consultancyBooking: { select: { id: true, expertServiceId: true } },
  });
  if (!booking) throw new HttpError(404, 'Booking not found');
  if (booking.userId !== userId) throw new HttpError(403, 'Forbidden');
  return booking;
}

export function listMyBookings(prisma: PrismaClient, userId: string) {
  return bookingRepository.listBookingsByUserId(prisma, userId);
}

export async function cancelBooking(prisma: PrismaClient, bookingId: string, userId: string) {
  const booking = await prisma.booking.findUnique({
    where: { id: bookingId },
    include: { user: true, service: { select: { ownerId: true } } },
  });
  if (!booking) throw new HttpError(404, 'Booking not found');
  if (booking.userId !== userId && booking.service.ownerId !== userId) {
    throw new HttpError(403, 'Forbidden');
  }
  if (booking.status === 'CANCELLED') throw new HttpError(400, 'Booking already cancelled');

  await prisma.$transaction(async (tx) => {
    await tx.booking.update({
      where: { id: bookingId },
      data: { status: 'CANCELLED' },
    });
    if (booking.roomId && booking.status === 'CONFIRMED') {
      await tx.room.updateMany({
        where: { id: booking.roomId },
        data: { status: 'AVAILABLE' },
      });
    }
    // Release expert slot on cancel: by bookingId if set (after payment), else by time range
    if (
      booking.bookingType === 'CONSULTATION' &&
      (booking.slotStart && booking.slotEnd) &&
      booking.status === 'CONFIRMED'
    ) {
      await tx.expertSlot.updateMany({
        where: {
          OR: [
            { bookingId: bookingId },
            {
              serviceListingId: booking.serviceId,
              startTime: { lte: booking.slotStart },
              endTime: { gte: booking.slotEnd },
            },
          ],
        },
        data: { status: 'AVAILABLE', bookingId: null },
      });
    }
  });

  return prisma.booking.findUniqueOrThrow({
    where: { id: bookingId },
    include: { service: { select: { id: true, title: true } } },
  });
}

/** Mark booking as COMPLETED (e.g. after service delivered). Only from CONFIRMED. */
export async function completeBooking(prisma: PrismaClient, bookingId: string, userId: string) {
  const booking = await prisma.booking.findUnique({
    where: { id: bookingId },
    include: { service: { select: { ownerId: true } } },
  });
  if (!booking) throw new HttpError(404, 'Booking not found');
  if (booking.service.ownerId !== userId) throw new HttpError(403, 'Only vendor can mark booking completed');
  if (booking.status !== 'CONFIRMED') throw new HttpError(400, `Booking must be CONFIRMED to complete (current: ${booking.status})`);
  return bookingRepository.updateBooking(prisma, bookingId, { status: 'COMPLETED' });
}

export async function rescheduleBooking(
  prisma: PrismaClient,
  bookingId: string,
  userId: string,
  data: {
    scheduledDate?: string;
    checkIn?: string;
    checkOut?: string;
    slotStart?: string;
    slotEnd?: string;
  }
) {
  const booking = await prisma.booking.findUnique({
    where: { id: bookingId },
    include: { service: { select: { ownerId: true } } },
  });
  if (!booking) throw new HttpError(404, 'Booking not found');
  if (booking.userId !== userId && booking.service.ownerId !== userId) {
    throw new HttpError(403, 'Forbidden');
  }
  if (booking.status === 'CANCELLED') throw new HttpError(400, 'Cannot reschedule cancelled booking');
  const update: Record<string, unknown> = {};
  if (data.scheduledDate) update.scheduledDate = new Date(data.scheduledDate);
  if (data.checkIn) update.checkIn = new Date(data.checkIn);
  if (data.checkOut) update.checkOut = new Date(data.checkOut);
  if (data.slotStart) update.slotStart = new Date(data.slotStart);
  if (data.slotEnd) update.slotEnd = new Date(data.slotEnd);
  if (Object.keys(update).length === 0) throw new HttpError(400, 'No reschedule fields provided');
  return bookingRepository.updateBooking(prisma, bookingId, update as Prisma.BookingUpdateInput);
}

