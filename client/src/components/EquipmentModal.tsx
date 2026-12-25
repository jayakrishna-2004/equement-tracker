import { useEffect, useState, type FormEvent } from 'react';
import { X } from 'lucide-react';
import {
  EQUIPMENT_STATUSES,
  STATUS_LABELS,
  type Equipment,
  type EquipmentInput,
  type EquipmentStatus,
} from '../types/equipment';

interface EquipmentModalProps {
  isOpen: boolean;
  mode: 'create' | 'edit';
  initialEquipment?: Equipment | null;
  onClose: () => void;
  onSubmit: (input: EquipmentInput) => Promise<void>;
}

export function EquipmentModal({
  isOpen,
  mode,
  initialEquipment,
  onClose,
  onSubmit,
}: EquipmentModalProps) {
  const [name, setName] = useState('');
  const [type, setType] = useState('');
  const [status, setStatus] = useState<EquipmentStatus>('AVAILABLE');
  const [fieldError, setFieldError] = useState<string | null>(null);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    if (!isOpen) return;

    if (mode === 'edit' && initialEquipment) {
      setName(initialEquipment.name);
      setType(initialEquipment.type);
      setStatus(initialEquipment.status);
    } else {
      setName('');
      setType('');
      setStatus('AVAILABLE');
    }
    setFieldError(null);
    setSubmitError(null);
    setIsSubmitting(false);
  }, [isOpen, mode, initialEquipment]);

  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && !isSubmitting) {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, isSubmitting, onClose]);

  if (!isOpen) return null;

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    const trimmedName = name.trim();
    const trimmedType = type.trim();

    if (!trimmedName || !trimmedType) {
      setFieldError('Both equipment name and type are required.');
      return;
    }
    if (trimmedName.length > 120 || trimmedType.length > 120) {
      setFieldError('Name and type must be 120 characters or fewer.');
      return;
    }

    setFieldError(null);
    setSubmitError(null);
    setIsSubmitting(true);

    try {
      await onSubmit({
        name: trimmedName,
        type: trimmedType,
        status,
      });
      onClose();
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Unable to save equipment.';
      setSubmitError(message);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-[1px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="equipment-modal-title"
      onClick={() => {
        if (!isSubmitting) onClose();
      }}
    >
      <div
        className="w-full max-w-md rounded-xl border border-slate-200 bg-white shadow-xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-slate-200 px-6 py-4">
          <h2 id="equipment-modal-title" className="text-lg font-semibold text-slate-900">
            {mode === 'create' ? 'Add Equipment' : 'Edit Equipment'}
          </h2>
          <button
            type="button"
            onClick={onClose}
            disabled={isSubmitting}
            className="rounded-lg p-1.5 text-slate-400 transition hover:bg-slate-100 hover:text-slate-600 disabled:opacity-50"
            aria-label="Close modal"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4 px-6 py-5">
          {(fieldError || submitError) && (
            <div className="rounded-lg border border-red-200 bg-red-50 px-3 py-2.5 text-sm text-red-700">
              {fieldError ?? submitError}
            </div>
          )}

          <div>
            <label htmlFor="equipment-name" className="block text-sm font-medium text-slate-700">
              Name
            </label>
            <input
              id="equipment-name"
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g., Triton-02"
              maxLength={120}
              autoFocus
              disabled={isSubmitting}
              className="mt-1.5 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-cyan-600 focus:ring-2 focus:ring-cyan-600/20 focus:outline-none disabled:bg-slate-50"
            />
          </div>

          <div>
            <label htmlFor="equipment-type" className="block text-sm font-medium text-slate-700">
              Type
            </label>
            <input
              id="equipment-type"
              type="text"
              value={type}
              onChange={(e) => setType(e.target.value)}
              placeholder="e.g., Work-Class ROV, Sonar, Manipulator Arm"
              maxLength={120}
              disabled={isSubmitting}
              className="mt-1.5 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-cyan-600 focus:ring-2 focus:ring-cyan-600/20 focus:outline-none disabled:bg-slate-50"
            />
          </div>

          <div>
            <label htmlFor="equipment-status" className="block text-sm font-medium text-slate-700">
              Status
            </label>
            <select
              id="equipment-status"
              value={status}
              onChange={(e) => setStatus(e.target.value as EquipmentStatus)}
              disabled={isSubmitting}
              className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-cyan-600 focus:ring-2 focus:ring-cyan-600/20 focus:outline-none disabled:bg-slate-50"
            >
              {EQUIPMENT_STATUSES.map((value) => (
                <option key={value} value={value}>
                  {STATUS_LABELS[value]}
                </option>
              ))}
            </select>
          </div>

          <div className="flex items-center justify-end gap-2.5 pt-2">
            <button
              type="button"
              onClick={onClose}
              disabled={isSubmitting}
              className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 transition hover:bg-slate-50 disabled:opacity-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isSubmitting}
              className="rounded-lg bg-cyan-700 px-4 py-2 text-sm font-medium text-white transition hover:bg-cyan-800 disabled:opacity-60"
            >
              {isSubmitting
                ? mode === 'create'
                  ? 'Adding...'
                  : 'Saving...'
                : mode === 'create'
                  ? 'Add Equipment'
                  : 'Save Changes'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
