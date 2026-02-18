import type { NextFunction, Response } from 'express';
import type { PrismaClient } from '@prisma/client';

import type { AuthenticatedRequest } from '../../middleware/authMiddleware.js';
import { HttpError } from '../../middleware/errorHandler.js';
import * as hotelService from './hotel.service.js';

export async function postHotelRoom(req: AuthenticatedRequest, res: Response, next: NextFunction) {
  try {
    if (!req.user) throw new HttpError(401, 'Unauthorized');
    const prisma = req.app.locals.prisma as PrismaClient;
    const room = await hotelService.createRoom(prisma, req.user.id, req.body);
    res.status(201).json(room);
  } catch (error) {
    next(error);
  }
}

export async function getHotelBookings(req: AuthenticatedRequest, res: Response, next: NextFunction) {
  try {
    if (!req.user) throw new HttpError(401, 'Unauthorized');
    const prisma = req.app.locals.prisma as PrismaClient;
    const list = await hotelService.listBookingsForHotel(prisma, req.user.id);
    res.json(list);
  } catch (error) {
    next(error);
  }
}