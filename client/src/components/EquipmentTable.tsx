import { Pencil, Trash2 } from 'lucide-react';
import {
  EQUIPMENT_STATUSES,
  STATUS_LABELS,
  type Equipment,
  type EquipmentStatus,
} from '../types/equipment';
import { StatusBadge } from './StatusBadge';

interface EquipmentTableProps {
  items: Equipment[];
  updatingId: string | null;
  onQuickStatusChange: (item: Equipment, status: EquipmentStatus) => void;
  onEdit: (item: Equipment) => void;
  onDelete: (item: Equipment) => void;
}

const formatTimestamp = (iso: string): string => {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return '—';
  return date.toLocaleString(undefined, {
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
};

export function EquipmentTable({
  items,
  updatingId,
  onQuickStatusChange,
  onEdit,
  onDelete,
}: EquipmentTableProps) {
  return (
    <>
      {/* Desktop Table */}
      <div className="hidden overflow-x-auto md:block">
        <table className="w-full border-collapse text-left text-sm">
          <thead>
            <tr className="border-b border-slate-200 bg-slate-50/80 text-xs font-semibold tracking-wider text-slate-500 uppercase">
              <th className="px-6 py-3.5">Equipment</th>
              <th className="px-6 py-3.5">Type</th>
              <th className="px-6 py-3.5">Status</th>
              <th className="px-6 py-3.5">Quick Update</th>
              <th className="px-6 py-3.5">Last Updated</th>
              <th className="px-6 py-3.5 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 bg-white">
            {items.map((item) => {
              const isUpdating = updatingId === item.id;
              return (
                <tr key={item.id} className="transition hover:bg-slate-50/70">
                  <td className="px-6 py-4">
                    <div className="font-medium text-slate-900">{item.name}</div>
                    <div className="font-mono text-xs text-slate-400">
                      {item.id.slice(0, 8)}
                    </div>
                  </td>
                  <td className="px-6 py-4 text-slate-600">{item.type}</td>
                  <td className="px-6 py-4">
                    <StatusBadge status={item.status} />
                  </td>
                  <td className="px-6 py-4">
                    <select
                      aria-label={`Change status for ${item.name}`}
                      value={item.status}
                      disabled={isUpdating}
                      onChange={(e) => onQuickStatusChange(item, e.target.value as EquipmentStatus)}
                      className="rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 transition focus:border-cyan-600 focus:ring-2 focus:ring-cyan-600/20 focus:outline-none disabled:cursor-not-allowed disabled:opacity-60"
                    >
                      {EQUIPMENT_STATUSES.map((status) => (
                        <option key={status} value={status}>
                          {STATUS_LABELS[status]}
                        </option>
                      ))}
                    </select>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-slate-500">
                    {formatTimestamp(item.updatedAt)}
                  </td>
                  <td className="px-6 py-4 text-right whitespace-nowrap">
                    <div className="inline-flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => onEdit(item)}
                        className="rounded-lg p-1.5 text-slate-500 transition hover:bg-slate-100 hover:text-cyan-700"
                        title={`Edit ${item.name}`}
                        aria-label={`Edit ${item.name}`}
                      >
                        <Pencil className="h-4 w-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => onDelete(item)}
                        className="rounded-lg p-1.5 text-slate-500 transition hover:bg-red-50 hover:text-red-600"
                        title={`Delete ${item.name}`}
                        aria-label={`Delete ${item.name}`}
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {/* Mobile Cards */}
      <div className="divide-y divide-slate-100 md:hidden">
        {items.map((item) => {
          const isUpdating = updatingId === item.id;
          return (
            <div key={item.id} className="space-y-3 bg-white p-4">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <div className="font-semibold text-slate-900">{item.name}</div>
                  <div className="text-sm text-slate-500">{item.type}</div>
                </div>
                <StatusBadge status={item.status} />
              </div>

              <div className="flex items-center justify-between gap-3">
                <select
                  aria-label={`Change status for ${item.name}`}
                  value={item.status}
                  disabled={isUpdating}
                  onChange={(e) => onQuickStatusChange(item, e.target.value as EquipmentStatus)}
                  className="flex-1 rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 focus:border-cyan-600 focus:ring-2 focus:ring-cyan-600/20 focus:outline-none disabled:opacity-60"
                >
                  {EQUIPMENT_STATUSES.map((status) => (
                    <option key={status} value={status}>
                      {STATUS_LABELS[status]}
                    </option>
                  ))}
                </select>
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    onClick={() => onEdit(item)}
                    className="rounded-lg border border-slate-200 p-1.5 text-slate-600 hover:bg-slate-50 hover:text-cyan-700"
                    aria-label={`Edit ${item.name}`}
                  >
                    <Pencil className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => onDelete(item)}
                    className="rounded-lg border border-slate-200 p-1.5 text-slate-600 hover:bg-red-50 hover:text-red-600"
                    aria-label={`Delete ${item.name}`}
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>

              <div className="flex items-center justify-between text-xs text-slate-400">
                <span className="font-mono">{item.id.slice(0, 8)}</span>
                <span>Updated {formatTimestamp(item.updatedAt)}</span>
              </div>
            </div>
          );
        })}
      </div>
    </>
  );
}
