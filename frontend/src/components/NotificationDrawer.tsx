import { Bell, Check, CheckCheck, X } from 'lucide-react';
import type { NotificationItem } from '../types/weather';

interface NotificationDrawerProps {
  open: boolean;
  notifications: NotificationItem[];
  onClose: () => void;
  onMarkRead: (id: number) => void;
  onMarkAllRead: () => void;
}

export function NotificationDrawer({
  open,
  notifications,
  onClose,
  onMarkRead,
  onMarkAllRead,
}: NotificationDrawerProps) {
  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-slate-950/65 backdrop-blur-sm">
      <div className="flex h-full w-full max-w-md flex-col border-l border-slate-800 bg-slate-900 shadow-2xl">
        <div className="flex items-center justify-between border-b border-slate-800 px-6 py-4">
          <div className="flex items-center gap-2.5">
            <Bell className="h-5 w-5 text-sky-400" />
            <h2 className="text-base font-bold text-white">Notifikasi Cuaca</h2>
          </div>
          <div className="flex items-center gap-2">
            {notifications.some((n) => !n.is_read) && (
              <button
                type="button"
                onClick={onMarkAllRead}
                className="inline-flex items-center gap-1 rounded-lg border border-slate-700 px-2.5 py-1 text-xs text-slate-300 transition hover:bg-slate-800"
              >
                <CheckCheck className="h-3.5 w-3.5 text-emerald-400" />
                Tandai semua
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              aria-label="Tutup notifikasi"
              className="rounded-lg p-1.5 text-slate-400 transition hover:bg-slate-800 hover:text-white"
            >
              <X className="h-5 w-5" />
            </button>
          </div>
        </div>

        <div className="flex-1 space-y-3 overflow-y-auto p-5">
          {notifications.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-slate-800 p-8 text-center">
              <p className="text-sm font-medium text-slate-300">Belum ada notifikasi</p>
              <p className="mt-1 text-xs text-slate-500">
                Subscribe lokasi cuaca lalu klik Refresh Cuaca untuk memicu event{' '}
                <code className="font-mono text-sky-400">weather.updated</code>.
              </p>
            </div>
          ) : (
            notifications.map((item) => (
              <div
                key={item.id}
                className={`rounded-2xl border p-4 transition ${
                  item.is_read
                    ? 'border-slate-800/80 bg-slate-950/40 text-slate-400'
                    : 'border-sky-500/35 bg-sky-500/10 text-slate-100'
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <p className="text-sm font-semibold">{item.title}</p>
                  {!item.is_read && (
                    <button
                      type="button"
                      onClick={() => onMarkRead(item.id)}
                      title="Tandai sudah dibaca"
                      className="rounded-lg p-1 text-sky-400 transition hover:bg-sky-500/20"
                    >
                      <Check className="h-4 w-4" />
                    </button>
                  )}
                </div>
                <p className="mt-1 text-xs leading-relaxed">{item.message}</p>
                <p className="mt-2 font-mono text-[11px] text-slate-500">
                  {new Date(item.created_at).toLocaleString('id-ID')}
                </p>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
