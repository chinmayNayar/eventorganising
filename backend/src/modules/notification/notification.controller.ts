import type { NextFunction, Response } from 'express';
import type { PrismaClient } from '@prisma/client';

import type { AuthenticatedRequest } from '../../middleware/authMiddleware.js';
import { HttpError } from '../../middleware/errorHandler.js';
import * as notificationService from './notification.service.js';

export async function listMine(req: AuthenticatedRequest, res: Response, next: NextFunction) {
  try {
    if (!req.user) throw new HttpError(401, 'Unauthorized');
    const prisma = req.app.locals.prisma as PrismaClient;
    const unreadOnly = req.query.unreadOnly === 'true';
    const list = await notificationService.listByUser(prisma, req.user.id, unreadOnly);
    res.json(list);
  } catch (error) {
    next(error);
  }
}

export async function markRead(req: AuthenticatedRequest, res: Response, next: NextFunction) {
  try {
    if (!req.user) throw new HttpError(401, 'Unauthorized');
    const prisma = req.app.locals.prisma as PrismaClient;
    const n = await notificationService.markRead(prisma, req.params.id, req.user.id);
    if (!n) throw new HttpError(404, 'Notification not found');
    res.json(n);
  } catch (error) {
    next(error);
  }
}