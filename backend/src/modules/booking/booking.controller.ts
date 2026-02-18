import type { NextFunction, Response } from 'express';
import type { PrismaClient } from '@prisma/client';

import type { AuthenticatedRequest } from '../../middleware/authMiddleware.js';
import { HttpError } from '../../middleware/errorHandler.js';
import * as bookingService from './booking.service.js';
import * as availabilityService from './availability.service.js';

export async function checkAvailabilityRoute(req: AuthenticatedRequest, res: Response, next: NextFunction) {
  try {
    const prisma = req.app.locals.prisma as PrismaClient;
    const serviceId = req.query.serviceId as string;
    const bookingType = (req.query.bookingType as 'EVENT' | 'HOTEL_STAY' | 'CONSULTATION') || 'EVENT';
    const scheduledDate = req.query.scheduledDate as string | undefined;
    const checkIn = req.query.checkIn as string | undefined;
    const checkOut = req.query.checkOut as string | undefined;
    const roomId = req.query.roomId as string | undefined;
    const slotStart = req.query.slotStart as string | undefined;
    const slotEnd = req.query.slotEnd as string | undefined;
    if (!serviceId) throw new HttpError(400, 'serviceId is required');
    const result = await availabilityService.checkAvailability(prisma, {
      serviceId,
      bookingType,
      scheduledDate,
      checkIn,
      checkOut,
      roomId,
      slotStart,
      slotEnd,
    });
    res.json(result);
  } catch (error) {
    next(error);
  }
}

export async function createBooking(req: AuthenticatedRequest, res: Response, next: NextFunction) {
  try {
    if (!req.user) throw new HttpError(401, 'Unauthorized');
    const prisma = req.app.locals.prisma as PrismaClient;
    const booking = await bookingService.createBooking(prisma, req.user.id, req.body);
    res.status(201).json(booking);
  } catch (error) {
    next(error);
  }
}

export async function getBooking(req: AuthenticatedRequest, res: Response, next: NextFunction) {
  try {
    if (!req.user) throw new HttpError(401, 'Unauthorized');
    const prisma = req.app.locals.prisma as PrismaClient;
    const booking = await bookingService.getBookingById(prisma, req.params.id, req.user.id);
    res.json(booking);
  } catch (error) {
    next(error);
  }
}

export async function listMyBookings(req: AuthenticatedRequest, res: Response, next: NextFunction) {
  try {
    if (!req.user) throw new HttpError(401, 'Unauthorized');
    const prisma = req.app.locals.prisma as PrismaClient;
    const bookings = await bookingService.listMyBookings(prisma, req.user.id);
    res.json(bookings);
  } catch (error) {
    next(error);
  }
}

export async function cancelBooking(req: AuthenticatedRequest, res: Response, next: NextFunction) {
  try {
    if (!req.user) throw new HttpError(401, 'Unauthorized');
    const prisma = req.app.locals.prisma as PrismaClient;
    const booking = await bookingService.cancelBooking(prisma, req.params.id, req.user.id);
    res.json(booking);
  } catch (error) {
    next(error);
  }
}

export async function rescheduleBooking(req: AuthenticatedRequest, res: Response, next: NextFunction) {
  try {
    if (!req.user) throw new HttpError(401, 'Unauthorized');
    const prisma = req.app.locals.prisma as PrismaClient;
    const booking = await bookingService.rescheduleBooking(prisma, req.params.id, req.user.id, req.body);
    res.json(booking);
  } catch (error) {
    next(error);
  }
}

export async function completeBooking(req: AuthenticatedRequest, res: Response, next: NextFunction) {
  try {
    if (!req.user) throw new HttpError(401, 'Unauthorized');
    const prisma = req.app.locals.prisma as PrismaClient;
    const booking = await bookingService.completeBooking(prisma, req.params.id, req.user.id);
    res.json(booking);
  } catch (error) {
    next(error);
  }
}

