import type { PrismaClient } from '@prisma/client';

import { HttpError } from '../../middleware/errorHandler.js';
import { hashPassword } from '../../utils/password.js';

export async function dashboard(prisma: PrismaClient) {
  const [
    totalUsers,
    totalServices,
    totalBookings,
    verificationPending,
    openDisputes,
    totalCommissionPending,
    totalCommissionPaid,
  ] = await Promise.all([
    prisma.user.count(),
    prisma.serviceListing.count(),
    prisma.booking.count(),
    prisma.serviceListing.count({ where: { status: 'PENDING' } }),
    prisma.dispute.count({ where: { status: { in: ['OPEN', 'IN_PROGRESS'] } } }),
    prisma.commission.aggregate({ where: { status: 'PENDING' }, _sum: { amount: true } }),
    prisma.commission.aggregate({ where: { status: 'PAID' }, _sum: { amount: true } }),
  ]);

  return {
    totalUsers,
    totalServices,
    totalBookings,
    verificationPending,
    openDisputes,
    commissionPending: totalCommissionPending._sum.amount ?? 0,
    commissionPaid: totalCommissionPaid._sum.amount ?? 0,
  };
}

export function listBookings(prisma: PrismaClient) {
  return prisma.booking.findMany({
    orderBy: { createdAt: 'desc' },
    include: {
      user: { select: { id: true, email: true, fullName: true } },
      service: { select: { id: true, title: true, listingType: true } },
      payment: true,
    },
  });
}

export function listCommissions(prisma: PrismaClient, status?: string) {
  const where = status ? { status: status as 'PENDING' | 'PAID' | 'WAIVED' } : {};
  return prisma.commission.findMany({
    where,
    include: { payment: { include: { booking: { include: { service: { select: { title: true } } } } } } },
    orderBy: { createdAt: 'desc' },
  });
}

export async function reports(prisma: PrismaClient) {
  const [bookingsByStatus, bookingsByType, revenue] = await Promise.all([
    prisma.booking.groupBy({ by: ['status'], _count: true }),
    prisma.booking.groupBy({ by: ['bookingType'], _count: true }),
    prisma.payment.aggregate({ where: { status: 'SUCCESS' }, _sum: { amount: true } }),
  ]);
  return { bookingsByStatus, bookingsByType, totalRevenue: revenue._sum.amount ?? 0 };
}

export function listCoupons(prisma: PrismaClient) {
  return prisma.coupon.findMany({ orderBy: { createdAt: 'desc' } });
}

export async function createCoupon(
  prisma: PrismaClient,
  data: {
    code: string;
    discountType: 'PERCENT' | 'FIXED';
    discountValue: number;
    minAmount?: number;
    maxUses?: number;
    validFrom: string;
    validTo: string;
  }
) {
  const code = data.code.toUpperCase().trim();
  const exists = await prisma.coupon.findUnique({ where: { code } });
  if (exists) throw new HttpError(409, 'Coupon code already exists');
  return prisma.coupon.create({
    data: {
      code,
      discountType: data.discountType,
      discountValue: data.discountValue,
      minAmount: data.minAmount,
      maxUses: data.maxUses,
      validFrom: new Date(data.validFrom),
      validTo: new Date(data.validTo),
    },
  });
}

export async function updateCoupon(
  prisma: PrismaClient,
  id: string,
  data: { isActive?: boolean; validFrom?: string; validTo?: string }
) {
  const update: Record<string, unknown> = {};
  if (data.isActive !== undefined) update.isActive = data.isActive;
  if (data.validFrom) update.validFrom = new Date(data.validFrom);
  if (data.validTo) update.validTo = new Date(data.validTo);
  return prisma.coupon.update({ where: { id }, data: update });
}

export async function deleteCoupon(prisma: PrismaClient, id: string) {
  return prisma.coupon.delete({ where: { id } });
}

export function listUsers(prisma: PrismaClient) {
  return prisma.user.findMany({ include: { roles: true } });
}

export function listServices(prisma: PrismaClient) {
  return prisma.serviceListing.findMany({
    include: { assignedManager: { include: { roles: true } } },
  });
}

export function listVerifications(prisma: PrismaClient) {
  return prisma.verificationAssignment.findMany({ include: { service: true } });
}

export function listVendors(prisma: PrismaClient) {
  return prisma.serviceProvider.findMany({
    include: { user: { select: { id: true, email: true, fullName: true, phone: true } } },
    orderBy: { createdAt: 'desc' },
  });
}

export function listKycPending(prisma: PrismaClient) {
  return prisma.serviceProvider.findMany({
    where: { kycStatus: { in: ['PENDING', 'SUBMITTED'] } },
    include: { user: { select: { id: true, email: true, fullName: true, phone: true } } },
  });
}

export async function approveKyc(prisma: PrismaClient, providerId: string, adminId?: string) {
  const provider = await prisma.serviceProvider.findUnique({ where: { id: providerId } });
  if (!provider) throw new HttpError(404, 'Provider not found');
  const updated = await prisma.serviceProvider.update({
    where: { id: providerId },
    data: { kycStatus: 'APPROVED', status: 'APPROVED' },
    include: { user: { select: { id: true, email: true, fullName: true } } },
  });
  if (adminId) {
    await prisma.adminAction.create({
      data: {
        adminId,
        action: 'KYC_APPROVE',
        entityType: 'ServiceProvider',
        entityId: providerId,
        details: { userId: provider.userId } as object,
      },
    });
  }
  return updated;
}

export async function rejectKyc(prisma: PrismaClient, providerId: string, adminId?: string) {
  const provider = await prisma.serviceProvider.findUnique({ where: { id: providerId } });
  if (!provider) throw new HttpError(404, 'Provider not found');
  const updated = await prisma.serviceProvider.update({
    where: { id: providerId },
    data: { kycStatus: 'REJECTED', status: 'REJECTED' },
    include: { user: { select: { id: true, email: true, fullName: true } } },
  });
  if (adminId) {
    await prisma.adminAction.create({
      data: {
        adminId,
        action: 'KYC_REJECT',
        entityType: 'ServiceProvider',
        entityId: providerId,
        details: { userId: provider.userId } as object,
      },
    });
  }
  return updated;
}

export async function createManager(
  prisma: PrismaClient,
  data: {
    email: string;
    fullName: string;
    password: string;
    phone?: string;
    area: string;
    location: string;
    address?: string;
    pincode?: string;
    region?: string;
    notes?: string;
  },
  assignedBy?: string,
) {
  const exists = await prisma.user.findUnique({ where: { email: data.email } });
  if (exists) {
    throw new HttpError(409, 'Email already registered');
  }

  const passwordHash = await hashPassword(data.password);

  // Create user with MANAGER role
  const user = await prisma.user.create({
    data: {
      email: data.email,
      fullName: data.fullName,
      passwordHash,
      phone: data.phone,
      roles: {
        create: [{ role: 'MANAGER' }],
      },
    },
    include: { roles: true },
  });

  // Assign manager to area
  await prisma.managerAssignment.create({
    data: {
      managerId: user.id,
      area: data.area,
      location: data.location,
      address: data.address,
      pincode: data.pincode,
      region: data.region,
      notes: data.notes,
      assignedBy,
    },
  });

  return prisma.user.findUnique({
    where: { id: user.id },
    include: {
      roles: true,
      managerAssignment: true,
    },
  });
}

export async function assignManager(
  prisma: PrismaClient,
  serviceId: string,
  managerId: string,
) {
  const [service, manager] = await Promise.all([
    prisma.serviceListing.findUnique({ where: { id: serviceId } }),
    prisma.user.findUnique({
      where: { id: managerId },
      include: { roles: true },
    }),
  ]);

  if (!service) {
    throw new HttpError(404, 'Service not found');
  }

  if (!manager) {
    throw new HttpError(404, 'Manager not found');
  }

  const hasManagerRole = manager.roles.some((role) => role.role === 'MANAGER');
  if (!hasManagerRole) {
    throw new HttpError(400, 'User does not have MANAGER role');
  }

  return prisma.serviceListing.update({
    where: { id: serviceId },
    data: { assignedManagerId: managerId },
    include: { assignedManager: { include: { roles: true } } },
  });
}

export async function updateManager(
  prisma: PrismaClient,
  managerId: string,
  data: {
    fullName?: string;
    password?: string;
    phone?: string;
    area?: string;
    location?: string;
    address?: string;
    pincode?: string;
    region?: string;
    notes?: string;
  }
) {
  const manager = await prisma.user.findUnique({
    where: { id: managerId },
    include: { roles: true, managerAssignment: true },
  });
  if (!manager) throw new HttpError(404, 'Manager not found');
  const hasManagerRole = manager.roles.some((r) => r.role === 'MANAGER');
  if (!hasManagerRole) throw new HttpError(400, 'User is not a manager');

  const userUpdate: Record<string, unknown> = {};
  if (data.fullName != null) userUpdate.fullName = data.fullName;
  if (data.phone != null) userUpdate.phone = data.phone;
  if (data.password != null && data.password.length >= 6) {
    userUpdate.passwordHash = await hashPassword(data.password);
  }
  if (Object.keys(userUpdate).length > 0) {
    await prisma.user.update({
      where: { id: managerId },
      data: userUpdate as Record<string, never>,
    });
  }
  if (manager.managerAssignment) {
    const assignmentUpdate: Record<string, unknown> = {};
    if (data.area != null) assignmentUpdate.area = data.area;
    if (data.location != null) assignmentUpdate.location = data.location;
    if (data.address != null) assignmentUpdate.address = data.address;
    if (data.pincode != null) assignmentUpdate.pincode = data.pincode;
    if (data.region != null) assignmentUpdate.region = data.region;
    if (data.notes != null) assignmentUpdate.notes = data.notes;
    if (Object.keys(assignmentUpdate).length > 0) {
      await prisma.managerAssignment.update({
        where: { managerId },
        data: assignmentUpdate as Record<string, never>,
      });
    }
  }
  return prisma.user.findUniqueOrThrow({
    where: { id: managerId },
    include: { roles: true, managerAssignment: true },
  });
}

export async function deleteManager(prisma: PrismaClient, managerId: string) {
  const manager = await prisma.user.findUnique({
    where: { id: managerId },
    include: { roles: true, managerAssignment: true },
  });
  if (!manager) throw new HttpError(404, 'Manager not found');
  const hasManagerRole = manager.roles.some((r) => r.role === 'MANAGER');
  if (!hasManagerRole) throw new HttpError(400, 'User is not a manager');

  await prisma.$transaction([
    prisma.managerAssignment.deleteMany({ where: { managerId } }),
    prisma.role.deleteMany({ where: { userId: managerId, role: 'MANAGER' } }),
    prisma.serviceListing.updateMany({
      where: { assignedManagerId: managerId },
      data: { assignedManagerId: null },
    }),
  ]);
}

// Nodal Officer Functions
export async function createNodalOfficer(
  prisma: PrismaClient,
  data: {
    email: string;
    fullName: string;
    password: string;
    phone?: string;
    area: string;
    location: string;
    address?: string;
    pincode?: string;
    region?: string;
    notes?: string;
  },
  assignedBy?: string,
) {
  const exists = await prisma.user.findUnique({ where: { email: data.email } });
  if (exists) {
    throw new HttpError(409, 'Email already registered');
  }

  const passwordHash = await hashPassword(data.password);

  // Create user with NODAL_OFFICER role
  const user = await prisma.user.create({
    data: {
      email: data.email,
      fullName: data.fullName,
      passwordHash,
      phone: data.phone,
      roles: {
        create: [{ role: 'NODAL_OFFICER' }],
      },
    },
    include: { roles: true },
  });

  // Assign officer to area
  await prisma.nodalOfficerAssignment.create({
    data: {
      officerId: user.id,
      area: data.area,
      location: data.location,
      address: data.address,
      pincode: data.pincode,
      region: data.region,
      notes: data.notes,
      assignedBy,
    },
  });

  return user;
}

export function listNodalOfficers(prisma: PrismaClient, filters?: { location?: string; area?: string; pincode?: string }) {
  return prisma.nodalOfficerAssignment.findMany({
    where: {
      ...(filters?.location && { location: { contains: filters.location, mode: 'insensitive' } }),
      ...(filters?.area && { area: { contains: filters.area, mode: 'insensitive' } }),
      ...(filters?.pincode && { pincode: filters.pincode }),
      status: 'ACTIVE',
    },
    include: {
      officer: {
        include: { roles: true },
      },
    },
    orderBy: { assignedAt: 'desc' },
  });
}

export async function assignOfficerToArea(
  prisma: PrismaClient,
  officerId: string,
  data: {
    area: string;
    location: string;
    address?: string;
    pincode?: string;
    region?: string;
    notes?: string;
  },
  assignedBy?: string,
) {
  const officer = await prisma.user.findUnique({
    where: { id: officerId },
    include: { roles: true },
  });

  if (!officer) {
    throw new HttpError(404, 'Officer not found');
  }

  const hasOfficerRole = officer.roles.some((role) => role.role === 'NODAL_OFFICER');
  if (!hasOfficerRole) {
    throw new HttpError(400, 'User does not have NODAL_OFFICER role');
  }

  return prisma.nodalOfficerAssignment.create({
    data: {
      officerId,
      area: data.area,
      location: data.location,
      address: data.address,
      pincode: data.pincode,
      region: data.region,
      notes: data.notes,
      assignedBy,
    },
    include: {
      officer: {
        include: { roles: true },
      },
    },
  });
}

export function listRecommendations(prisma: PrismaClient, status?: 'PENDING' | 'APPROVED' | 'REJECTED') {
  return prisma.nodalOfficerRecommendation.findMany({
    where: status ? { status } : undefined,
    include: {
      officer: {
        include: { roles: true },
      },
      manager: {
        include: { roles: true },
      },
    },
    orderBy: { createdAt: 'desc' },
  });
}

export async function approveRecommendation(
  prisma: PrismaClient,
  recommendationId: string,
  reviewedBy: string,
) {
  const recommendation = await prisma.nodalOfficerRecommendation.findUnique({
    where: { id: recommendationId },
  });

  if (!recommendation) {
    throw new HttpError(404, 'Recommendation not found');
  }

  if (recommendation.status !== 'PENDING') {
    throw new HttpError(400, 'Recommendation already processed');
  }

  let finalOfficerId = recommendation.officerId;

  // If this is a new user recommendation, create the user first
  if (!finalOfficerId && recommendation.newUserEmail && recommendation.newUserFullName) {
    // Check if user already exists (edge case)
    const existingUser = await prisma.user.findUnique({
      where: { email: recommendation.newUserEmail },
    });

    if (existingUser) {
      throw new HttpError(409, 'User with this email already exists');
    }

    // Generate a temporary password (admin should change it)
    const { hashPassword } = await import('../../utils/password.js');
    const tempPassword = `Temp${Date.now()}`;
    const passwordHash = await hashPassword(tempPassword);

    // Create user with NODAL_OFFICER role
    const newUser = await prisma.user.create({
      data: {
        email: recommendation.newUserEmail,
        fullName: recommendation.newUserFullName,
        phone: recommendation.newUserPhone || null,
        passwordHash,
        roles: {
          create: [{ role: 'NODAL_OFFICER' }],
        },
      },
      include: { roles: true },
    });

    finalOfficerId = newUser.id;

    // Update recommendation with the created officer ID
    await prisma.nodalOfficerRecommendation.update({
      where: { id: recommendationId },
      data: { officerId: finalOfficerId },
    });
  }

  if (!finalOfficerId) {
    throw new HttpError(400, 'Invalid recommendation: no officer ID or new user details');
  }

  // Update recommendation status
  await prisma.nodalOfficerRecommendation.update({
    where: { id: recommendationId },
    data: {
      status: 'APPROVED',
      reviewedBy,
      reviewedAt: new Date(),
    },
  });

  // Create assignment from approved recommendation
  // Check if assignment already exists
  const existingAssignment = await prisma.nodalOfficerAssignment.findFirst({
    where: {
      officerId: finalOfficerId,
      area: recommendation.area,
      location: recommendation.location,
      status: 'ACTIVE',
    },
  });

  if (!existingAssignment) {
    await prisma.nodalOfficerAssignment.create({
      data: {
        officerId: finalOfficerId,
        area: recommendation.area,
        location: recommendation.location,
        address: recommendation.address,
        pincode: recommendation.pincode,
        region: recommendation.region,
        notes: recommendation.reason || recommendation.notes,
        assignedBy: reviewedBy,
      },
    });
  }

  return prisma.nodalOfficerRecommendation.findUnique({
    where: { id: recommendationId },
    include: {
      officer: { include: { roles: true } },
      manager: { include: { roles: true } },
    },
  });
}

// Service Category Functions
export function listServiceCategories(prisma: PrismaClient) {
  return prisma.serviceCategory.findMany({
    orderBy: [{ displayOrder: 'asc' }, { name: 'asc' }],
  });
}

export async function createServiceCategory(
  prisma: PrismaClient,
  data: {
    name: string;
    description?: string;
    showInNavbar?: boolean;
    displayOrder?: number;
    isActive?: boolean;
  },
) {
  // Check if category with same name exists
  const exists = await prisma.serviceCategory.findUnique({
    where: { name: data.name },
  });
  if (exists) {
    throw new HttpError(409, 'Service category with this name already exists');
  }

  return prisma.serviceCategory.create({
    data: {
      name: data.name,
      description: data.description,
      showInNavbar: data.showInNavbar ?? false,
      displayOrder: data.displayOrder ?? 0,
      isActive: data.isActive ?? true,
    },
  });
}

export async function updateServiceCategory(
  prisma: PrismaClient,
  id: string,
  data: {
    name?: string;
    description?: string;
    showInNavbar?: boolean;
    displayOrder?: number;
    isActive?: boolean;
  },
) {
  // If updating name, check if another category with same name exists
  if (data.name) {
    const exists = await prisma.serviceCategory.findFirst({
      where: {
        name: data.name,
        NOT: { id },
      },
    });
    if (exists) {
      throw new HttpError(409, 'Service category with this name already exists');
    }
  }

  return prisma.serviceCategory.update({
    where: { id },
    data: {
      ...(data.name && { name: data.name }),
      ...(data.description !== undefined && { description: data.description }),
      ...(data.showInNavbar !== undefined && { showInNavbar: data.showInNavbar }),
      ...(data.displayOrder !== undefined && { displayOrder: data.displayOrder }),
      ...(data.isActive !== undefined && { isActive: data.isActive }),
    },
  });
}

export async function deleteServiceCategory(prisma: PrismaClient, id: string) {
  return prisma.serviceCategory.delete({
    where: { id },
  });
}

export async function rejectRecommendation(
  prisma: PrismaClient,
  recommendationId: string,
  reviewedBy: string,
  notes?: string,
) {
  const recommendation = await prisma.nodalOfficerRecommendation.findUnique({
    where: { id: recommendationId },
  });

  if (!recommendation) {
    throw new HttpError(404, 'Recommendation not found');
  }

  if (recommendation.status !== 'PENDING') {
    throw new HttpError(400, 'Recommendation already processed');
  }

  return prisma.nodalOfficerRecommendation.update({
    where: { id: recommendationId },
    data: {
      status: 'REJECTED',
      reviewedBy,
      reviewedAt: new Date(),
      notes: notes || recommendation.notes,
    },
    include: {
      officer: { include: { roles: true } },
      manager: { include: { roles: true } },
    },
  });
}

