import type { NextFunction, Response } from 'express';
import type { PrismaClient } from '@prisma/client';

import type { AuthenticatedRequest } from '../../middleware/authMiddleware.js';
import { HttpError } from '../../middleware/errorHandler.js';
import * as expertService from './expert.service.js';

export async function postExpertSlot(req: AuthenticatedRequest, res: Response, next: NextFunction) {
  try {
    if (!req.user) throw new HttpError(401, 'Unauthorized');
    const prisma = req.app.locals.prisma as PrismaClient;
    const slot = await expertService.createSlot(prisma, req.user.id, req.body);
    res.status(201).json(slot);
  } catch (error) {
    next(error);
  }
}

export async function getExpertBookings(req: AuthenticatedRequest, res: Response, next: NextFunction) {
  try {
    if (!req.user) throw new HttpError(401, 'Unauthorized');
    const prisma = req.app.locals.prisma as PrismaClient;
    const list = await expertService.listBookingsForExpert(prisma, req.user.id);
    res.json(list);
  } catch (error) {
    next(error);
  }
}