/**
 * CRUD test for ER entities: Users, Vendors, Services, Bookings, Payments.
 * Run: npx tsx scripts/crud-test.ts
 * Requires: DATABASE_URL in .env and `npx prisma db push` already run.
 */

import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

function ok(name: string, pass: boolean, detail?: string) {
  const icon = pass ? '✓' : '✗';
  console.log(`${icon} ${name}${detail ? `: ${detail}` : ''}`);
  if (!pass) throw new Error(name);
}

async function main() {
  console.log('\n--- CRUD test (Users, Vendors, Services, Bookings, Payments) ---\n');

  let userId: string;
  let vendorId: string;
  let serviceId: string;
  let bookingId: string;
  let paymentId: string;

  // --- Users (Create, Read) ---
  const email = `crud-${Date.now()}@test.com`;
  const user = await prisma.user.create({
    data: {
      email,
      passwordHash: '$argon2id$v=19$m=65536,t=3,p=4$dummy',
      fullName: 'CRUD Test User',
      roles: { create: [{ role: 'USER' }] },
    },
    include: { roles: true },
  });
  userId = user.id;
  ok('User create', !!user.id && user.roles.some((r) => r.role === 'USER'));

  const readUser = await prisma.user.findUnique({
    where: { id: userId },
    include: { roles: true, bookings: true },
  });
  ok('User read', readUser?.id === userId && readUser?.bookings?.length === 0);

  // --- Vendors (Create, Read) ---
  const vendor = await prisma.serviceProvider.create({
    data: {
      userId,
      vendorType: 'EVENT_VENUE',
      businessName: 'CRUD Venue',
      kycStatus: 'PENDING',
      status: 'PENDING',
    },
    include: { user: { select: { fullName: true } } },
  });
  vendorId = vendor.id;
  ok('Vendor create', !!vendor.id && vendor.user?.fullName === 'CRUD Test User');

  const readVendor = await prisma.serviceProvider.findUnique({
    where: { id: vendorId },
    include: { user: true },
  });
  ok('Vendor read', readVendor?.userId === userId);

  // --- Services (Create, Read) - need category for FK ---
  let categoryId: string | null = null;
  const cat = await prisma.serviceCategory.findFirst();
  if (cat) categoryId = cat.id;

  const service = await prisma.serviceListing.create({
    data: {
      ownerId: userId,
      categoryId,
      title: 'CRUD Service',
      description: 'Test',
      location: 'Test City',
      listingType: 'EVENT_VENUE',
      price: 100,
      status: 'PUBLISHED',
      publishedAt: new Date(),
    },
    include: { owner: { select: { id: true } }, packages: true },
  });
  serviceId = service.id;
  ok('Service create', !!service.id && service.owner?.id === userId);

  const readService = await prisma.serviceListing.findUnique({
    where: { id: serviceId },
    include: { packages: true, rooms: true },
  });
  ok('Service read', readService?.ownerId === userId);

  // --- Bookings (Create, Read) ---
  const scheduledDate = new Date(Date.now() + 86400000);
  const booking = await prisma.booking.create({
    data: {
      userId,
      serviceId,
      bookingType: 'EVENT',
      scheduledDate,
      status: 'REQUESTED',
    },
    include: { user: true, service: true },
  });
  bookingId = booking.id;
  ok('Booking create', !!booking.id && booking.serviceId === serviceId);

  const readBooking = await prisma.booking.findUnique({
    where: { id: bookingId },
    include: { payment: true, reviews: true },
  });
  ok('Booking read', readBooking?.userId === userId && Array.isArray(readBooking?.reviews));

  // --- Payments (Create, Read) ---
  const payment = await prisma.payment.create({
    data: {
      bookingId,
      amount: 100,
      currency: 'INR',
      status: 'PENDING',
    },
    include: { booking: true },
  });
  paymentId = payment.id;
  ok('Payment create', !!payment.id && payment.bookingId === bookingId);

  const readPayment = await prisma.payment.findUnique({
    where: { id: paymentId },
    include: { booking: { select: { userId: true } } },
  });
  ok('Payment read', readPayment?.booking?.userId === userId);

  // --- Cleanup (Delete in reverse FK order) ---
  await prisma.payment.delete({ where: { id: paymentId } });
  ok('Payment delete', true);
  await prisma.booking.delete({ where: { id: bookingId } });
  ok('Booking delete', true);
  await prisma.serviceListing.delete({ where: { id: serviceId } });
  ok('Service delete', true);
  await prisma.serviceProvider.delete({ where: { id: vendorId } });
  ok('Vendor delete', true);
  await prisma.user.delete({ where: { id: userId } });
  ok('User delete', true);

  console.log('\n--- All CRUD tests passed ---\n');
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
