import type { PrismaClient } from '@prisma/client';
import { HttpError } from '../../middleware/errorHandler.js';

export async function validateCoupon(
  prisma: PrismaClient,
  code: string,
  bookingAmount: number
): Promise<{ id: string; discountAmount: number }> {
  const coupon = await prisma.coupon.findUnique({
    where: { code: code.toUpperCase().trim(), isActive: true },
  });
  if (!coupon) throw new HttpError(400, 'Invalid or expired coupon');
  const now = new Date();
  if (now < coupon.validFrom || now > coupon.validTo) {
    throw new HttpError(400, 'Coupon not valid for current date');
  }
  if (coupon.maxUses != null && coupon.usedCount >= coupon.maxUses) {
    throw new HttpError(400, 'Coupon usage limit reached');
  }
  if (coupon.minAmount != null && bookingAmount < coupon.minAmount) {
    throw new HttpError(400, `Minimum booking amount for this coupon is ${coupon.minAmount}`);
  }
  let discountAmount = 0;
  if (coupon.discountType === 'PERCENT') {
    discountAmount = Math.min((bookingAmount * coupon.discountValue) / 100, bookingAmount);
  } else {
    discountAmount = Math.min(coupon.discountValue, bookingAmount);
  }
  return { id: coupon.id, discountAmount };
}

export async function incrementCouponUsage(prisma: PrismaClient, couponId: string) {
  await prisma.coupon.update({
    where: { id: couponId },
    data: { usedCount: { increment: 1 } },
  });
}