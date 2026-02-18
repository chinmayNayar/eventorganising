import type { NextFunction, Response } from 'express';
import type { PrismaClient } from '@prisma/client';

import type { AuthenticatedRequest } from '../../middleware/authMiddleware.js';
import { HttpError } from '../../middleware/errorHandler.js';
import * as disputeService from './dispute.service.js';

export async function createDispute(req: AuthenticatedRequest, res: Response, next: NextFunction) {
  try {
    if (!req.user) throw new HttpError(401, 'Unauthorized');
    const prisma = req.app.locals.prisma as PrismaClient;
    const dispute = await disputeService.createDispute(prisma, req.user.id, req.body);
    res.status(201).json(dispute);
  } catch (error) {
    next(error);
  }
}

export async function listMyDisputes(req: AuthenticatedRequest, res: Response, next: NextFunction) {
  try {
    if (!req.user) throw new HttpError(401, 'Unauthorized');
    const prisma = req.app.locals.prisma as PrismaClient;
    const disputes = await disputeService.listMyDisputes(prisma, req.user.id);
    res.json(disputes);
  } catch (error) {
    next(error);
  }
}

export async function listAllDisputes(req: AuthenticatedRequest, res: Response, next: NextFunction) {
  try {
    const prisma = req.app.locals.prisma as PrismaClient;
    const status = req.query.status as string | undefined;
    const disputes = await disputeService.listAllDisputes(prisma, status);
    res.json(disputes);
  } catch (error) {
    next(error);
  }
}

export async function updateDispute(req: AuthenticatedRequest, res: Response, next: NextFunction) {
  try {
    if (!req.user) throw new HttpError(401, 'Unauthorized');
    const prisma = req.app.locals.prisma as PrismaClient;
    const dispute = await disputeService.updateDisputeStatus(
      prisma,
      req.params.id,
      req.body,
      req.user.id
    );
    res.json(dispute);
  } catch (error) {
    next(error);
  }
}