import React, { useState } from 'react';
import { ChevronLeft, ChevronRight, Clock, Calendar as CalIcon } from 'lucide-react';
import { sound } from '../../utils/audio';

interface CalendarWidgetProps {
  isOpen: boolean;
  onClose: () => void;
}

export const CalendarWidget: React.FC<CalendarWidgetProps> = ({ isOpen, onClose }) => {
  const [currentDate, setCurrentDate] = useState(new Date());

  if (!isOpen) return null;

  const year = currentDate.getFullYear();
  const month = currentDate.getMonth();

  const monthNames = [
    'January', 'February', 'March', 'April', 'May', 'June',
    'July', 'August', 'September', 'October', 'November', 'December'
  ];

  const daysOfWeek = ['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa'];

  const firstDayIndex = new Date(year, month, 1).getDay();
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const prevMonthDays = new Date(year, month, 0).getDate();

  const handlePrevMonth = () => {
    sound.playClick();
    setCurrentDate(new Date(year, month - 1, 1));
  };

  const handleNextMonth = () => {
    sound.playClick();
    setCurrentDate(new Date(year, month + 1, 1));
  };

  const today = new Date();
  const isCurrentMonth = today.getFullYear() === year && today.getMonth() === month;

  return (
    <div
      onClick={onClose}
      className="fixed inset-0 z-40 bg-black/20 select-none"
    >
      <div
        onClick={e => e.stopPropagation()}
        className="absolute bottom-12 right-2 w-80 bg-[#1e1e22] border border-white/[0.1] rounded-2xl shadow-[0_20px_50px_rgba(0,0,0,0.75)] p-4 flex flex-col gap-3 animate-in fade-in duration-150"
      >
        {/* Clock Banner */}
        <div className="flex items-center justify-between pb-3 border-b border-white/[0.07]">
          <div>
            <div className="text-2xl font-semibold font-sans text-zinc-100">
              {today.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' })}
            </div>
            <div className="text-xs text-zinc-400 mt-0.5">
              {today.toLocaleDateString(undefined, { weekday: 'long', month: 'short', day: 'numeric', year: 'numeric' })}
            </div>
          </div>
          <div className="p-2 rounded-xl bg-[#27272c] border border-white/[0.06] text-[#7eb3ed]">
            <Clock size={20} />
          </div>
        </div>

        {/* Month Navigation */}
        <div className="flex items-center justify-between">
          <span className="text-sm font-semibold text-zinc-200">
            {monthNames[month]} {year}
          </span>
          <div className="flex items-center gap-1">
            <button
              onClick={handlePrevMonth}
              className="p-1 rounded-lg hover:bg-white/[0.08] text-zinc-400 hover:text-white"
            >
              <ChevronLeft size={16} />
            </button>
            <button
              onClick={handleNextMonth}
              className="p-1 rounded-lg hover:bg-white/[0.08] text-zinc-400 hover:text-white"
            >
              <ChevronRight size={16} />
            </button>
          </div>
        </div>

        {/* Calendar Grid */}
        <div className="grid grid-cols-7 gap-1 text-center text-xs">
          {daysOfWeek.map(d => (
            <span key={d} className="text-zinc-500 font-semibold py-1">
              {d}
            </span>
          ))}

          {Array.from({ length: firstDayIndex }).map((_, i) => (
            <div
              key={`prev-${i}`}
              className="py-1.5 text-zinc-600 rounded-lg text-[11px]"
            >
              {prevMonthDays - firstDayIndex + i + 1}
            </div>
          ))}

          {Array.from({ length: daysInMonth }).map((_, i) => {
            const dayNum = i + 1;
            const isToday = isCurrentMonth && today.getDate() === dayNum;
            return (
              <div
                key={`cur-${dayNum}`}
                className={`py-1.5 text-xs rounded-lg transition-colors cursor-default ${
                  isToday
                    ? 'bg-[#649bd4] text-zinc-950 font-bold'
                    : 'text-zinc-200 hover:bg-white/[0.06]'
                }`}
              >
                {dayNum}
              </div>
            );
          })}
        </div>

        <div className="mt-1 pt-2.5 border-t border-white/[0.07] flex items-center justify-between text-[11px] text-zinc-400">
          <span className="flex items-center gap-1.5 text-zinc-300 font-medium">
            <CalIcon size={12} className="text-[#7eb3ed]" />
            Arch Linux aarch64
          </span>
          <span className="font-mono text-zinc-500">UTC-08 / Rolling</span>
        </div>
      </div>
    </div>
  );
};
