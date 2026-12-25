import { Router } from 'express';
import * as authController from '../controllers/auth.controller';
import { validate } from '../middleware/validate.middleware';
import { loginSchema, registerSchema } from '../validation/auth.validation';

const router = Router();

router.post('/login', validate(loginSchema, 'body'), authController.login);
router.post('/register', validate(registerSchema, 'body'), authController.register);

export default router;
