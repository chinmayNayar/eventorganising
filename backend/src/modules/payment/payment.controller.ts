import type { NextFunction, Response } from 'express';
import type { PrismaClient } from '@prisma/client';

import type { AuthenticatedRequest } from '../../middleware/authMiddleware.js';
import { HttpError } from '../../middleware/errorHandler.js';
import * as paymentService from './payment.service.js';

export async function createPayment(req: AuthenticatedRequest, res: Response, next: NextFunction) {
  try {
    if (!req.user) throw new HttpError(401, 'Unauthorized');
    const prisma = req.app.locals.prisma as PrismaClient;
    const payment = await paymentService.createPayment(prisma, req.user.id, req.body);
    res.status(201).json(payment);
  } catch (error) {
    next(error);
  }
}

export async function initiatePayment(req: AuthenticatedRequest, res: Response, next: NextFunction) {
  try {
    if (!req.user) throw new HttpError(401, 'Unauthorized');
    const prisma = req.app.locals.prisma as PrismaClient;
    const result = await paymentService.initiatePayment(prisma, req.user.id, { bookingId: req.body.bookingId });
    res.status(200).json(result);
  } catch (error) {
    next(error);
  }
}

export async function getStatus(req: AuthenticatedRequest, res: Response, next: NextFunction) {
  try {
    if (!req.user) throw new HttpError(401, 'Unauthorized');
    const prisma = req.app.locals.prisma as PrismaClient;
    const payment = await paymentService.getPaymentStatus(prisma, req.params.id, req.user.id);
    res.json(payment);
  } catch (error) {
    next(error);
  }
}