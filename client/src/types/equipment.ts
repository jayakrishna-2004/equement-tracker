export const EQUIPMENT_STATUSES = ['AVAILABLE', 'IN_USE', 'MAINTENANCE', 'RETIRED'] as const;

export type EquipmentStatus = (typeof EQUIPMENT_STATUSES)[number];

export interface Equipment {
  id: string;
  name: string;
  type: string;
  status: EquipmentStatus;
  createdAt: string;
  updatedAt: string;
}

export interface EquipmentInput {
  name: string;
  type: string;
  status: EquipmentStatus;
}

export const STATUS_LABELS: Record<EquipmentStatus, string> = {
  AVAILABLE: 'Available',
  IN_USE: 'In Use',
  MAINTENANCE: 'Maintenance',
  RETIRED: 'Retired',
};
