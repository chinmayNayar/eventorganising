import type { NextFunction, Request, Response } from 'express';
import type { PrismaClient } from '@prisma/client';

import type { AuthenticatedRequest } from '../../middleware/authMiddleware.js';
import { HttpError } from '../../middleware/errorHandler.js';
import * as authService from './auth.service.js';
import * as otpService from './otp.service.js';

function getDeviceInfo(req: Request) {
  return {
    deviceId: req.headers['x-device-id'] as string | undefined,
    ipAddress: req.ip || req.socket.remoteAddress,
    userAgent: req.headers['user-agent'],
  };
}

export async function register(req: Request, res: Response, next: NextFunction) {
  try {
    const prisma = req.app.locals.prisma as PrismaClient;
    const deviceInfo = getDeviceInfo(req);
    const result = await authService.register(prisma, {
      ...req.body,
      ...deviceInfo,
    });
    res.status(201).json(result);
  } catch (error) {
    next(error);
  }
}

export async function login(req: Request, res: Response, next: NextFunction) {
  try {
    const prisma = req.app.locals.prisma as PrismaClient;
    const deviceInfo = getDeviceInfo(req);
    const result = await authService.login(prisma, {
      ...req.body,
      ...deviceInfo,
    });
    res.json(result);
  } catch (error) {
    next(error);
  }
}

export async function refresh(req: Request, res: Response, next: NextFunction) {
  try {
    const prisma = req.app.locals.prisma as PrismaClient;
    const refreshToken = req.body?.refreshToken as string | undefined;
    if (!refreshToken) {
      throw new HttpError(400, 'Refresh token is required');
    }
    const result = await authService.refreshTokens(prisma, refreshToken);
    if (!result) {
      throw new HttpError(401, 'Invalid or expired refresh token');
    }
    res.json(result);
  } catch (error) {
    next(error);
  }
}

export async function logout(req: Request, res: Response, next: NextFunction) {
  try {
    const prisma = req.app.locals.prisma as PrismaClient;
    await authService.logout(prisma, req.body?.refreshToken);
    res.json({ message: 'Logged out successfully' });
  } catch (error) {
    next(error);
  }
}

export async function sendOtp(req: Request, res: Response, next: NextFunction) {
  try {
    const prisma = req.app.locals.prisma as PrismaClient;
    const { email } = req.body;
    const result = await otpService.createAndSendOtp(prisma, email);
    res.json(result);
  } catch (error) {
    next(error);
  }
}

export async function verifyOtp(req: Request, res: Response, next: NextFunction) {
  try {
    const prisma = req.app.locals.prisma as PrismaClient;
    const { email, otp } = req.body;
    const result = await otpService.verifyOtp(prisma, email, otp);
    if (result.valid) {
      await otpService.markEmailVerified(prisma, email);
    }
    res.json({ success: true, message: 'Email verified' });
  } catch (error) {
    next(error);
  }
}

export async function forgotPassword(req: Request, res: Response, next: NextFunction) {
  try {
    const { email } = req.body as { email?: string };
    if (!email) {
      throw new HttpError(400, 'Email is required');
    }
    // Stub: always return success to prevent enumeration. Real impl would send reset email.
    res.json({
      success: true,
      message: 'If this email is registered, a password reset link has been sent.',
    });
  } catch (error) {
    next(error);
  }
}

export async function profile(req: AuthenticatedRequest, res: Response, next: NextFunction) {
  try {
    if (!req.user) throw new HttpError(401, 'Unauthorized');
    const prisma = req.app.locals.prisma as PrismaClient;
    const user = await authService.getProfile(prisma, req.user.id);
    if (!user) throw new HttpError(404, 'User not found');
    res.json(user);
  } catch (error) {
    next(error);
  }
}
