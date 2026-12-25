import { Router } from 'express';
import * as equipmentController from '../controllers/equipment.controller';
import { validate } from '../middleware/validate.middleware';
import {
  createEquipmentSchema,
  equipmentIdParamSchema,
  listEquipmentQuerySchema,
  updateEquipmentSchema,
} from '../validation/equipment.validation';

const router = Router();

router.get('/', validate(listEquipmentQuerySchema, 'query'), equipmentController.getAll);
router.post('/', validate(createEquipmentSchema, 'body'), equipmentController.create);
router.put(
  '/:id',
  validate(equipmentIdParamSchema, 'params'),
  validate(updateEquipmentSchema, 'body'),
  equipmentController.update,
);
router.delete('/:id', validate(equipmentIdParamSchema, 'params'), equipmentController.remove);

export default router;
