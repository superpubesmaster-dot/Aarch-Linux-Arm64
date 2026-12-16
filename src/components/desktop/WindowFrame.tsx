import React, { useState, useRef, useEffect } from 'react';
import { Minus, Square, X, Copy, Move } from 'lucide-react';
import { DesktopWindow } from '../../types/system';
import { ArchLogo } from './ArchIcons';
import { sound } from '../../utils/audio';
import {
  clampDraggedWindowPosition,
  DESKTOP_PANEL_HEIGHT,
  MIN_WINDOW_HEIGHT,
  MIN_WINDOW_WIDTH,
} from '../../utils/windowLayout';

interface WindowFrameProps {
  window: DesktopWindow;
  isActive: boolean;
  onFocus: () => void;
  onClose: () => void;
  onMinimize: () => void;
  onMaximize: () => void;
  onUpdatePosition: (id: string, x: number, y: number, width: number, height: number) => void;
  onRestoreAndMove: (id: string, x: number, y: number, width: number, height: number) => void;
  children: React.ReactNode;
}

type DragSession = {
  pointerId: number;
  startClientX: number;
  startClientY: number;
  originX: number;
  originY: number;
  wasMaximized: boolean;
  unmaximizedYet: boolean;
  moved: boolean;
  fromFrameRail: boolean;
};

type ResizeSession = {
  pointerId: number;
  dir: string;
  startX: number;
  startY: number;
  startW: number;
  startH: number;
  posX: number;
  posY: number;
};

export const WindowFrame: React.FC<WindowFrameProps> = ({
  window: win,
  isActive,
  onFocus,
  onClose,
  onMinimize,
  onMaximize,
  onUpdatePosition,
  onRestoreAndMove,
  children,
}) => {
  const [dragSession, setDragSession] = useState<DragSession | null>(null);
  const [resizeSession, setResizeSession] = useState<ResizeSession | null>(null);
  const [isTapMoving, setIsTapMoving] = useState(false);

  const tapOriginRef = useRef<{ x: number; y: number }>({ x: win.x, y: win.y });
  const winRef = useRef(win);
  winRef.current = win;

  const startDragPointer = (e: React.PointerEvent, isTitlebar = true) => {
    if (e.button !== 0 && e.pointerType === 'mouse') return;
    if (isTapMoving) return;
    e.stopPropagation();
    onFocus();

    if (isTitlebar && !win.isMaximized && e.altKey) {
      activateTapToMove();
      return;
    }

    setDragSession({
      pointerId: e.pointerId,
      startClientX: e.clientX,
      startClientY: e.clientY,
      originX: win.x,
      originY: win.y,
      wasMaximized: win.isMaximized,
      unmaximizedYet: false,
      moved: false,
      fromFrameRail: !isTitlebar,
    });
    sound.playClick();
  };

  const activateTapToMove = () => {
    onFocus();
    if (win.isMaximized) {
      const restoredW = Math.min(win.width, Math.max(MIN_WINDOW_WIDTH, window.innerWidth - 24));
      const restoredH = Math.min(
        win.height,
        Math.max(MIN_WINDOW_HEIGHT, window.innerHeight - DESKTOP_PANEL_HEIGHT - 24)
      );
      const centeredX = Math.max(12, Math.round((window.innerWidth - restoredW) / 2));
      const centeredY = 16;
      tapOriginRef.current = { x: centeredX, y: centeredY };
      onRestoreAndMove(win.id, centeredX, centeredY, restoredW, restoredH);
    } else {
      tapOriginRef.current = { x: win.x, y: win.y };
    }
    setDragSession(null);
    setResizeSession(null);
    setIsTapMoving(true);
    sound.playClick();
  };

  const handleResizeStart = (e: React.PointerEvent, dir: string) => {
    if (win.isMaximized) return;
    if (e.button !== 0 && e.pointerType === 'mouse') return;
    e.stopPropagation();
    onFocus();
    setIsTapMoving(false);
    setResizeSession({
      pointerId: e.pointerId,
      dir,
      startX: e.clientX,
      startY: e.clientY,
      startW: win.width,
      startH: win.height,
      posX: win.x,
      posY: win.y,
    });
  };

  // Pointer drag + 8-way pointer resize effect (mouse, trackpad, touch, pen)
  useEffect(() => {
    if (!dragSession && !resizeSession) return;

    const handlePointerMove = (e: PointerEvent) => {
      const current = winRef.current;

      if (dragSession && e.pointerId === dragSession.pointerId) {
        const dx = e.clientX - dragSession.startClientX;
        const dy = e.clientY - dragSession.startClientY;
        const dist = Math.hypot(dx, dy);

        if (dragSession.wasMaximized && !dragSession.unmaximizedYet) {
          if (dist < 6) return;
          const clampedW = Math.min(current.width, Math.max(MIN_WINDOW_WIDTH, window.innerWidth - 24));
          const clampedH = Math.min(
            current.height,
            Math.max(MIN_WINDOW_HEIGHT, window.innerHeight - DESKTOP_PANEL_HEIGHT - 24)
          );
          const nextPos = clampDraggedWindowPosition(
            e.clientX - Math.round(clampedW / 2),
            e.clientY - 18,
            clampedW,
            clampedH,
            window.innerWidth,
            window.innerHeight
          );
          dragSession.originX = nextPos.x;
          dragSession.originY = nextPos.y;
          dragSession.startClientX = e.clientX;
          dragSession.startClientY = e.clientY;
          dragSession.unmaximizedYet = true;
          dragSession.moved = true;
          onRestoreAndMove(current.id, nextPos.x, nextPos.y, clampedW, clampedH);
          return;
        }

        if (dist > 3) {
          dragSession.moved = true;
        }
        const nextPos = clampDraggedWindowPosition(
          dragSession.originX + dx,
          dragSession.originY + dy,
          current.width,
          current.height,
          window.innerWidth,
          window.innerHeight
        );
        onUpdatePosition(current.id, nextPos.x, nextPos.y, current.width, current.height);
      } else if (resizeSession && e.pointerId === resizeSession.pointerId) {
        const { dir, startX, startY, startW, startH, posX, posY } = resizeSession;
        const dx = e.clientX - startX;
        const dy = e.clientY - startY;

        const maxViewportH = window.innerHeight - DESKTOP_PANEL_HEIGHT - 4;
        const maxViewportW = window.innerWidth - 4;

        let newW = startW;
        let newH = startH;
        let newX = posX;
        let newY = posY;

        if (dir.includes('e')) {
          const clampedMaxW = Math.max(MIN_WINDOW_WIDTH, maxViewportW - posX);
          newW = Math.max(MIN_WINDOW_WIDTH, Math.min(clampedMaxW, startW + dx));
        }
        if (dir.includes('s')) {
          const clampedMaxH = Math.max(MIN_WINDOW_HEIGHT, maxViewportH - posY);
          newH = Math.max(MIN_WINDOW_HEIGHT, Math.min(clampedMaxH, startH + dy));
        }
        if (dir.includes('w')) {
          const proposedW = startW - dx;
          const proposedX = posX + dx;
          if (proposedW >= MIN_WINDOW_WIDTH && proposedX >= 4) {
            newW = proposedW;
            newX = proposedX;
          } else if (proposedX < 4) {
            newX = 4;
            newW = Math.max(MIN_WINDOW_WIDTH, posX + startW - 4);
          }
        }
        if (dir.includes('n')) {
          const proposedH = startH - dy;
          const proposedY = posY + dy;
          if (proposedH >= MIN_WINDOW_HEIGHT && proposedY >= 4) {
            newH = proposedH;
            newY = proposedY;
          } else if (proposedY < 4) {
            newY = 4;
            newH = Math.max(MIN_WINDOW_HEIGHT, posY + startH - 4);
          }
        }

        onUpdatePosition(current.id, Math.round(newX), Math.round(newY), Math.round(newW), Math.round(newH));
      }
    };

    const handlePointerUp = (e: PointerEvent) => {
      if (dragSession && e.pointerId === dragSession.pointerId) {
        const shouldTapMove = dragSession.fromFrameRail && !dragSession.moved;
        setDragSession(null);
        if (shouldTapMove) {
          activateTapToMove();
        }
      }
      if (resizeSession && e.pointerId === resizeSession.pointerId) {
        setResizeSession(null);
      }
    };

    window.addEventListener('pointermove', handlePointerMove);
    window.addEventListener('pointerup', handlePointerUp);
    window.addEventListener('pointercancel', handlePointerUp);

    return () => {
      window.removeEventListener('pointermove', handlePointerMove);
      window.removeEventListener('pointerup', handlePointerUp);
      window.removeEventListener('pointercancel', handlePointerUp);
    };
  }, [dragSession, resizeSession, onUpdatePosition, onRestoreAndMove]);

  // Tap-to-Move mode: move pointer to relocate window, tap/click anywhere to place
  useEffect(() => {
    if (!isTapMoving) return;

    const placeAtClientPoint = (clientX: number, clientY: number) => {
      const current = winRef.current;
      const nextPos = clampDraggedWindowPosition(
        clientX - Math.round(current.width / 2),
        clientY - 18,
        current.width,
        current.height,
        window.innerWidth,
        window.innerHeight
      );
      onUpdatePosition(current.id, nextPos.x, nextPos.y, current.width, current.height);
    };

    const handleMove = (e: PointerEvent) => {
      placeAtClientPoint(e.clientX, e.clientY);
    };

    const handlePlaceTap = (e: PointerEvent) => {
      e.preventDefault();
      e.stopPropagation();
      placeAtClientPoint(e.clientX, e.clientY);
      setIsTapMoving(false);
      sound.playClick();
    };

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        const current = winRef.current;
        onUpdatePosition(
          current.id,
          tapOriginRef.current.x,
          tapOriginRef.current.y,
          current.width,
          current.height
        );
        setIsTapMoving(false);
      } else if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        setIsTapMoving(false);
      }
    };

    window.addEventListener('pointermove', handleMove);
    window.addEventListener('pointerdown', handlePlaceTap, true);
    window.addEventListener('keydown', handleKeyDown, true);

    return () => {
      window.removeEventListener('pointermove', handleMove);
      window.removeEventListener('pointerdown', handlePlaceTap, true);
      window.removeEventListener('keydown', handleKeyDown, true);
    };
  }, [isTapMoving, onUpdatePosition]);

  if (!win.isOpen || win.isMinimized) {
    return null;
  }

  const windowStyle: React.CSSProperties = win.isMaximized
    ? {
        position: 'fixed',
        left: 0,
        top: 0,
        width: '100vw',
        height: `calc(100vh - ${DESKTOP_PANEL_HEIGHT}px)`,
        zIndex: win.zIndex,
      }
    : {
        position: 'absolute',
        left: `${win.x}px`,
        top: `${win.y}px`,
        width: `${win.width}px`,
        height: `${win.height}px`,
        zIndex: win.zIndex,
      };

  return (
    <div
      style={windowStyle}
      data-window-id={win.id}
      data-app-id={win.appId}
      onPointerDown={onFocus}
      className={`flex flex-col rounded-xl overflow-hidden transition-shadow duration-150 select-none ${
        isTapMoving
          ? 'shadow-[0_24px_56px_rgba(0,0,0,0.82)] ring-2 ring-[#7eb3ed] cursor-move'
          : isActive
          ? 'shadow-[0_20px_50px_rgba(0,0,0,0.75)] ring-1 ring-white/15'
          : 'shadow-[0_10px_28px_rgba(0,0,0,0.5)] ring-1 ring-white/[0.06] opacity-95'
      } bg-[#18181b]`}
    >
      {/* Sleek Material Dark Titlebar (touch-none pointer drag + double-click maximize) */}
      <div
        onPointerDown={e => startDragPointer(e, true)}
        onDoubleClick={onMaximize}
        className={`h-9 px-3.5 flex items-center justify-between shrink-0 select-none touch-none border-b transition-colors ${
          isTapMoving || dragSession
            ? 'cursor-grabbing'
            : win.isMaximized
            ? 'cursor-default'
            : 'cursor-grab'
        } ${
          isActive
            ? 'bg-[#222226] border-white/[0.08] text-zinc-100'
            : 'bg-[#1a1a1d] border-white/[0.05] text-zinc-400'
        }`}
      >
        {/* Left: Arch Logo & Window Title */}
        <div className="flex items-center gap-2.5 overflow-hidden pointer-events-none">
          <ArchLogo size={14} className="shrink-0" />
          <span className="text-xs font-medium truncate font-sans tracking-normal text-zinc-200">
            {win.title}
          </span>
          {isTapMoving ? (
            <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-[#649bd4]/20 text-[#7eb3ed] border border-[#649bd4]/40 whitespace-nowrap">
              Move &amp; tap destination · Esc cancels
            </span>
          ) : (
            <span className="text-[10px] font-mono px-1.5 py-0.2 rounded bg-white/[0.06] text-zinc-400 border border-white/[0.06] shrink-0">
              aarch64
            </span>
          )}
        </div>

        {/* Right: Clean Material Window Controls */}
        <div
          className="flex items-center gap-1 shrink-0"
          onPointerDown={e => e.stopPropagation()}
          onClick={e => e.stopPropagation()}
        >
          <button
            type="button"
            onClick={() => {
              if (isTapMoving) {
                setIsTapMoving(false);
              } else {
                activateTapToMove();
              }
            }}
            aria-label="Move window"
            aria-pressed={isTapMoving}
            title="Tap to move window to new location"
            className={`w-7 h-6 rounded-md flex items-center justify-center transition-colors cursor-pointer ${
              isTapMoving
                ? 'bg-[#649bd4] text-zinc-950'
                : 'hover:bg-white/10 text-zinc-400 hover:text-zinc-100'
            }`}
          >
            <Move size={12} />
          </button>

          <button
            type="button"
            onClick={() => {
              sound.playWindowAction();
              onMinimize();
            }}
            title="Minimize"
            className="w-7 h-6 rounded-md hover:bg-white/10 flex items-center justify-center text-zinc-400 hover:text-zinc-100 transition-colors cursor-pointer"
          >
            <Minus size={13} />
          </button>

          <button
            type="button"
            onClick={() => {
              sound.playClick();
              onMaximize();
            }}
            title={win.isMaximized ? 'Restore' : 'Maximize'}
            className="w-7 h-6 rounded-md hover:bg-white/10 flex items-center justify-center text-zinc-400 hover:text-zinc-100 transition-colors cursor-pointer"
          >
            {win.isMaximized ? <Copy size={11} className="rotate-180" /> : <Square size={11} />}
          </button>

          <button
            type="button"
            onClick={() => {
              sound.playWindowAction();
              onClose();
            }}
            title="Close"
            className="w-7 h-6 rounded-md hover:bg-red-500/80 flex items-center justify-center text-zinc-400 hover:text-white transition-colors cursor-pointer"
          >
            <X size={13} />
          </button>
        </div>
      </div>

      {/* Window Body */}
      <div className="flex-1 relative overflow-hidden bg-[#18181b] text-zinc-100 flex flex-col min-h-0">
        {children}
      </div>

      {/* Bottom Frame Drag Grip Rail (allows grabbing bottom frame to move window) */}
      {!win.isMaximized && (
        <div
          onPointerDown={e => startDragPointer(e, false)}
          title="Drag window frame"
          className="h-2 bg-[#1a1a1d] border-t border-white/[0.05] flex items-center justify-center cursor-grab active:cursor-grabbing touch-none shrink-0"
        >
          <span className="w-8 h-0.5 rounded-full bg-white/15" />
        </div>
      )}

      {/* 8-Way Pointer Resize Handles */}
      {!win.isMaximized && (
        <>
          <div
            onPointerDown={e => handleResizeStart(e, 'n')}
            className="absolute top-0 left-3 right-3 h-1 cursor-n-resize touch-none z-20"
          />
          <div
            onPointerDown={e => handleResizeStart(e, 'e')}
            className="absolute top-3 bottom-3 right-0 w-1.5 cursor-e-resize touch-none z-20"
          />
          <div
            onPointerDown={e => handleResizeStart(e, 's')}
            className="absolute bottom-0 left-3 right-3 h-1 cursor-s-resize touch-none z-20"
          />
          <div
            onPointerDown={e => handleResizeStart(e, 'w')}
            className="absolute top-3 bottom-3 left-0 w-1.5 cursor-w-resize touch-none z-20"
          />
          <div
            onPointerDown={e => handleResizeStart(e, 'nw')}
            className="absolute top-0 left-0 w-3 h-3 cursor-nw-resize touch-none z-30"
          />
          <div
            onPointerDown={e => handleResizeStart(e, 'ne')}
            className="absolute top-0 right-0 w-3 h-3 cursor-ne-resize touch-none z-30"
          />
          <div
            onPointerDown={e => handleResizeStart(e, 'sw')}
            className="absolute bottom-0 left-0 w-3 h-3 cursor-sw-resize touch-none z-30"
          />
          <div
            onPointerDown={e => handleResizeStart(e, 'se')}
            title="Resize window"
            className="absolute bottom-0 right-0 w-3.5 h-3.5 cursor-se-resize touch-none z-30 flex items-end justify-end p-0.5"
          >
            <svg width="8" height="8" viewBox="0 0 8 8" className="text-zinc-500">
              <path d="M7 1L1 7M7 4L4 7" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" />
            </svg>
          </div>
        </>
      )}
    </div>
  );
};
