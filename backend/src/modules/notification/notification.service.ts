import type { PrismaClient } from '@prisma/client';

export function create(
  prisma: PrismaClient,
  data: { userId: string; type: string; title: string; body: string }
) {
  return prisma.notification.create({
    data: {
      userId: data.userId,
      type: data.type,
      title: data.title,
      body: data.body,
    },
  });
}

export function listByUser(prisma: PrismaClient, userId: string, unreadOnly?: boolean) {
  const where: { userId: string; readAt?: null } = { userId };
  if (unreadOnly) where.readAt = null;
  return prisma.notification.findMany({
    where,
    orderBy: { createdAt: 'desc' },
    take: 50,
  });
}

export async function markRead(prisma: PrismaClient, notificationId: string, userId: string) {
  const n = await prisma.notification.findFirst({
    where: { id: notificationId, userId },
  });
  if (!n) return null;
  return prisma.notification.update({
    where: { id: notificationId },
    data: { readAt: new Date() },
  });
}