import { useCallback, useEffect, useMemo, useState } from 'react';
import { Anchor, LogOut, Plus, RefreshCw, Search, X } from 'lucide-react';
import {
  createEquipment,
  deleteEquipment,
  fetchEquipment,
  updateEquipment,
} from '../api/equipment';
import { ConnectionIndicator } from '../components/ConnectionIndicator';
import { DeleteConfirmModal } from '../components/DeleteConfirmModal';
import { EquipmentModal } from '../components/EquipmentModal';
import { EquipmentTable } from '../components/EquipmentTable';
import { useAuth } from '../hooks/useAuth';
import { useEquipmentSocket } from '../hooks/useEquipmentSocket';
import {
  EQUIPMENT_STATUSES,
  STATUS_LABELS,
  type Equipment,
  type EquipmentInput,
  type EquipmentStatus,
} from '../types/equipment';

type StatusFilter = EquipmentStatus | 'ALL';

export function DashboardPage() {
  const { token, user, logout } = useAuth();
  const [items, setItems] = useState<Equipment[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('ALL');
  const [updatingId, setUpdatingId] = useState<string | null>(null);
  const [toast, setToast] = useState<{ type: 'success' | 'error'; message: string } | null>(null);

  const [modalOpen, setModalOpen] = useState(false);
  const [modalMode, setModalMode] = useState<'create' | 'edit'>('create');
  const [editingItem, setEditingItem] = useState<Equipment | null>(null);
  const [deletingItem, setDeletingItem] = useState<Equipment | null>(null);

  const showToast = useCallback((type: 'success' | 'error', message: string) => {
    setToast({ type, message });
  }, []);

  useEffect(() => {
    if (!toast) return;
    const timer = window.setTimeout(() => setToast(null), 3500);
    return () => window.clearTimeout(timer);
  }, [toast]);

  const loadEquipment = useCallback(async (showSpinner = true) => {
    if (showSpinner) setIsLoading(true);
    setError(null);
    try {
      const data = await fetchEquipment();
      setItems(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load equipment list.');
    } finally {
      if (showSpinner) setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadEquipment(true);
  }, [loadEquipment]);

  const handleSocketCreated = useCallback((created: Equipment) => {
    setItems((prev) => [created, ...prev.filter((item) => item.id !== created.id)]);
  }, []);

  const handleSocketUpdated = useCallback((updated: Equipment) => {
    setItems((prev) => {
      const exists = prev.some((item) => item.id === updated.id);
      if (!exists) return [updated, ...prev];
      return prev.map((item) => (item.id === updated.id ? updated : item));
    });
  }, []);

  const handleSocketDeleted = useCallback((id: string) => {
    setItems((prev) => prev.filter((item) => item.id !== id));
  }, []);

  const handleSocketReconnect = useCallback(() => {
    void loadEquipment(false);
  }, [loadEquipment]);

  const connectionStatus = useEquipmentSocket({
    token,
    onCreated: handleSocketCreated,
    onUpdated: handleSocketUpdated,
    onDeleted: handleSocketDeleted,
    onReconnect: handleSocketReconnect,
    onUnauthorized: logout,
  });

  const filteredItems = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();
    return items.filter((item) => {
      const matchesStatus = statusFilter === 'ALL' || item.status === statusFilter;
      const matchesQuery =
        !query ||
        item.name.toLowerCase().includes(query) ||
        item.type.toLowerCase().includes(query);
      return matchesStatus && matchesQuery;
    });
  }, [items, searchQuery, statusFilter]);

  const counts = useMemo(() => {
    return items.reduce(
      (acc, item) => {
        acc.total += 1;
        acc[item.status] += 1;
        return acc;
      },
      {
        total: 0,
        AVAILABLE: 0,
        IN_USE: 0,
        MAINTENANCE: 0,
        RETIRED: 0,
      },
    );
  }, [items]);

  const handleOpenCreate = () => {
    setModalMode('create');
    setEditingItem(null);
    setModalOpen(true);
  };

  const handleOpenEdit = (item: Equipment) => {
    setModalMode('edit');
    setEditingItem(item);
    setModalOpen(true);
  };

  const handleModalSubmit = async (input: EquipmentInput) => {
    if (modalMode === 'create') {
      const created = await createEquipment(input);
      setItems((prev) => [created, ...prev.filter((item) => item.id !== created.id)]);
      showToast('success', `Added "${created.name}".`);
    } else if (editingItem) {
      const updated = await updateEquipment(editingItem.id, input);
      setItems((prev) => prev.map((item) => (item.id === updated.id ? updated : item)));
      showToast('success', `Updated "${updated.name}".`);
    }
  };

  const handleQuickStatusChange = async (item: Equipment, status: EquipmentStatus) => {
    if (item.status === status) return;
    setUpdatingId(item.id);
    try {
      const updated = await updateEquipment(item.id, {
        name: item.name,
        type: item.type,
        status,
      });
      setItems((prev) => prev.map((row) => (row.id === updated.id ? updated : row)));
      showToast('success', `${updated.name} set to ${STATUS_LABELS[updated.status]}.`);
    } catch (err) {
      showToast('error', err instanceof Error ? err.message : 'Failed to update status.');
    } finally {
      setUpdatingId(null);
    }
  };

  const handleDeleteConfirm = async (id: string) => {
    const target = items.find((item) => item.id === id);
    await deleteEquipment(id);
    setItems((prev) => prev.filter((item) => item.id !== id));
    showToast('success', `Deleted "${target?.name ?? 'equipment'}".`);
  };

  const hasActiveFilters = searchQuery.trim() !== '' || statusFilter !== 'ALL';

  return (
    <div className="min-h-screen bg-slate-50">
      <header className="border-b border-slate-200 bg-slate-900 text-white">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-4 px-4 py-4 sm:px-6 lg:px-8">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-cyan-500/20 text-cyan-300 ring-1 ring-cyan-400/30">
              <Anchor className="h-5 w-5" />
            </div>
            <div>
              <h1 className="text-lg font-semibold tracking-tight">ROV Equipment Tracker</h1>
              <p className="text-xs text-slate-400">Subsea fleet readiness & status console</p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <ConnectionIndicator status={connectionStatus} />
            <button
              type="button"
              onClick={handleOpenCreate}
              className="inline-flex items-center gap-1.5 rounded-lg bg-cyan-600 px-3.5 py-2 text-sm font-medium text-white shadow-sm transition hover:bg-cyan-500"
            >
              <Plus className="h-4 w-4" />
              Add Equipment
            </button>
            <div className="flex items-center gap-2 border-l border-slate-700 pl-3">
              <span className="hidden text-xs text-slate-300 sm:inline">{user?.username}</span>
              <button
                type="button"
                onClick={logout}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700 bg-slate-800 px-3 py-1.5 text-xs font-medium text-slate-200 transition hover:bg-slate-700"
                title="Sign out"
              >
                <LogOut className="h-3.5 w-3.5" />
                Sign Out
              </button>
            </div>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-7xl space-y-6 px-4 py-6 sm:px-6 lg:px-8">
        {toast && (
          <div
            role="status"
            className={`flex items-center justify-between rounded-lg border px-4 py-3 text-sm shadow-sm ${
              toast.type === 'success'
                ? 'border-emerald-200 bg-emerald-50 text-emerald-800'
                : 'border-red-200 bg-red-50 text-red-800'
            }`}
          >
            <span>{toast.message}</span>
            <button
              type="button"
              onClick={() => setToast(null)}
              className="rounded p-0.5 opacity-70 transition hover:opacity-100"
              aria-label="Dismiss notification"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        )}

        {/* Fleet Summary Cards */}
        <section className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
          <SummaryCard label="Total Assets" value={counts.total} accent="text-slate-900" />
          <SummaryCard label="Available" value={counts.AVAILABLE} accent="text-emerald-700" />
          <SummaryCard label="In Use" value={counts.IN_USE} accent="text-sky-700" />
          <SummaryCard label="Maintenance" value={counts.MAINTENANCE} accent="text-amber-700" />
          <SummaryCard label="Retired" value={counts.RETIRED} accent="text-slate-500" />
        </section>

        {/* Main Panel */}
        <section className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
          <div className="flex flex-col gap-3 border-b border-slate-200 px-4 py-4 sm:flex-row sm:items-center sm:justify-between sm:px-6">
            <div className="relative flex-1 sm:max-w-sm">
              <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search by name or type..."
                className="w-full rounded-lg border border-slate-300 bg-white py-2 pr-3 pl-9 text-sm text-slate-900 placeholder:text-slate-400 focus:border-cyan-600 focus:ring-2 focus:ring-cyan-600/20 focus:outline-none"
              />
            </div>

            <div className="flex items-center gap-2.5">
              <select
                aria-label="Filter by status"
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value as StatusFilter)}
                className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-700 focus:border-cyan-600 focus:ring-2 focus:ring-cyan-600/20 focus:outline-none"
              >
                <option value="ALL">All Statuses</option>
                {EQUIPMENT_STATUSES.map((status) => (
                  <option key={status} value={status}>
                    {STATUS_LABELS[status]}
                  </option>
                ))}
              </select>

              <button
                type="button"
                onClick={() => void loadEquipment(true)}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm font-medium text-slate-700 transition hover:bg-slate-50"
                title="Refresh list"
              >
                <RefreshCw className={`h-4 w-4 ${isLoading ? 'animate-spin' : ''}`} />
                <span className="hidden sm:inline">Refresh</span>
              </button>
            </div>
          </div>

          {isLoading ? (
            <div className="space-y-3 p-6">
              {[...Array(4)].map((_, idx) => (
                <div key={idx} className="h-12 animate-pulse rounded-lg bg-slate-100" />
              ))}
            </div>
          ) : error ? (
            <div className="flex flex-col items-center justify-center gap-3 px-6 py-14 text-center">
              <p className="text-sm font-medium text-red-700">{error}</p>
              <button
                type="button"
                onClick={() => void loadEquipment(true)}
                className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 transition hover:bg-slate-50"
              >
                Try Again
              </button>
            </div>
          ) : filteredItems.length === 0 ? (
            <div className="flex flex-col items-center justify-center gap-3 px-6 py-14 text-center">
              <p className="text-sm font-medium text-slate-700">
                {hasActiveFilters
                  ? 'No equipment matches your search or filter.'
                  : 'No equipment tracked yet.'}
              </p>
              <p className="max-w-sm text-xs text-slate-500">
                {hasActiveFilters
                  ? 'Try adjusting your search query or clearing the status filter.'
                  : 'Add your first ROV, sonar unit, or subsea support system to begin tracking.'}
              </p>
              {hasActiveFilters ? (
                <button
                  type="button"
                  onClick={() => {
                    setSearchQuery('');
                    setStatusFilter('ALL');
                  }}
                  className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 transition hover:bg-slate-50"
                >
                  Clear Filters
                </button>
              ) : (
                <button
                  type="button"
                  onClick={handleOpenCreate}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-cyan-700 px-4 py-2 text-sm font-medium text-white transition hover:bg-cyan-800"
                >
                  <Plus className="h-4 w-4" />
                  Add Equipment
                </button>
              )}
            </div>
          ) : (
            <EquipmentTable
              items={filteredItems}
              updatingId={updatingId}
              onQuickStatusChange={(item, status) => void handleQuickStatusChange(item, status)}
              onEdit={handleOpenEdit}
              onDelete={setDeletingItem}
            />
          )}
        </section>
      </main>

      <EquipmentModal
        isOpen={modalOpen}
        mode={modalMode}
        initialEquipment={editingItem}
        onClose={() => setModalOpen(false)}
        onSubmit={handleModalSubmit}
      />

      <DeleteConfirmModal
        equipment={deletingItem}
        onClose={() => setDeletingItem(null)}
        onConfirm={handleDeleteConfirm}
      />
    </div>
  );
}

interface SummaryCardProps {
  label: string;
  value: number;
  accent: string;
}

function SummaryCard({ label, value, accent }: SummaryCardProps) {
  return (
    <div className="rounded-xl border border-slate-200 bg-white px-4 py-3.5 shadow-sm">
      <div className="text-xs font-medium text-slate-500">{label}</div>
      <div className={`mt-1 text-2xl font-semibold tracking-tight ${accent}`}>{value}</div>
    </div>
  );
}
