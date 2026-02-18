import type { NextFunction, Request, Response } from 'express';
import type { PrismaClient } from '@prisma/client';

import { HttpError } from '../../middleware/errorHandler.js';
import * as couponService from './coupon.service.js';

export async function validateCoupon(req: Request, res: Response, next: NextFunction) {
  try {
    const prisma = req.app.locals.prisma as PrismaClient;
    const { code, amount } = req.body as { code: string; amount: number };
    if (!code || typeof amount !== 'number') {
      throw new HttpError(400, 'code and amount required');
    }
    const result = await couponService.validateCoupon(prisma, code, amount);
    res.json(result);
  } catch (error) {
    next(error);
  }
}