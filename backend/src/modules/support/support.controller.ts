import type { NextFunction, Response } from 'express';
import type { PrismaClient } from '@prisma/client';

import type { AuthenticatedRequest } from '../../middleware/authMiddleware.js';
import { HttpError } from '../../middleware/errorHandler.js';
import * as supportService from './support.service.js';

function isSupport(roles: string[]): boolean {
  return roles.some((r) => String(r).toUpperCase() === 'SUPPORT' || String(r).toUpperCase() === 'ADMIN');
}

export async function createTicket(req: AuthenticatedRequest, res: Response, next: NextFunction) {
  try {
    if (!req.user) throw new HttpError(401, 'Unauthorized');
    const prisma = req.app.locals.prisma as PrismaClient;
    const ticket = await supportService.createTicket(prisma, req.user.id, req.body);
    res.status(201).json(ticket);
  } catch (error) {
    next(error);
  }
}

export async function listTickets(req: AuthenticatedRequest, res: Response, next: NextFunction) {
  try {
    if (!req.user) throw new HttpError(401, 'Unauthorized');
    const prisma = req.app.locals.prisma as PrismaClient;
    const support = isSupport(req.user.roles);
    const status = req.query.status ? String(req.query.status) : undefined;
    const assigneeId = req.query.assigneeId ? String(req.query.assigneeId) : undefined;
    const tickets = await supportService.listTickets(prisma, req.user.id, support, { status, assigneeId });
    res.json(tickets);
  } catch (error) {
    next(error);
  }
}

export async function getTicket(req: AuthenticatedRequest, res: Response, next: NextFunction) {
  try {
    if (!req.user) throw new HttpError(401, 'Unauthorized');
    const prisma = req.app.locals.prisma as PrismaClient;
    const support = isSupport(req.user.roles);
    const ticket = await supportService.getTicketById(prisma, req.params.id, req.user.id, support);
    res.json(ticket);
  } catch (error) {
    next(error);
  }
}

export async function addReply(req: AuthenticatedRequest, res: Response, next: NextFunction) {
  try {
    if (!req.user) throw new HttpError(401, 'Unauthorized');
    const prisma = req.app.locals.prisma as PrismaClient;
    const support = isSupport(req.user.roles);
    const reply = await supportService.addReply(
      prisma,
      req.params.id,
      req.user.id,
      req.body,
      support
    );
    res.status(201).json(reply);
  } catch (error) {
    next(error);
  }
}

export async function updateStatus(req: AuthenticatedRequest, res: Response, next: NextFunction) {
  try {
    if (!req.user) throw new HttpError(401, 'Unauthorized');
    const prisma = req.app.locals.prisma as PrismaClient;
    const support = isSupport(req.user.roles);
    const ticket = await supportService.updateTicketStatus(prisma, req.params.id, req.body.status, support);
    res.json(ticket);
  } catch (error) {
    next(error);
  }
}

export async function assign(req: AuthenticatedRequest, res: Response, next: NextFunction) {
  try {
    if (!req.user) throw new HttpError(401, 'Unauthorized');
    const prisma = req.app.locals.prisma as PrismaClient;
    const support = isSupport(req.user.roles);
    const ticket = await supportService.assignTicket(
      prisma,
      req.params.id,
      req.body.assigneeId ?? null,
      support
    );
    res.json(ticket);
  } catch (error) {
    next(error);
  }
}

export async function setAdminReply(req: AuthenticatedRequest, res: Response, next: NextFunction) {
  try {
    if (!req.user) throw new HttpError(401, 'Unauthorized');
    const prisma = req.app.locals.prisma as PrismaClient;
    const isAdminOrSupport = isSupport(req.user.roles);
    const ticket = await supportService.setAdminReply(
      prisma,
      req.params.id,
      req.body.adminReply,
      isAdminOrSupport
    );
    res.json(ticket);
  } catch (error) {
    next(error);
  }
}