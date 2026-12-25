import { Router } from 'express';
import { requireAuth } from '../middleware/auth.middleware';
import authRoutes from './auth.routes';
import equipmentRoutes from './equipment.routes';

const router = Router();

router.get('/health', (_req, res) => {
  res.status(200).json({ status: 'ok' });
});

router.use('/auth', authRoutes);
router.use('/equipment', requireAuth, equipmentRoutes);

export default router;
