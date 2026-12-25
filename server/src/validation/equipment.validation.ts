import { EquipmentStatus } from '@prisma/client';
import { z } from 'zod';

const statusValues = [
  EquipmentStatus.AVAILABLE,
  EquipmentStatus.IN_USE,
  EquipmentStatus.MAINTENANCE,
  EquipmentStatus.RETIRED,
] as const;

export const equipmentIdParamSchema = z.object({
  id: z.string().uuid('Equipment ID must be a valid UUID'),
});

export const listEquipmentQuerySchema = z.object({
  search: z.string().trim().max(120).optional(),
  status: z.enum(statusValues).optional(),
});

export const createEquipmentSchema = z.object({
  name: z
    .string()
    .trim()
    .min(1, 'Name is required')
    .max(120, 'Name must be 120 characters or fewer'),
  type: z
    .string()
    .trim()
    .min(1, 'Type is required')
    .max(120, 'Type must be 120 characters or fewer'),
  status: z.enum(statusValues).default(EquipmentStatus.AVAILABLE),
});

export const updateEquipmentSchema = z.object({
  name: z
    .string()
    .trim()
    .min(1, 'Name is required')
    .max(120, 'Name must be 120 characters or fewer'),
  type: z
    .string()
    .trim()
    .min(1, 'Type is required')
    .max(120, 'Type must be 120 characters or fewer'),
  status: z.enum(statusValues),
});

export type ListEquipmentQuery = z.infer<typeof listEquipmentQuerySchema>;
export type CreateEquipmentInput = z.infer<typeof createEquipmentSchema>;
export type UpdateEquipmentInput = z.infer<typeof updateEquipmentSchema>;
