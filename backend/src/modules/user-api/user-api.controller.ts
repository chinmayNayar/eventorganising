import type { NextFunction, Request, Response } from 'express';
import type { PrismaClient } from '@prisma/client';

import type { AuthenticatedRequest } from '../../middleware/authMiddleware.js';
import { HttpError } from '../../middleware/errorHandler.js';
import * as userApiService from './user-api.service.js';
import * as bookingService from '../booking/booking.service.js';
import * as reviewService from '../review/review.service.js';

export async function getServices(req: Request, res: Response, next: NextFunction) {
  try {
    const prisma = req.app.locals.prisma as PrismaClient;
    const listingType = req.query.listingType as string | undefined;
    const search = req.query.search as string | undefined;
    const location = req.query.location as string | undefined;
    const list = await userApiService.listServices(prisma, { listingType, search, location });
    res.json(list);
  } catch (error) {
    next(error);
  }
}

export async function getVendors(req: Request, res: Response, next: NextFunction) {
  try {
    const prisma = req.app.locals.prisma as PrismaClient;
    const list = await userApiService.listVendors(prisma);
    res.json(list);
  } catch (error) {
    next(error);
  }
}

export async function getHotels(req: Request, res: Response, next: NextFunction) {
  try {
    const prisma = req.app.locals.prisma as PrismaClient;
    const list = await userApiService.listHotels(prisma);
    res.json(list);
  } catch (error) {
    next(error);
  }
}

export async function postBooking(req: AuthenticatedRequest, res: Response, next: NextFunction) {
  try {
    if (!req.user) throw new HttpError(401, 'Unauthorized');
    const prisma = req.app.locals.prisma as PrismaClient;
    const booking = await bookingService.createBooking(prisma, req.user.id, req.body);
    res.status(201).json(booking);
  } catch (error) {
    next(error);
  }
}

export async function getBookingsByUserId(req: AuthenticatedRequest, res: Response, next: NextFunction) {
  try {
    if (!req.user) throw new HttpError(401, 'Unauthorized');
    const prisma = req.app.locals.prisma as PrismaClient;
    const { userId } = req.params;
    const isAdmin = req.user.roles.some((r) => String(r).toUpperCase() === 'ADMIN');
    const list = await userApiService.listBookingsByUserId(prisma, userId, req.user.id, isAdmin);
    res.json(list);
  } catch (error) {
    next(error);
  }
}

export async function postReview(req: AuthenticatedRequest, res: Response, next: NextFunction) {
  try {
    if (!req.user) throw new HttpError(401, 'Unauthorized');
    const prisma = req.app.locals.prisma as PrismaClient;
    const review = await reviewService.createReview(prisma, req.user.id, req.body);
    res.status(201).json(review);
  } catch (error) {
    next(error);
  }
}