import type { PrismaClient } from '@prisma/client';
import { randomInt } from 'crypto';
import { HttpError } from '../../middleware/errorHandler.js';
import { env } from '../../config/env.js';
import { logger } from '../../config/logger.js';

const OTP_LENGTH = 6;
const OTP_EXPIRY_MINUTES = 10;

function generateOtp(): string {
  return randomInt(0, 10 ** OTP_LENGTH)
    .toString()
    .padStart(OTP_LENGTH, '0');
}

export async function createAndSendOtp(
  prisma: PrismaClient,
  email: string
): Promise<{ message: string }> {
  const otp = generateOtp();
  const expiresAt = new Date(Date.now() + OTP_EXPIRY_MINUTES * 60 * 1000);

  await prisma.otpVerification.create({
    data: { email: email.toLowerCase(), otp, expiresAt },
  });

  if (env.environment === 'development') {
    logger?.info?.(`[OTP] ${email} -> ${otp} (expires ${expiresAt.toISOString()})`);
  }
  // TODO: integrate nodemailer to send OTP to email in production
  // await sendEmail({ to: email, subject: 'Your verification code', text: `Your OTP is: ${otp}` });

  return {
    message: env.environment === 'development'
      ? `OTP sent. In development, use code: ${otp}`
      : 'OTP sent to your email',
  };
}

export async function verifyOtp(
  prisma: PrismaClient,
  email: string,
  otp: string
): Promise<{ valid: boolean }> {
  const record = await prisma.otpVerification.findFirst({
    where: { email: email.toLowerCase(), used: false },
    orderBy: { createdAt: 'desc' },
  });

  if (!record) {
    throw new HttpError(400, 'No OTP found for this email or already used');
  }
  if (record.expiresAt < new Date()) {
    throw new HttpError(400, 'OTP has expired');
  }
  if (record.otp !== otp) {
    throw new HttpError(400, 'Invalid OTP');
  }

  await prisma.otpVerification.update({
    where: { id: record.id },
    data: { used: true },
  });

  return { valid: true };
}

export async function markEmailVerified(prisma: PrismaClient, email: string): Promise<void> {
  await prisma.user.updateMany({
    where: { email: email.toLowerCase() },
    data: { emailVerified: true },
  });
}
