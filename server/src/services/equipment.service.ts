import { Prisma, Equipment } from '@prisma/client';
import { prisma } from '../lib/prisma';
import { AppError } from '../lib/errors';
import type {
  CreateEquipmentInput,
  ListEquipmentQuery,
  UpdateEquipmentInput,
} from '../validation/equipment.validation';

export async function listEquipment(query: ListEquipmentQuery = {}): Promise<Equipment[]> {
  const where: Prisma.EquipmentWhereInput = {};

  if (query.status) {
    where.status = query.status;
  }

  if (query.search) {
    where.OR = [
      { name: { contains: query.search, mode: 'insensitive' } },
      { type: { contains: query.search, mode: 'insensitive' } },
    ];
  }

  return prisma.equipment.findMany({
    where,
    orderBy: [{ updatedAt: 'desc' }, { name: 'asc' }],
  });
}

export async function createEquipment(input: CreateEquipmentInput): Promise<Equipment> {
  return prisma.equipment.create({
    data: {
      name: input.name,
      type: input.type,
      status: input.status,
    },
  });
}

export async function updateEquipment(
  id: string,
  input: UpdateEquipmentInput,
): Promise<Equipment> {
  const existing = await prisma.equipment.findUnique({ where: { id } });
  if (!existing) {
    throw new AppError(404, 'NOT_FOUND', `Equipment with id "${id}" was not found`);
  }

  return prisma.equipment.update({
    where: { id },
    data: {
      name: input.name,
      type: input.type,
      status: input.status,
    },
  });
}

export async function deleteEquipment(id: string): Promise<Equipment> {
  const existing = await prisma.equipment.findUnique({ where: { id } });
  if (!existing) {
    throw new AppError(404, 'NOT_FOUND', `Equipment with id "${id}" was not found`);
  }

  return prisma.equipment.delete({ where: { id } });
}
