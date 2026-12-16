import { DesktopWindow } from '../types/system';

export const DESKTOP_PANEL_HEIGHT = 44;
export const WINDOW_EDGE_MARGIN = 12;
export const MIN_WINDOW_WIDTH = 340;
export const MIN_WINDOW_HEIGHT = 240;

export interface WindowRect {
  x: number;
  y: number;
  width: number;
  height: number;
}

export function getIdealAppWindowSize(appId: string): { width: number; height: number } {
  switch (appId) {
    case 'games-folder':
      return { width: 940, height: 600 };
    case 'net-suite':
      return { width: 1040, height: 680 };
    case 'android-studio':
      return { width: 1140, height: 720 };
    case 'btop':
    case 'chromium':
    case 'gpu-studio':
      return { width: 880, height: 550 };
    case 'doom':
      return { width: 800, height: 520 };
    default:
      return { width: 740, height: 480 };
  }
}

/**
 * Computes an initial window position & size guaranteed to fit cleanly inside the
 * visible desktop workspace above the taskbar, even on compact preview viewports.
 */
export function computeInitialWindowGeometry(
  appId: string,
  viewportW: number,
  viewportH: number,
  existingWindows: Pick<DesktopWindow, 'id' | 'isOpen'>[]
): WindowRect {
  const safeW = Math.max(320, viewportW);
  const safeH = Math.max(280, viewportH);

  // Reserve left desktop icon strip when wide enough; otherwise use full viewport width
  const leftReserve = safeW >= 1120 ? 116 : WINDOW_EDGE_MARGIN;
  const rightReserve = WINDOW_EDGE_MARGIN;
  const topReserve = WINDOW_EDGE_MARGIN;
  const bottomReserve = DESKTOP_PANEL_HEIGHT + WINDOW_EDGE_MARGIN;

  const availW = Math.max(260, safeW - leftReserve - rightReserve);
  const availH = Math.max(200, safeH - topReserve - bottomReserve);

  const ideal = getIdealAppWindowSize(appId);
  const minW = Math.min(MIN_WINDOW_WIDTH, availW);
  const minH = Math.min(MIN_WINDOW_HEIGHT, availH);

  const width = Math.max(minW, Math.min(ideal.width, availW));
  const height = Math.max(minH, Math.min(ideal.height, availH));

  // Center within the available workspace, then apply gentle bounded cascade
  const openCount = existingWindows.filter(w => w.isOpen).length;
  const cascade = ((openCount % 5) - 1) * 24;

  const centeredX = leftReserve + Math.round((availW - width) / 2);
  const centeredY = topReserve + Math.round((availH - height) / 2);

  const minX = leftReserve;
  const maxX = Math.max(minX, safeW - rightReserve - width);
  const minY = topReserve;
  const maxY = Math.max(minY, safeH - bottomReserve - height);

  const x = Math.max(minX, Math.min(maxX, centeredX + cascade));
  const y = Math.max(minY, Math.min(maxY, centeredY + Math.round(cascade * 0.6)));

  return {
    x: Math.round(x),
    y: Math.round(y),
    width: Math.round(width),
    height: Math.round(height),
  };
}

/**
 * Clamps an entire window rect so it stays inside the viewport when opening or resizing.
 */
export function clampWindowToViewport(
  rect: WindowRect,
  viewportW: number,
  viewportH: number
): WindowRect {
  const safeW = Math.max(320, viewportW);
  const safeH = Math.max(280, viewportH);

  const maxW = Math.max(260, safeW - WINDOW_EDGE_MARGIN * 2);
  const maxH = Math.max(200, safeH - DESKTOP_PANEL_HEIGHT - WINDOW_EDGE_MARGIN * 2);

  const minW = Math.min(MIN_WINDOW_WIDTH, maxW);
  const minH = Math.min(MIN_WINDOW_HEIGHT, maxH);

  const width = Math.max(minW, Math.min(rect.width, maxW));
  const height = Math.max(minH, Math.min(rect.height, maxH));

  const maxX = Math.max(WINDOW_EDGE_MARGIN, safeW - WINDOW_EDGE_MARGIN - width);
  const maxY = Math.max(WINDOW_EDGE_MARGIN, safeH - DESKTOP_PANEL_HEIGHT - WINDOW_EDGE_MARGIN - height);

  const x = Math.max(WINDOW_EDGE_MARGIN, Math.min(maxX, rect.x));
  const y = Math.max(WINDOW_EDGE_MARGIN, Math.min(maxY, rect.y));

  return {
    x: Math.round(x),
    y: Math.round(y),
    width: Math.round(width),
    height: Math.round(height),
  };
}

/**
 * Clamps a dragged window position so its titlebar remains accessible and never
 * disappears off the top/bottom/sides of the screen.
 */
export function clampDraggedWindowPosition(
  x: number,
  y: number,
  width: number,
  _height: number,
  viewportW: number,
  viewportH: number
): { x: number; y: number } {
  const minVisibleStrip = Math.min(160, Math.round(width * 0.5));
  const minX = -(width - minVisibleStrip);
  const maxX = Math.max(0, viewportW - minVisibleStrip);
  const minY = 4;
  const maxY = Math.max(minY, viewportH - DESKTOP_PANEL_HEIGHT - 36);

  return {
    x: Math.round(Math.max(minX, Math.min(maxX, x))),
    y: Math.round(Math.max(minY, Math.min(maxY, y))),
  };
}
