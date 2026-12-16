import React from 'react';
import { Bell, BellOff, Trash2, CheckCircle2, AlertTriangle, Info, XCircle } from 'lucide-react';
import { SystemNotification } from '../../types/system';
import { sound } from '../../utils/audio';

interface NotificationCenterProps {
  isOpen: boolean;
  onClose: () => void;
  notifications: SystemNotification[];
  onClearAll: () => void;
  onDismiss: (id: string) => void;
}

export const NotificationCenter: React.FC<NotificationCenterProps> = ({
  isOpen,
  onClose,
  notifications,
  onClearAll,
  onDismiss,
}) => {
  if (!isOpen) return null;

  const getIcon = (type: string) => {
    switch (type) {
      case 'success':
        return <CheckCircle2 size={16} className="text-emerald-400" />;
      case 'warning':
        return <AlertTriangle size={16} className="text-amber-300" />;
      case 'error':
        return <XCircle size={16} className="text-rose-400" />;
      default:
        return <Info size={16} className="text-[#7eb3ed]" />;
    }
  };

  return (
    <div onClick={onClose} className="fixed inset-0 z-40 bg-black/20 select-none">
      <div
        onClick={e => e.stopPropagation()}
        className="absolute bottom-12 right-12 w-84 max-h-[460px] bg-[#1e1e22] border border-white/[0.1] rounded-2xl shadow-[0_20px_50px_rgba(0,0,0,0.75)] p-4 flex flex-col gap-3 animate-in fade-in duration-150"
      >
        <div className="flex items-center justify-between pb-2 border-b border-white/[0.07]">
          <div className="flex items-center gap-2">
            <Bell size={16} className="text-[#7eb3ed]" />
            <span className="text-xs font-semibold text-zinc-200">System Notifications</span>
            <span className="text-[10px] px-1.5 py-0.5 rounded-full bg-white/[0.08] text-zinc-300 font-mono">
              {notifications.length}
            </span>
          </div>

          {notifications.length > 0 && (
            <button
              onClick={() => {
                sound.playClick();
                onClearAll();
              }}
              title="Clear all notifications"
              className="p-1 rounded-lg hover:bg-white/[0.08] text-zinc-400 hover:text-rose-400 transition-colors"
            >
              <Trash2 size={14} />
            </button>
          )}
        </div>

        <div className="flex-1 overflow-y-auto flex flex-col gap-2 max-h-[360px]">
          {notifications.length === 0 ? (
            <div className="py-8 flex flex-col items-center justify-center text-center text-zinc-500">
              <BellOff size={28} className="mb-2 opacity-40 text-zinc-400" />
              <p className="text-xs">No new notifications</p>
              <p className="text-[11px] text-zinc-600 mt-0.5">Arch Linux ARM system is running smoothly</p>
            </div>
          ) : (
            notifications.map(notif => (
              <div
                key={notif.id}
                className="p-2.5 rounded-xl bg-[#25252b] border border-white/[0.06] hover:border-white/[0.12] flex items-start gap-2.5 transition-colors group"
              >
                <div className="mt-0.5 shrink-0">{getIcon(notif.type)}</div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center justify-between gap-1">
                    <span className="text-xs font-semibold text-zinc-200 truncate">{notif.title}</span>
                    <span className="text-[10px] text-zinc-500 font-mono shrink-0">{notif.timestamp}</span>
                  </div>
                  <p className="text-[11px] text-zinc-400 mt-0.5 leading-snug">{notif.message}</p>
                </div>
                <button
                  onClick={() => onDismiss(notif.id)}
                  className="opacity-0 group-hover:opacity-100 text-zinc-500 hover:text-zinc-200 transition-opacity p-0.5"
                >
                  &times;
                </button>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
};
