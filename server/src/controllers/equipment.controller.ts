import type { Request, Response, NextFunction } from 'express';
import {
  emitEquipmentCreated,
  emitEquipmentDeleted,
  emitEquipmentUpdated,
} from '../lib/socket';
import * as equipmentService from '../services/equipment.service';
import type {
  CreateEquipmentInput,
  ListEquipmentQuery,
  UpdateEquipmentInput,
} from '../validation/equipment.validation';

export async function getAll(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const query = req.query as unknown as ListEquipmentQuery;
    const items = await equipmentService.listEquipment(query);
    res.status(200).json({ data: items });
  } catch (error) {
    next(error);
  }
}

export async function create(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const input = req.body as CreateEquipmentInput;
    const item = await equipmentService.createEquipment(input);
    emitEquipmentCreated(item);
    res.status(201).json({ data: item });
  } catch (error) {
    next(error);
  }
}

export async function update(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const { id } = req.params;
    const input = req.body as UpdateEquipmentInput;
    const item = await equipmentService.updateEquipment(id, input);
    emitEquipmentUpdated(item);
    res.status(200).json({ data: item });
  } catch (error) {
    next(error);
  }
}

export async function remove(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const { id } = req.params;
    await equipmentService.deleteEquipment(id);
    emitEquipmentDeleted(id);
    res.status(204).send();
  } catch (error) {
    next(error);
  }
}
