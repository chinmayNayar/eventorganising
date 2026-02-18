import type { NextFunction, Response } from 'express';
import type { PrismaClient } from '@prisma/client';

import type { AuthenticatedRequest } from '../../middleware/authMiddleware.js';
import { HttpError } from '../../middleware/errorHandler.js';
import * as vendorService from './vendor.service.js';
import * as serviceService from '../service/service.service.js';

export async function postVendorService(req: AuthenticatedRequest, res: Response, next: NextFunction) {
  try {
    if (!req.user) throw new HttpError(401, 'Unauthorized');
    const prisma = req.app.locals.prisma as PrismaClient;
    const service = await serviceService.createService(prisma, req.user.id, req.body);
    res.status(201).json(service);
  } catch (error) {
    next(error);
  }
}

export async function getVendorBookings(req: AuthenticatedRequest, res: Response, next: NextFunction) {
  try {
    if (!req.user) throw new HttpError(401, 'Unauthorized');
    const prisma = req.app.locals.prisma as PrismaClient;
    const list = await vendorService.listBookingsForVendor(prisma, req.user.id);
    res.json(list);
  } catch (error) {
    next(error);
  }
}

export async function patchVendorBooking(req: AuthenticatedRequest, res: Response, next: NextFunction) {
  try {
    if (!req.user) throw new HttpError(401, 'Unauthorized');
    const prisma = req.app.locals.prisma as PrismaClient;
    const booking = await vendorService.updateBookingByVendor(prisma, req.params.id, req.user.id, req.body);
    res.json(booking);
  } catch (error) {
    next(error);
  }
}