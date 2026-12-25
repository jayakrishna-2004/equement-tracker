import bcrypt from 'bcryptjs';
import request from 'supertest';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { createApp } from '../src/app';
import { prisma } from '../src/lib/prisma';

vi.mock('../src/lib/prisma', () => ({
  prisma: {
    user: {
      findUnique: vi.fn(),
      create: vi.fn(),
    },
    equipment: {
      findMany: vi.fn(),
      findUnique: vi.fn(),
      create: vi.fn(),
      update: vi.fn(),
      delete: vi.fn(),
    },
  },
}));

const mockedPrisma = vi.mocked(prisma, true);

describe('Auth API', () => {
  const app = createApp();

  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('POST /api/auth/login returns JWT and user on valid credentials', async () => {
    const passwordHash = await bcrypt.hash('rov-password-123', 4);
    mockedPrisma.user.findUnique.mockResolvedValue({
      id: '22222222-2222-4222-8222-222222222222',
      username: 'operator',
      passwordHash,
    });

    const res = await request(app).post('/api/auth/login').send({
      username: 'operator',
      password: 'rov-password-123',
    });

    expect(res.status).toBe(200);
    expect(typeof res.body.token).toBe('string');
    expect(res.body.user).toEqual({
      id: '22222222-2222-4222-8222-222222222222',
      username: 'operator',
    });
  });

  it('POST /api/auth/login returns 401 for wrong password', async () => {
    const passwordHash = await bcrypt.hash('rov-password-123', 4);
    mockedPrisma.user.findUnique.mockResolvedValue({
      id: '22222222-2222-4222-8222-222222222222',
      username: 'operator',
      passwordHash,
    });

    const res = await request(app).post('/api/auth/login').send({
      username: 'operator',
      password: 'wrong-password',
    });

    expect(res.status).toBe(401);
    expect(res.body.error.code).toBe('INVALID_CREDENTIALS');
  });

  it('POST /api/auth/login returns 401 for unknown user', async () => {
    mockedPrisma.user.findUnique.mockResolvedValue(null);

    const res = await request(app).post('/api/auth/login').send({
      username: 'ghost',
      password: 'rov-password-123',
    });

    expect(res.status).toBe(401);
    expect(res.body.error.code).toBe('INVALID_CREDENTIALS');
  });

  it('POST /api/auth/login returns 400 when fields are missing', async () => {
    const res = await request(app).post('/api/auth/login').send({
      username: '',
    });

    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe('VALIDATION_ERROR');
  });

  it('POST /api/auth/register creates a new user with hashed password and returns JWT', async () => {
    mockedPrisma.user.findUnique.mockResolvedValue(null);
    mockedPrisma.user.create.mockImplementation(async ({ data }) => ({
      id: '44444444-4444-4444-8444-444444444444',
      username: data.username,
      passwordHash: data.passwordHash,
    }));

    const res = await request(app).post('/api/auth/register').send({
      username: 'pilot_01',
      password: 'strong-password-1',
    });

    expect(res.status).toBe(201);
    expect(typeof res.body.token).toBe('string');
    expect(res.body.user).toEqual({
      id: '44444444-4444-4444-8444-444444444444',
      username: 'pilot_01',
    });
    const createdData = mockedPrisma.user.create.mock.calls[0][0].data;
    expect(createdData.passwordHash).not.toBe('strong-password-1');
    expect(await bcrypt.compare('strong-password-1', createdData.passwordHash)).toBe(true);
  });

  it('POST /api/auth/register returns 409 if username is already taken', async () => {
    mockedPrisma.user.findUnique.mockResolvedValue({
      id: '22222222-2222-4222-8222-222222222222',
      username: 'operator',
      passwordHash: 'hashed',
    });

    const res = await request(app).post('/api/auth/register').send({
      username: 'operator',
      password: 'strong-password-1',
    });

    expect(res.status).toBe(409);
    expect(res.body.error.code).toBe('USERNAME_TAKEN');
    expect(mockedPrisma.user.create).not.toHaveBeenCalled();
  });

  it('POST /api/auth/register returns 400 for short username or password', async () => {
    const res = await request(app).post('/api/auth/register').send({
      username: 'ab',
      password: '123',
    });

    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe('VALIDATION_ERROR');
  });

  it('GET /api/equipment rejects missing JWT with 401', async () => {
    const res = await request(app).get('/api/equipment');

    expect(res.status).toBe(401);
    expect(res.body.error.code).toBe('UNAUTHORIZED');
  });

  it('GET /api/equipment rejects invalid JWT with 401', async () => {
    const res = await request(app)
      .get('/api/equipment')
      .set('Authorization', 'Bearer not-a-valid-token');

    expect(res.status).toBe(401);
    expect(res.body.error.code).toBe('UNAUTHORIZED');
  });
});
