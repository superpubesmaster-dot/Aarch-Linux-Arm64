import React from 'react';
import { Lock, RotateCcw, Power } from 'lucide-react';
import { sound } from '../../utils/audio';

interface PowerDialogProps {
  isOpen: boolean;
  onClose: () => void;
  onConfirm: (action: 'lock' | 'reboot' | 'poweroff' | 'reset') => void;
}

export const PowerDialog: React.FC<PowerDialogProps> = ({ isOpen, onClose, onConfirm }) => {
  if (!isOpen) return null;

  return (
    <div
      onClick={onClose}
      className="fixed inset-0 z-50 bg-black/55 backdrop-blur-sm flex items-center justify-center select-none"
    >
      <div
        onClick={e => e.stopPropagation()}
        className="w-[420px] bg-[#1e1e22] border border-white/[0.1] rounded-2xl p-6 shadow-[0_24px_60px_rgba(0,0,0,0.8)] flex flex-col gap-5 animate-in zoom-in-95 duration-150"
      >
        <div className="flex flex-col items-center text-center">
          <div className="w-14 h-14 rounded-2xl bg-[#27272c] border border-white/[0.08] flex items-center justify-center text-[#7eb3ed] mb-3">
            <Power size={24} />
          </div>
          <h2 className="text-lg font-semibold text-zinc-100 tracking-wide">Leave Arch Linux ARM</h2>
          <p className="text-xs text-zinc-400 mt-1">
            Choose what you would like to do with this aarch64 session.
          </p>
        </div>

        <div className="grid grid-cols-3 gap-3">
          <button
            onClick={() => {
              sound.playClick();
              onConfirm('lock');
            }}
            className="flex flex-col items-center gap-2 p-3.5 rounded-xl bg-[#25252b] border border-white/[0.06] hover:border-white/[0.15] hover:bg-[#2d2d34] transition-colors text-zinc-300 hover:text-white group"
          >
            <div className="p-2.5 rounded-xl bg-[#1b1b1f] text-zinc-300 group-hover:text-[#7eb3ed] transition-colors">
              <Lock size={20} />
            </div>
            <span className="text-xs font-medium">Lock</span>
          </button>

          <button
            onClick={() => {
              sound.playClick();
              onConfirm('reboot');
            }}
            className="flex flex-col items-center gap-2 p-3.5 rounded-xl bg-[#25252b] border border-white/[0.06] hover:border-white/[0.15] hover:bg-[#2d2d34] transition-colors text-zinc-300 hover:text-white group"
          >
            <div className="p-2.5 rounded-xl bg-[#1b1b1f] text-zinc-300 group-hover:text-amber-300 transition-colors">
              <RotateCcw size={20} />
            </div>
            <span className="text-xs font-medium">Restart</span>
          </button>

          <button
            onClick={() => {
              sound.playClick();
              onConfirm('poweroff');
            }}
            className="flex flex-col items-center gap-2 p-3.5 rounded-xl bg-[#25252b] border border-white/[0.06] hover:border-red-500/30 hover:bg-[#2d2d34] transition-colors text-zinc-300 hover:text-white group"
          >
            <div className="p-2.5 rounded-xl bg-[#1b1b1f] text-zinc-300 group-hover:text-red-400 transition-colors">
              <Power size={20} />
            </div>
            <span className="text-xs font-medium">Shut Down</span>
          </button>
        </div>

        <div className="flex items-center justify-between pt-2 border-t border-white/[0.07] text-xs">
          <button
            onClick={() => {
              sound.playClick();
              onConfirm('reset');
            }}
            className="text-zinc-500 hover:text-amber-300 text-[11px] underline transition-colors"
          >
            Reset to fresh Arch install
          </button>
          <button
            onClick={() => {
              sound.playClick();
              onClose();
            }}
            className="px-4 py-2 rounded-xl bg-[#2a2a30] hover:bg-[#34343c] text-zinc-200 font-medium transition-colors"
          >
            Cancel
          </button>
        </div>
      </div>
    </div>
  );
};
