import request from 'supertest';
import { describe, expect, it, vi, beforeEach } from 'vitest';
import { EquipmentStatus } from '@prisma/client';
import { createApp } from '../src/app';
import { signAuthToken } from '../src/lib/jwt';
import { prisma } from '../src/lib/prisma';
import * as socketLib from '../src/lib/socket';

vi.mock('../src/lib/prisma', () => ({
  prisma: {
    equipment: {
      findMany: vi.fn(),
      findUnique: vi.fn(),
      create: vi.fn(),
      update: vi.fn(),
      delete: vi.fn(),
    },
  },
}));

vi.mock('../src/lib/socket', () => ({
  emitEquipmentCreated: vi.fn(),
  emitEquipmentUpdated: vi.fn(),
  emitEquipmentDeleted: vi.fn(),
}));

const mockedPrisma = vi.mocked(prisma, true);

const authHeader = `Bearer ${signAuthToken({
  sub: '22222222-2222-4222-8222-222222222222',
  username: 'operator',
})}`;

const sampleItem = {
  id: '11111111-1111-4111-8111-111111111111',
  name: 'Triton-01',
  type: 'Work-Class ROV',
  status: EquipmentStatus.AVAILABLE,
  createdAt: new Date('2026-01-01T00:00:00.000Z'),
  updatedAt: new Date('2026-01-01T00:00:00.000Z'),
};

describe('Equipment API', () => {
  const app = createApp();

  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('GET /api/health returns 200 ok without auth', async () => {
    const res = await request(app).get('/api/health');

    expect(res.status).toBe(200);
    expect(res.body).toEqual({ status: 'ok' });
  });

  it('GET /api/equipment lists equipment items', async () => {
    mockedPrisma.equipment.findMany.mockResolvedValue([sampleItem]);

    const res = await request(app)
      .get('/api/equipment?status=AVAILABLE&search=Triton')
      .set('Authorization', authHeader);

    expect(res.status).toBe(200);
    expect(res.body.data).toHaveLength(1);
    expect(res.body.data[0].name).toBe('Triton-01');
    expect(mockedPrisma.equipment.findMany).toHaveBeenCalledWith({
      where: {
        status: EquipmentStatus.AVAILABLE,
        OR: [
          { name: { contains: 'Triton', mode: 'insensitive' } },
          { type: { contains: 'Triton', mode: 'insensitive' } },
        ],
      },
      orderBy: [{ updatedAt: 'desc' }, { name: 'asc' }],
    });
  });

  it('GET /api/equipment rejects invalid status filter', async () => {
    const res = await request(app)
      .get('/api/equipment?status=INVALID')
      .set('Authorization', authHeader);

    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe('VALIDATION_ERROR');
  });

  it('POST /api/equipment creates an equipment item and emits socket event', async () => {
    mockedPrisma.equipment.create.mockResolvedValue(sampleItem);

    const res = await request(app)
      .post('/api/equipment')
      .set('Authorization', authHeader)
      .send({
        name: 'Triton-01',
        type: 'Work-Class ROV',
        status: 'AVAILABLE',
      });

    expect(res.status).toBe(201);
    expect(res.body.data.id).toBe(sampleItem.id);
    expect(socketLib.emitEquipmentCreated).toHaveBeenCalledWith(sampleItem);
    expect(mockedPrisma.equipment.create).toHaveBeenCalledWith({
      data: {
        name: 'Triton-01',
        type: 'Work-Class ROV',
        status: EquipmentStatus.AVAILABLE,
      },
    });
  });

  it('POST /api/equipment returns 400 on invalid input without emitting', async () => {
    const res = await request(app)
      .post('/api/equipment')
      .set('Authorization', authHeader)
      .send({
        name: '   ',
        type: '',
        status: 'BROKEN',
      });

    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe('VALIDATION_ERROR');
    expect(res.body.error.details.length).toBeGreaterThan(0);
    expect(mockedPrisma.equipment.create).not.toHaveBeenCalled();
    expect(socketLib.emitEquipmentCreated).not.toHaveBeenCalled();
  });

  it('PUT /api/equipment/:id updates an existing item and emits socket event', async () => {
    const updatedItem = { ...sampleItem, status: EquipmentStatus.IN_USE };
    mockedPrisma.equipment.findUnique.mockResolvedValue(sampleItem);
    mockedPrisma.equipment.update.mockResolvedValue(updatedItem);

    const res = await request(app)
      .put(`/api/equipment/${sampleItem.id}`)
      .set('Authorization', authHeader)
      .send({
        name: 'Triton-01',
        type: 'Work-Class ROV',
        status: 'IN_USE',
      });

    expect(res.status).toBe(200);
    expect(res.body.data.status).toBe('IN_USE');
    expect(socketLib.emitEquipmentUpdated).toHaveBeenCalledWith(updatedItem);
  });

  it('PUT /api/equipment/:id returns 404 when equipment is missing', async () => {
    mockedPrisma.equipment.findUnique.mockResolvedValue(null);

    const res = await request(app)
      .put(`/api/equipment/${sampleItem.id}`)
      .set('Authorization', authHeader)
      .send({
        name: 'Missing ROV',
        type: 'Work-Class ROV',
        status: 'MAINTENANCE',
      });

    expect(res.status).toBe(404);
    expect(res.body.error.code).toBe('NOT_FOUND');
    expect(socketLib.emitEquipmentUpdated).not.toHaveBeenCalled();
  });

  it('PUT /api/equipment/:id returns 400 for malformed UUID', async () => {
    const res = await request(app)
      .put('/api/equipment/not-a-uuid')
      .set('Authorization', authHeader)
      .send({
        name: 'Triton-01',
        type: 'Work-Class ROV',
        status: 'AVAILABLE',
      });

    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe('VALIDATION_ERROR');
  });

  it('DELETE /api/equipment/:id deletes an existing item and emits socket event', async () => {
    mockedPrisma.equipment.findUnique.mockResolvedValue(sampleItem);
    mockedPrisma.equipment.delete.mockResolvedValue(sampleItem);

    const res = await request(app)
      .delete(`/api/equipment/${sampleItem.id}`)
      .set('Authorization', authHeader);

    expect(res.status).toBe(204);
    expect(mockedPrisma.equipment.delete).toHaveBeenCalledWith({
      where: { id: sampleItem.id },
    });
    expect(socketLib.emitEquipmentDeleted).toHaveBeenCalledWith(sampleItem.id);
  });

  it('DELETE /api/equipment/:id returns 404 when item does not exist', async () => {
    mockedPrisma.equipment.findUnique.mockResolvedValue(null);

    const res = await request(app)
      .delete(`/api/equipment/${sampleItem.id}`)
      .set('Authorization', authHeader);

    expect(res.status).toBe(404);
    expect(res.body.error.code).toBe('NOT_FOUND');
    expect(socketLib.emitEquipmentDeleted).not.toHaveBeenCalled();
  });
});
