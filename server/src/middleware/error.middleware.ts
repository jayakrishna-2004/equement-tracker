import type { Request, Response, NextFunction } from 'express';
import { Prisma } from '@prisma/client';
import { AppError, formatErrorBody } from '../lib/errors';

export function notFoundHandler(_req: Request, res: Response): void {
  res.status(404).json(formatErrorBody('NOT_FOUND', 'Route not found'));
}

export function errorHandler(
  err: unknown,
  _req: Request,
  res: Response,
  _next: NextFunction,
): void {
  if (err instanceof AppError) {
    res.status(err.statusCode).json(formatErrorBody(err.code, err.message, err.details));
    return;
  }

  if (err instanceof SyntaxError && 'status' in err && (err as { status?: number }).status === 400) {
    res.status(400).json(formatErrorBody('INVALID_JSON', 'Malformed JSON request body'));
    return;
  }

  if (err instanceof Prisma.PrismaClientKnownRequestError) {
    if (err.code === 'P2025') {
      res.status(404).json(formatErrorBody('NOT_FOUND', 'Requested record was not found'));
      return;
    }
    if (err.code === 'P2002') {
      res.status(409).json(formatErrorBody('CONFLICT', 'A record with that value already exists'));
      return;
    }
  }

  console.error('Unhandled error:', err);
  res.status(500).json(formatErrorBody('INTERNAL_ERROR', 'An unexpected error occurred'));
}
