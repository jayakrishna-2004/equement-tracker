import bcrypt from 'bcryptjs';
import { AppError } from '../lib/errors';
import { signAuthToken } from '../lib/jwt';
import { prisma } from '../lib/prisma';
import type { LoginInput, RegisterInput } from '../validation/auth.validation';

export interface AuthResult {
  token: string;
  user: {
    id: string;
    username: string;
  };
}

export async function login(input: LoginInput): Promise<AuthResult> {
  const user = await prisma.user.findUnique({
    where: { username: input.username },
  });

  if (!user) {
    throw new AppError(401, 'INVALID_CREDENTIALS', 'Invalid username or password');
  }

  const passwordValid = await bcrypt.compare(input.password, user.passwordHash);
  if (!passwordValid) {
    throw new AppError(401, 'INVALID_CREDENTIALS', 'Invalid username or password');
  }

  const token = signAuthToken({ sub: user.id, username: user.username });

  return {
    token,
    user: {
      id: user.id,
      username: user.username,
    },
  };
}

export async function register(input: RegisterInput): Promise<AuthResult> {
  const existing = await prisma.user.findUnique({
    where: { username: input.username },
  });

  if (existing) {
    throw new AppError(409, 'USERNAME_TAKEN', 'Username is already taken');
  }

  const passwordHash = await bcrypt.hash(input.password, 10);
  const user = await prisma.user.create({
    data: {
      username: input.username,
      passwordHash,
    },
  });

  const token = signAuthToken({ sub: user.id, username: user.username });

  return {
    token,
    user: {
      id: user.id,
      username: user.username,
    },
  };
}
