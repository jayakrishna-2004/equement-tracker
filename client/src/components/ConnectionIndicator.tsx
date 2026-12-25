export type ConnectionStatus = 'connecting' | 'connected' | 'reconnecting' | 'disconnected';

const STATUS_META: Record<ConnectionStatus, { label: string; dot: string; text: string; bg: string }> = {
  connected: {
    label: 'Live',
    dot: 'bg-emerald-400 animate-pulse',
    text: 'text-emerald-200',
    bg: 'bg-emerald-500/15 ring-emerald-400/30',
  },
  connecting: {
    label: 'Connecting...',
    dot: 'bg-amber-400 animate-pulse',
    text: 'text-amber-200',
    bg: 'bg-amber-500/15 ring-amber-400/30',
  },
  reconnecting: {
    label: 'Reconnecting...',
    dot: 'bg-amber-400 animate-pulse',
    text: 'text-amber-200',
    bg: 'bg-amber-500/15 ring-amber-400/30',
  },
  disconnected: {
    label: 'Offline',
    dot: 'bg-red-400',
    text: 'text-red-200',
    bg: 'bg-red-500/15 ring-red-400/30',
  },
};

interface ConnectionIndicatorProps {
  status: ConnectionStatus;
}

export function ConnectionIndicator({ status }: ConnectionIndicatorProps) {
  const meta = STATUS_META[status];

  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-medium ring-1 ring-inset ${meta.bg} ${meta.text}`}
      title={`Real-time updates: ${meta.label}`}
    >
      <span className={`h-2 w-2 rounded-full ${meta.dot}`} aria-hidden="true" />
      {meta.label}
    </span>
  );
}
