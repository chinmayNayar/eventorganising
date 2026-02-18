import type { PrismaClient } from '@prisma/client';
import { HttpError } from '../../middleware/errorHandler.js';
import { checkStillAvailableForBooking } from '../booking/availability.service.js';
import * as couponService from '../coupon/coupon.service.js';
import * as notificationService from '../notification/notification.service.js';

const MOCK_GATEWAY = 'mock';
const COMMISSION_PERCENT = 10;

/** Step 4–5: Initiate payment (booking -> PENDING_PAYMENT, create Payment PENDING). Returns payload for gateway redirect. */
export async function initiatePayment(prisma: PrismaClient, userId: string, data: { bookingId: string }) {
  const booking = await prisma.booking.findUnique({
    where: { id: data.bookingId },
    include: {
      payment: true,
      service: { select: { id: true, title: true, price: true, ownerId: true } },
      package: { select: { price: true } },
    },
  });
  if (!booking) throw new HttpError(404, 'Booking not found');
  if (booking.userId !== userId) throw new HttpError(403, 'Forbidden');
  if (booking.status !== 'REQUESTED') {
    throw new HttpError(400, `Booking must be REQUESTED to initiate payment (current: ${booking.status})`);
  }
  if (booking.payment?.status === 'SUCCESS') throw new HttpError(400, 'Booking already paid');

  const amount = booking.package?.price ?? booking.service.price;
  const currency = 'INR';

  const payment = await prisma.$transaction(async (tx) => {
    const pay = await tx.payment.upsert({
      where: { bookingId: data.bookingId },
      create: {
        bookingId: data.bookingId,
        amount,
        currency,
        gateway: MOCK_GATEWAY,
        status: 'PENDING',
      },
      update: { amount, currency, status: 'PENDING' },
    });
    await tx.booking.update({
      where: { id: data.bookingId },
      data: { status: 'PENDING_PAYMENT', paymentStatus: 'PENDING' },
    });
    return pay;
  });

  return {
    paymentId: payment.id,
    bookingId: data.bookingId,
    amount,
    currency,
    redirectUrl: `/payment/confirm?bookingId=${data.bookingId}`,
  };
}

/**
 * Step 6–7: Confirm payment (gateway callback / mock).
 * Transaction: Payment SUCCESS + Booking CONFIRMED + paymentStatus SUCCESS (confirm only with payment).
 * No other code path may set booking.status to CONFIRMED; this is the single path.
 */
export async function createPayment(
  prisma: PrismaClient,
  userId: string,
  data: { bookingId: string; amount: number; currency?: string }
) {
  const booking = await prisma.booking.findUnique({
    where: { id: data.bookingId },
    include: {
      payment: true,
      service: { select: { id: true, title: true, ownerId: true } },
      room: true,
    },
  });
  if (!booking) throw new HttpError(404, 'Booking not found');
  if (booking.userId !== userId) throw new HttpError(403, 'Forbidden');
  if (booking.status !== 'REQUESTED' && booking.status !== 'PENDING_PAYMENT') {
    throw new HttpError(400, `Booking must be REQUESTED or PENDING_PAYMENT to pay (current: ${booking.status})`);
  }
  if (booking.payment?.status === 'SUCCESS') throw new HttpError(400, 'Booking already paid');

  // Re-check availability before confirming (prevent double-book if slot was taken meanwhile)
  const stillAvailable = await checkStillAvailableForBooking(prisma, {
    id: booking.id,
    serviceId: booking.serviceId,
    bookingType: booking.bookingType,
    scheduledDate: booking.scheduledDate,
    checkIn: booking.checkIn ?? null,
    checkOut: booking.checkOut ?? null,
    slotStart: booking.slotStart ?? null,
    slotEnd: booking.slotEnd ?? null,
    roomId: booking.roomId ?? null,
  });
  if (!stillAvailable.available) {
    throw new HttpError(409, stillAvailable.message ?? 'Slot or room no longer available');
  }

  const transactionId = `mock_${Date.now()}_${Math.random().toString(36).slice(2, 11)}`;
  const payment = await prisma.$transaction(async (tx) => {
    const pay = await tx.payment.upsert({
      where: { bookingId: data.bookingId },
      create: {
        bookingId: data.bookingId,
        amount: data.amount,
        currency: data.currency ?? 'INR',
        gateway: MOCK_GATEWAY,
        transactionId,
        status: 'SUCCESS',
        processedAt: new Date(),
      },
      update: {
        amount: data.amount,
        currency: data.currency ?? 'INR',
        gateway: MOCK_GATEWAY,
        transactionId,
        status: 'SUCCESS',
        processedAt: new Date(),
      },
    });
    await tx.booking.update({
      where: { id: data.bookingId },
      data: { status: 'CONFIRMED', paymentStatus: 'SUCCESS' },
    });
    const commissionAmount = Math.round((data.amount * COMMISSION_PERCENT) / 100 * 100) / 100;
    const existing = await tx.commission.findUnique({ where: { paymentId: pay.id } });
    if (!existing) {
      await tx.commission.create({
        data: { paymentId: pay.id, amount: commissionAmount, status: 'PENDING' },
      });
    }
    if (booking.couponId) {
      await couponService.incrementCouponUsage(tx as PrismaClient, booking.couponId);
    }
    return pay;
  });

  if (booking.roomId) {
    await prisma.room.updateMany({
      where: { id: booking.roomId },
      data: { status: 'BOOKED' },
    });
  }
  // Lock expert slot after payment: mark BOOKED and link to this booking for release on cancel
  if (booking.bookingType === 'CONSULTATION' && booking.slotStart && booking.slotEnd) {
    const slot = await prisma.expertSlot.findFirst({
      where: {
        serviceListingId: booking.serviceId,
        status: 'AVAILABLE',
        startTime: { lte: booking.slotStart },
        endTime: { gte: booking.slotEnd },
      },
    });
    if (slot) {
      await prisma.expertSlot.update({
        where: { id: slot.id },
        data: { status: 'BOOKED', bookingId: booking.id },
      });
    }
  }
  await notificationService.create(prisma, {
    userId: booking.userId,
    type: 'booking_confirmed',
    title: 'Booking confirmed',
    body: `Your booking for ${booking.service?.title ?? 'service'} is confirmed. Payment successful.`,
  });
  if (booking.service?.ownerId) {
    await notificationService.create(prisma, {
      userId: booking.service.ownerId,
      type: 'booking_confirmed',
      title: 'New booking',
      body: `You have a new confirmed booking for ${booking.service.title}.`,
    });
  }

  const withCommission = await prisma.payment.findUnique({
    where: { id: payment.id },
    include: { commission: true, booking: true },
  });
  if (!withCommission) throw new HttpError(500, 'Payment record not found');
  await notificationService.create(prisma, {
    userId: booking.userId,
    type: 'payment',
    title: 'Payment successful',
    body: `Your payment of ${data.amount} ${data.currency ?? 'INR'} was successful.`,
  });
  return withCommission;
}

export async function getPaymentStatus(prisma: PrismaClient, paymentId: string, userId: string) {
  const payment = await prisma.payment.findUnique({
    where: { id: paymentId },
    include: { booking: { select: { userId: true } } },
  });
  if (!payment) throw new HttpError(404, 'Payment not found');
  if (payment.booking.userId !== userId) throw new HttpError(403, 'Forbidden');
  return payment;
}