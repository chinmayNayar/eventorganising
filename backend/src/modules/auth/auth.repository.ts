/**
 * Auth repository: User and Role data access.
 * Services use this instead of Prisma directly.
 */

import type { PrismaClient, UserRole } from '@prisma/client';

export async function findUserByEmail(prisma: PrismaClient, email: string) {
  return prisma.user.findUnique({
    where: { email },
    include: { roles: true },
  });
}

export async function findUserById(
  prisma: PrismaClient,
  userId: string
) {
  return prisma.user.findUnique({
    where: { id: userId },
    select: {
      id: true,
      email: true,
      fullName: true,
      phone: true,
      emailVerified: true,
      createdAt: true,
      roles: { select: { role: true } },
    },
  });
}

export async function createUser(
  prisma: PrismaClient,
  data: { email: string; passwordHash: string; fullName: string; phone?: string },
  role: UserRole
) {
  return prisma.user.create({
    data: {
      email: data.email,
      passwordHash: data.passwordHash,
      fullName: data.fullName,
      phone: data.phone,
      roles: { create: [{ role }] },
    },
    include: { roles: true },
  });
}
