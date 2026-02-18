import type { PrismaClient } from '@prisma/client';
import type { Booking } from '@prisma/client';
import { HttpError } from '../../middleware/errorHandler.js';

const ACTIVE_BOOKING_STATUSES = ['REQUESTED', 'PENDING_PAYMENT', 'CONFIRMED'] as const;

export type AvailabilityParams = {
  serviceId: string;
  bookingType: 'EVENT' | 'HOTEL_STAY' | 'CONSULTATION';
  scheduledDate?: string;
  checkIn?: string;
  checkOut?: string;
  roomId?: string;
  slotStart?: string;
  slotEnd?: string;
};

export type AvailabilityResult = {
  available: boolean;
  message?: string;
  details?: { slotId?: string; roomId?: string };
};

/**
 * Check availability for vendor (EVENT), hotel (HOTEL_STAY), or expert (CONSULTATION).
 * - EVENT: same service not already booked on scheduledDate (one booking per date).
 * - HOTEL_STAY: room not booked for overlapping checkIn–checkOut.
 * - CONSULTATION: expert has an available slot overlapping slotStart–slotEnd.
 */
export async function checkAvailability(
  prisma: PrismaClient,
  params: AvailabilityParams
): Promise<AvailabilityResult> {
  const service = await prisma.serviceListing.findUnique({
    where: { id: params.serviceId },
    select: { id: true, status: true, listingType: true },
  });
  if (!service) throw new HttpError(404, 'Service not found');
  if (service.status !== 'PUBLISHED') {
    return { available: false, message: 'Service is not available for booking' };
  }

  switch (params.bookingType) {
    case 'EVENT': {
      const scheduledDate = params.scheduledDate ? new Date(params.scheduledDate) : undefined;
      if (!scheduledDate) return { available: false, message: 'scheduledDate required for EVENT' };
      const slotStart = params.slotStart ? new Date(params.slotStart) : undefined;
      const slotEnd = params.slotEnd ? new Date(params.slotEnd) : undefined;

      // If time slots provided: check overlapping date/time with other bookings
      if (slotStart && slotEnd) {
        if (slotEnd <= slotStart) {
          return { available: false, message: 'slotEnd must be after slotStart' };
        }
        const overlapping = await prisma.booking.count({
          where: {
            serviceId: params.serviceId,
            status: { in: [...ACTIVE_BOOKING_STATUSES] },
            slotStart: { lt: slotEnd },
            slotEnd: { gt: slotStart },
          },
        });
        return {
          available: overlapping === 0,
          message: overlapping > 0 ? 'This time slot is already booked for this venue' : undefined,
        };
      }

      // No time slots: same-day conflict (one booking per date)
      const startOfDay = new Date(scheduledDate);
      startOfDay.setUTCHours(0, 0, 0, 0);
      const endOfDay = new Date(scheduledDate);
      endOfDay.setUTCHours(23, 59, 59, 999);
      const existing = await prisma.booking.count({
        where: {
          serviceId: params.serviceId,
          status: { in: [...ACTIVE_BOOKING_STATUSES] },
          scheduledDate: { gte: startOfDay, lte: endOfDay },
        },
      });
      return {
        available: existing === 0,
        message: existing > 0 ? 'This date is already booked for this venue' : undefined,
      };
    }

    case 'HOTEL_STAY': {
      const checkIn = params.checkIn ? new Date(params.checkIn) : undefined;
      const checkOut = params.checkOut ? new Date(params.checkOut) : undefined;
      if (!checkIn || !checkOut) {
        return { available: false, message: 'checkIn and checkOut required for HOTEL_STAY' };
      }
      if (checkOut <= checkIn) {
        return { available: false, message: 'checkOut must be after checkIn' };
      }
      const roomId = params.roomId;
      if (!roomId) {
        const room = await prisma.room.findFirst({
          where: { serviceListingId: params.serviceId, status: 'AVAILABLE' },
        });
        if (!room) return { available: false, message: 'No available room for this hotel' };
        const overlapping = await prisma.booking.count({
          where: {
            roomId: room.id,
            status: { in: [...ACTIVE_BOOKING_STATUSES] },
            OR: [
              { checkIn: { lt: checkOut }, checkOut: { gt: checkIn } },
            ],
          },
        });
        return {
          available: overlapping === 0,
          details: { roomId: room.id },
          message: overlapping > 0 ? 'Room is booked for selected dates' : undefined,
        };
      }
      const room = await prisma.room.findFirst({
        where: { id: roomId, serviceListingId: params.serviceId },
      });
      if (!room) return { available: false, message: 'Room not found' };
      if (room.status !== 'AVAILABLE') {
        return { available: false, message: 'Room is not available', details: { roomId } };
      }
      const overlappingRoom = await prisma.booking.count({
        where: {
          roomId,
          status: { in: [...ACTIVE_BOOKING_STATUSES] },
          OR: [
            { checkIn: { lt: checkOut }, checkOut: { gt: checkIn } },
          ],
        },
      });
      return {
        available: overlappingRoom === 0,
        details: { roomId },
        message: overlappingRoom > 0 ? 'Room is booked for selected dates' : undefined,
      };
    }

    case 'CONSULTATION': {
      const slotStart = params.slotStart ? new Date(params.slotStart) : undefined;
      const slotEnd = params.slotEnd ? new Date(params.slotEnd) : undefined;
      if (!slotStart || !slotEnd) {
        return { available: false, message: 'slotStart and slotEnd required for CONSULTATION' };
      }
      if (slotEnd <= slotStart) {
        return { available: false, message: 'slotEnd must be after slotStart' };
      }
      const availableSlot = await prisma.expertSlot.findFirst({
        where: {
          serviceListingId: params.serviceId,
          status: 'AVAILABLE',
          startTime: { lte: slotStart },
          endTime: { gte: slotEnd },
        },
      });
      if (!availableSlot) {
        const anySlot = await prisma.expertSlot.findFirst({
          where: { serviceListingId: params.serviceId },
        });
        return {
          available: false,
          message: anySlot
            ? 'No available expert slot for this time'
            : 'Expert has no slots defined',
        };
      }
      const overlappingBooking = await prisma.booking.count({
        where: {
          serviceId: params.serviceId,
          bookingType: 'CONSULTATION',
          status: { in: [...ACTIVE_BOOKING_STATUSES] },
          slotStart: { lt: slotEnd },
          slotEnd: { gt: slotStart },
        },
      });
      return {
        available: overlappingBooking === 0,
        details: { slotId: availableSlot.id },
        message: overlappingBooking > 0 ? 'This slot is already booked' : undefined,
      };
    }

    default:
      return { available: false, message: 'Invalid booking type' };
  }
}

/**
 * Re-check that the slot/room/date is still available before confirming payment.
 * Excludes the given booking so we don't conflict with ourselves.
 */
export async function checkStillAvailableForBooking(
  prisma: PrismaClient,
  booking: Pick<
    Booking,
    'id' | 'serviceId' | 'bookingType' | 'scheduledDate' | 'checkIn' | 'checkOut' | 'slotStart' | 'slotEnd' | 'roomId'
  >
): Promise<AvailabilityResult> {
  const excludeId = booking.id;

  if (booking.bookingType === 'EVENT') {
    if (booking.slotStart && booking.slotEnd) {
      const overlapping = await prisma.booking.count({
        where: {
          id: { not: excludeId },
          serviceId: booking.serviceId,
          status: { in: [...ACTIVE_BOOKING_STATUSES] },
          slotStart: { lt: booking.slotEnd },
          slotEnd: { gt: booking.slotStart },
        },
      });
      return {
        available: overlapping === 0,
        message: overlapping > 0 ? 'This time slot was taken by another booking' : undefined,
      };
    }
    const startOfDay = new Date(booking.scheduledDate);
    startOfDay.setUTCHours(0, 0, 0, 0);
    const endOfDay = new Date(booking.scheduledDate);
    endOfDay.setUTCHours(23, 59, 59, 999);
    const existing = await prisma.booking.count({
      where: {
        id: { not: excludeId },
        serviceId: booking.serviceId,
        status: { in: [...ACTIVE_BOOKING_STATUSES] },
        scheduledDate: { gte: startOfDay, lte: endOfDay },
      },
    });
    return { available: existing === 0, message: existing > 0 ? 'This date was taken' : undefined };
  }

  if (booking.bookingType === 'HOTEL_STAY' && booking.roomId && booking.checkIn && booking.checkOut) {
    const overlapping = await prisma.booking.count({
      where: {
        id: { not: excludeId },
        roomId: booking.roomId,
        status: { in: [...ACTIVE_BOOKING_STATUSES] },
        checkIn: { lt: booking.checkOut },
        checkOut: { gt: booking.checkIn },
      },
    });
    return {
      available: overlapping === 0,
      message: overlapping > 0 ? 'Room was booked for these dates' : undefined,
    };
  }

  if (booking.bookingType === 'CONSULTATION' && booking.slotStart && booking.slotEnd) {
    const availableSlot = await prisma.expertSlot.findFirst({
      where: {
        serviceListingId: booking.serviceId,
        status: 'AVAILABLE',
        startTime: { lte: booking.slotStart },
        endTime: { gte: booking.slotEnd },
      },
    });
    if (!availableSlot) {
      return { available: false, message: 'Expert slot no longer available' };
    }
    const overlapping = await prisma.booking.count({
      where: {
        id: { not: excludeId },
        serviceId: booking.serviceId,
        bookingType: 'CONSULTATION',
        status: { in: [...ACTIVE_BOOKING_STATUSES] },
        slotStart: { lt: booking.slotEnd },
        slotEnd: { gt: booking.slotStart },
      },
    });
    return {
      available: overlapping === 0,
      details: { slotId: availableSlot.id },
      message: overlapping > 0 ? 'This slot was taken' : undefined,
    };
  }

  return { available: true };
}
