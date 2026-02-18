import type { PrismaClient } from '@prisma/client';
import { UserRole } from '@prisma/client';

import { env } from '../../config/env.js';
import { HttpError } from '../../middleware/errorHandler.js';
import {
  createRefreshToken,
  generateRefreshToken,
  findRefreshToken,
  deleteRefreshToken as deleteRefreshTokenStorage,
} from './refreshToken.service.js';
import { signToken } from '../../utils/jwt.js';
import { hashPassword, verifyPassword } from '../../utils/password.js';
import * as authRepository from './auth.repository.js';
import type { AuthResponseDto, ProfileResponseDto, RefreshResponseDto } from './auth.types.js';

export async function register(
  prisma: PrismaClient,
  data: {
    email: string;
    password: string;
    fullName: string;
    phone?: string;
    role?: string;
    deviceId?: string;
    ipAddress?: string;
    userAgent?: string;
  }
): Promise<AuthResponseDto> {
  const exists = await authRepository.findUserByEmail(prisma, data.email);
  if (exists) {
    throw new HttpError(409, 'Email already registered');
  }

  const passwordHash = await hashPassword(data.password);
  const role = (data.role || 'USER') as UserRole;

  const user = await authRepository.createUser(prisma, {
    email: data.email,
    passwordHash,
    fullName: data.fullName,
    phone: data.phone,
  }, role);

  const refreshToken = generateRefreshToken();
  await createRefreshToken(prisma, user.id, refreshToken, {
    deviceId: data.deviceId,
    ipAddress: data.ipAddress,
    userAgent: data.userAgent,
  });

  return buildAuthResponse(user, refreshToken);
}

export async function login(
  prisma: PrismaClient,
  data: {
    email: string;
    password: string;
    deviceId?: string;
    ipAddress?: string;
    userAgent?: string;
  }
): Promise<AuthResponseDto> {
  const user = await authRepository.findUserByEmail(prisma, data.email);
  if (!user) {
    throw new HttpError(401, 'Invalid credentials');
  }

  const valid = await verifyPassword(user.passwordHash, data.password);
  if (!valid) {
    throw new HttpError(401, 'Invalid credentials');
  }

  const refreshToken = generateRefreshToken();
  await createRefreshToken(prisma, user.id, refreshToken, {
    deviceId: data.deviceId,
    ipAddress: data.ipAddress,
    userAgent: data.userAgent,
  });

  return buildAuthResponse(user, refreshToken);
}

export async function getProfile(prisma: PrismaClient, userId: string): Promise<ProfileResponseDto | null> {
  const user = await authRepository.findUserById(prisma, userId);
  if (!user) return null;
  return {
    id: user.id,
    email: user.email,
    fullName: user.fullName,
    phone: user.phone,
    emailVerified: user.emailVerified ?? false,
    createdAt: user.createdAt,
    roles: user.roles,
  };
}

export async function refreshTokens(prisma: PrismaClient, refreshToken: string): Promise<RefreshResponseDto | null> {
  const dbToken = await findRefreshToken(prisma, refreshToken);
  if (!dbToken) return null;
  if (dbToken.expiresAt < new Date()) return null;

  const payload = {
    id: dbToken.user.id,
    email: dbToken.user.email,
    roles: dbToken.user.roles.map((r) => r.role),
  };
  const accessToken = signToken(payload);
  return {
    accessToken,
    expiresIn: env.jwtExpiresIn,
  };
}

export async function logout(prisma: PrismaClient, refreshToken: string | undefined): Promise<void> {
  if (refreshToken) {
    await deleteRefreshTokenStorage(prisma, refreshToken);
  }
}

function buildAuthResponse(
  user: { id: string; email: string; fullName: string; phone: string | null; emailVerified: boolean | null; createdAt: Date; roles: { role: string }[] },
  refreshToken: string
): AuthResponseDto {
  const payload = {
    id: user.id,
    email: user.email,
    roles: user.roles.map((r) => r.role),
  };
  const accessToken = signToken(payload);
  return {
    accessToken,
    refreshToken,
    expiresIn: env.jwtExpiresIn,
    refreshTokenExpiresIn: '7d',
    user: {
      id: user.id,
      email: user.email,
      fullName: user.fullName,
      phone: user.phone,
      emailVerified: user.emailVerified ?? false,
      roles: user.roles.map((r) => ({ role: r.role })),
      createdAt: user.createdAt,
    },
  };
}
