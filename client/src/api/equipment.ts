import { apiRequest } from './client';
import type { Equipment, EquipmentInput, EquipmentStatus } from '../types/equipment';

export interface ListEquipmentParams {
  search?: string;
  status?: EquipmentStatus | '';
}

export async function fetchEquipment(params: ListEquipmentParams = {}): Promise<Equipment[]> {
  const searchParams = new URLSearchParams();
  if (params.search?.trim()) {
    searchParams.set('search', params.search.trim());
  }
  if (params.status) {
    searchParams.set('status', params.status);
  }

  const query = searchParams.toString();
  const path = query ? `/api/equipment?${query}` : '/api/equipment';
  const result = await apiRequest<{ data: Equipment[] }>(path);
  return result.data;
}

export async function createEquipment(input: EquipmentInput): Promise<Equipment> {
  const result = await apiRequest<{ data: Equipment }>('/api/equipment', {
    method: 'POST',
    body: JSON.stringify(input),
  });
  return result.data;
}

export async function updateEquipment(id: string, input: EquipmentInput): Promise<Equipment> {
  const result = await apiRequest<{ data: Equipment }>(`/api/equipment/${id}`, {
    method: 'PUT',
    body: JSON.stringify(input),
  });
  return result.data;
}

export async function deleteEquipment(id: string): Promise<void> {
  await apiRequest<void>(`/api/equipment/${id}`, {
    method: 'DELETE',
  });
}
