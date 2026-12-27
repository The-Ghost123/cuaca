import { AnimatePresence, motion } from 'motion/react';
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
  return (
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-50 flex justify-end bg-sky-950/30 backdrop-blur-sm"
        >
          <motion.div
            initial={{ x: '100%' }}
            animate={{ x: 0 }}
            exit={{ x: '100%' }}
            transition={{ type: 'spring', stiffness: 320, damping: 32 }}
            className="flex h-full w-full max-w-md flex-col border-l border-sky-200 bg-white shadow-2xl"
          >
            <div className="flex items-center justify-between border-b border-sky-100 bg-sky-50/70 px-6 py-4">
              <div className="flex items-center gap-2.5">
                <Bell className="h-5 w-5 text-sky-600" />
                <h2 className="text-base font-bold text-slate-900">Notifikasi Cuaca</h2>
              </div>
              <div className="flex items-center gap-2">
                {notifications.some((n) => !n.is_read) && (
                  <button
                    type="button"
                    onClick={onMarkAllRead}
                    className="inline-flex items-center gap-1 rounded-lg border border-sky-200 bg-white px-2.5 py-1 text-xs font-medium text-slate-700 transition hover:bg-sky-50"
                  >
                    <CheckCheck className="h-3.5 w-3.5 text-emerald-600" />
                    Tandai semua
                  </button>
                )}
                <button
                  type="button"
                  onClick={onClose}
                  aria-label="Tutup notifikasi"
                  className="rounded-lg p-1.5 text-slate-400 transition hover:bg-sky-100 hover:text-slate-700"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>
            </div>

            <div className="flex-1 space-y-3 overflow-y-auto p-5">
              {notifications.length === 0 ? (
                <div className="rounded-2xl border border-dashed border-sky-200 bg-sky-50/50 p-8 text-center">
                  <p className="text-sm font-semibold text-slate-700">Belum ada notifikasi</p>
                  <p className="mt-1 text-xs text-slate-500">
                    Subscribe lokasi cuaca lalu klik Refresh Cuaca untuk memicu event{' '}
                    <code className="font-mono text-sky-700">weather.updated</code>.
                  </p>
                </div>
              ) : (
                notifications.map((item) => (
                  <motion.div
                    layout
                    key={item.id}
                    className={`rounded-2xl border p-4 transition ${
                      item.is_read
                        ? 'border-slate-200 bg-slate-50/70 text-slate-500'
                        : 'border-sky-300 bg-sky-50/90 text-slate-800 shadow-sm'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <p className="text-sm font-semibold">{item.title}</p>
                      {!item.is_read && (
                        <button
                          type="button"
                          onClick={() => onMarkRead(item.id)}
                          title="Tandai sudah dibaca"
                          className="rounded-lg p-1 text-sky-600 transition hover:bg-sky-100"
                        >
                          <Check className="h-4 w-4" />
                        </button>
                      )}
                    </div>
                    <p className="mt-1 text-xs leading-relaxed">{item.message}</p>
                    <p className="mt-2 font-mono text-[11px] text-slate-400">
                      {new Date(item.created_at).toLocaleString('id-ID')}
                    </p>
                  </motion.div>
                ))
              )}
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
