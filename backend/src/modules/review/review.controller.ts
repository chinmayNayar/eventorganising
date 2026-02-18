import type { NextFunction, Response } from 'express';
import type { PrismaClient } from '@prisma/client';

import type { AuthenticatedRequest } from '../../middleware/authMiddleware.js';
import { HttpError } from '../../middleware/errorHandler.js';
import * as reviewService from './review.service.js';

export async function createReview(req: AuthenticatedRequest, res: Response, next: NextFunction) {
  try {
    if (!req.user) throw new HttpError(401, 'Unauthorized');
    const prisma = req.app.locals.prisma as PrismaClient;
    const review = await reviewService.createReview(prisma, req.user.id, req.body);
    res.status(201).json(review);
  } catch (error) {
    next(error);
  }
}

export async function listByService(req: AuthenticatedRequest, res: Response, next: NextFunction) {
  try {
    const prisma = req.app.locals.prisma as PrismaClient;
    const reviews = await reviewService.listByService(prisma, req.params.serviceId);
    res.json(reviews);
  } catch (error) {
    next(error);
  }
}