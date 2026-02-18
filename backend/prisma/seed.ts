import { PrismaClient, UserRole } from '@prisma/client';
import argon2 from 'argon2';

const prisma = new PrismaClient();

async function main() {
  const passwordHash = await argon2.hash('Pass@1234');

  // Check if admin user exists, if not create it
  let admin = await prisma.user.findUnique({
    where: { email: 'admin@example.com' },
    include: { roles: true },
  });

  if (!admin) {
    admin = await prisma.user.create({
      data: {
        email: 'admin@example.com',
        passwordHash,
        fullName: 'System Admin',
        roles: {
          create: [
            { role: UserRole.ADMIN },
            { role: UserRole.MANAGER },
          ],
        },
      },
      include: { roles: true },
    });
  }

  console.log('Seeded admin user', admin.email);

  // Check if provider user exists, if not create it
  let providerUser = await prisma.user.findUnique({
    where: { email: 'provider@example.com' },
    include: { roles: true },
  });

  if (!providerUser) {
    providerUser = await prisma.user.create({
      data: {
        email: 'provider@example.com',
        passwordHash,
        fullName: 'Test Provider',
        roles: {
          create: [
            { role: UserRole.PROVIDER },
          ],
        },
      },
      include: { roles: true },
    });
  }

  // Check if provider exists, if not create it
  let provider = await prisma.serviceProvider.findUnique({
    where: { userId: providerUser.id },
  });

  if (!provider) {
    provider = await prisma.serviceProvider.create({
      data: {
        userId: providerUser.id,
        status: 'APPROVED',
        kycStatus: 'APPROVED',
        kycDocumentUrl: 'https://example.com/kyc.pdf',
        pricingDetails: 'Standard verification rates',
      },
    });
  }

  console.log('Seeded test provider', providerUser.email);

  // One published service (for booking tests) owned by provider
  const existingService = await prisma.serviceListing.findFirst({
    where: { ownerId: providerUser.id, status: 'PUBLISHED' },
  });
  if (!existingService) {
    await prisma.serviceListing.create({
      data: {
        ownerId: providerUser.id,
        listingType: 'EVENT_VENUE',
        title: 'Test Venue Hall',
        description: 'A great venue for events.',
        location: 'Mumbai',
        price: 5000,
        status: 'PUBLISHED',
        publishedAt: new Date(),
      },
    });
    console.log('Seeded published service');
  }

  // Hotel user + published hotel listing (for book hotel flow)
  let hotelUser = await prisma.user.findUnique({
    where: { email: 'hotel@example.com' },
    include: { roles: true },
  });
  if (!hotelUser) {
    hotelUser = await prisma.user.create({
      data: {
        email: 'hotel@example.com',
        passwordHash,
        fullName: 'Test Hotel',
        roles: { create: [{ role: UserRole.HOTEL }] },
      },
      include: { roles: true },
    });
  }
  let hotelProvider = await prisma.serviceProvider.findUnique({
    where: { userId: hotelUser.id },
  });
  if (!hotelProvider) {
    hotelProvider = await prisma.serviceProvider.create({
      data: {
        userId: hotelUser.id,
        status: 'APPROVED',
        kycStatus: 'APPROVED',
        kycDocumentUrl: 'https://example.com/kyc.pdf',
        pricingDetails: 'Hotel rates',
      },
    });
  }
  const hotelListing = await prisma.serviceListing.findFirst({
    where: { ownerId: hotelUser.id, listingType: 'HOTEL_RESORT', status: 'PUBLISHED' },
  });
  if (!hotelListing) {
    await prisma.serviceListing.create({
      data: {
        ownerId: hotelUser.id,
        listingType: 'HOTEL_RESORT',
        title: 'Test Resort',
        description: 'A great hotel for stays.',
        location: 'Goa',
        price: 3000,
        status: 'PUBLISHED',
        publishedAt: new Date(),
      },
    });
    console.log('Seeded hotel listing');
  }

  // Expert user + published consultation listing (for book expert flow)
  let expertUser = await prisma.user.findUnique({
    where: { email: 'expert@example.com' },
    include: { roles: true },
  });
  if (!expertUser) {
    expertUser = await prisma.user.create({
      data: {
        email: 'expert@example.com',
        passwordHash,
        fullName: 'Test Expert',
        roles: { create: [{ role: UserRole.EXPERT_MENTOR }] },
      },
      include: { roles: true },
    });
  }
  let expertProvider = await prisma.serviceProvider.findUnique({
    where: { userId: expertUser.id },
  });
  if (!expertProvider) {
    expertProvider = await prisma.serviceProvider.create({
      data: {
        userId: expertUser.id,
        status: 'APPROVED',
        kycStatus: 'APPROVED',
        kycDocumentUrl: 'https://example.com/kyc.pdf',
        pricingDetails: 'Consultation rates',
      },
    });
  }
  const expertListing = await prisma.serviceListing.findFirst({
    where: { ownerId: expertUser.id, listingType: 'CONSULTATION', status: 'PUBLISHED' },
  });
  if (!expertListing) {
    await prisma.serviceListing.create({
      data: {
        ownerId: expertUser.id,
        listingType: 'CONSULTATION',
        title: 'Event Planning Consultation',
        description: 'One-on-one expert session.',
        location: 'Remote',
        price: 1500,
        status: 'PUBLISHED',
        publishedAt: new Date(),
      },
    });
    console.log('Seeded expert listing');
  }

  // Pending vendor (for admin-approve-vendor flow)
  let pendingVendorUser = await prisma.user.findUnique({
    where: { email: 'vendor-pending@example.com' },
    include: { roles: true },
  });
  if (!pendingVendorUser) {
    pendingVendorUser = await prisma.user.create({
      data: {
        email: 'vendor-pending@example.com',
        passwordHash,
        fullName: 'Pending Vendor',
        roles: { create: [{ role: UserRole.VENDOR }] },
      },
      include: { roles: true },
    });
    await prisma.serviceProvider.create({
      data: {
        userId: pendingVendorUser.id,
        status: 'PENDING',
        kycStatus: 'SUBMITTED',
        kycDocumentUrl: 'https://example.com/kyc2.pdf',
        pricingDetails: 'TBD',
      },
    });
    console.log('Seeded pending vendor');
  }

  // Customer user for booking tests
  let customer = await prisma.user.findUnique({
    where: { email: 'customer@example.com' },
    include: { roles: true },
  });
  if (!customer) {
    customer = await prisma.user.create({
      data: {
        email: 'customer@example.com',
        passwordHash,
        fullName: 'Test Customer',
        roles: { create: [{ role: UserRole.USER }] },
      },
      include: { roles: true },
    });
    console.log('Seeded customer user', customer.email);
  }

  // Support user for ticket handling
  let supportUser = await prisma.user.findUnique({
    where: { email: 'support@example.com' },
    include: { roles: true },
  });

  if (!supportUser) {
    supportUser = await prisma.user.create({
      data: {
        email: 'support@example.com',
        passwordHash,
        fullName: 'Support Agent',
        roles: { create: [{ role: UserRole.SUPPORT }] },
      },
      include: { roles: true },
    });
    console.log('Seeded support user', supportUser.email);
  }
}

main()
  .catch((error) => {
    console.error('Seed error', error);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });

