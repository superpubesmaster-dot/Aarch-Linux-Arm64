import React, { useState } from 'react';
import { Image, ZoomIn, ZoomOut, RotateCw, Download, ChevronLeft, ChevronRight } from 'lucide-react';
import { sound } from '../../utils/audio';

export const ImageViewerApp: React.FC = () => {
  const images = [
    { title: 'Material Carbon Dark (1920x1080)', type: 'SVG / Vector', desc: 'Default matte desktop wallpaper for Arch Linux ARM aarch64' },
    { title: 'Material Slate Geometric', type: 'Vector Planes', desc: 'Architectural matte slate geometry in Dark Material finish' },
    { title: 'Nordic Matte Peaks', type: 'Atmospheric', desc: 'Quiet layered mountain silhouettes in muted charcoal tones' },
  ];

  const [currentIdx, setCurrentIdx] = useState(0);
  const [zoom, setZoom] = useState(100);

  const handlePrev = () => {
    sound.playClick();
    setCurrentIdx((currentIdx - 1 + images.length) % images.length);
  };

  const handleNext = () => {
    sound.playClick();
    setCurrentIdx((currentIdx + 1) % images.length);
  };

  const current = images[currentIdx];

  return (
    <div className="flex-1 flex flex-col bg-[#141416] text-zinc-100 select-none overflow-hidden">
      {/* Top Toolbar */}
      <div className="h-10 bg-[#222226] border-b border-white/[0.07] px-3 flex items-center justify-between shrink-0">
        <div className="flex items-center gap-1.5 text-xs">
          <span className="font-semibold text-zinc-100">{current.title}</span>
          <span className="text-[10px] text-zinc-500 font-mono">({currentIdx + 1} of {images.length})</span>
        </div>

        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={() => setZoom(Math.max(50, zoom - 20))}
            className="p-1 rounded hover:bg-white/[0.06] text-zinc-400 hover:text-zinc-100 transition-colors"
            title="Zoom Out"
            aria-label="Zoom Out"
          >
            <ZoomOut size={15} />
          </button>
          <span className="text-xs font-mono text-[#7eb3ed] px-1">{zoom}%</span>
          <button
            type="button"
            onClick={() => setZoom(Math.min(200, zoom + 20))}
            className="p-1 rounded hover:bg-white/[0.06] text-zinc-400 hover:text-zinc-100 transition-colors"
            title="Zoom In"
            aria-label="Zoom In"
          >
            <ZoomIn size={15} />
          </button>
        </div>
      </div>

      {/* Viewport with Image Canvas & Nav buttons */}
      <div className="flex-1 relative flex items-center justify-center p-6 overflow-hidden">
        {/* Navigation arrows */}
        <button
          type="button"
          onClick={handlePrev}
          aria-label="Previous image"
          className="absolute left-4 z-10 p-2.5 rounded-full bg-[#222226]/90 hover:bg-[#2c2c32] text-zinc-300 hover:text-white border border-white/[0.08] shadow-lg transition-colors"
        >
          <ChevronLeft size={20} />
        </button>
        <button
          type="button"
          onClick={handleNext}
          aria-label="Next image"
          className="absolute right-4 z-10 p-2.5 rounded-full bg-[#222226]/90 hover:bg-[#2c2c32] text-zinc-300 hover:text-white border border-white/[0.08] shadow-lg transition-colors"
        >
          <ChevronRight size={20} />
        </button>

        {/* Scaled Preview */}
        <div
          style={{ transform: `scale(${zoom / 100})`, transition: 'transform 0.15s ease-out' }}
          className="w-full max-w-xl aspect-video rounded-2xl bg-[#18181b] border border-white/[0.08] flex flex-col items-center justify-center p-6 shadow-2xl relative overflow-hidden"
        >
          <div
            className="absolute inset-0"
            style={{
              background: 'radial-gradient(circle at 50% 45%, #202228 0%, #141416 75%)',
            }}
          />

          <svg className="w-32 h-32 drop-shadow-[0_10px_24px_rgba(0,0,0,0.5)] z-10 mb-3" viewBox="0 0 300 300" fill="none">
            <path
              d="M150 20 L35 265 L88 250 L150 135 L212 250 L265 265 Z"
              fill="url(#gwenviewMatGrad)"
            />
            <path
              d="M105 210 C130 235 170 235 195 210 C175 195 125 195 105 210 Z"
              fill="#18181b"
            />
            <defs>
              <linearGradient id="gwenviewMatGrad" x1="150" y1="20" x2="150" y2="265" gradientUnits="userSpaceOnUse">
                <stop offset="0%" stopColor="#7eb3ed" />
                <stop offset="100%" stopColor="#467eb8" />
              </linearGradient>
            </defs>
          </svg>

          <h3 className="text-xl font-semibold text-zinc-100 tracking-[0.25em] z-10 text-center">
            ARCH LINUX ARM
          </h3>
          <p className="text-xs font-mono text-[#7eb3ed] mt-1 z-10">{current.desc}</p>
        </div>
      </div>

      {/* Footer info */}
      <div className="h-7 bg-[#222226] border-t border-white/[0.07] px-3 flex items-center justify-between text-[11px] font-mono text-zinc-400 shrink-0">
        <span>Format: {current.type}</span>
        <span>Color Profile: sRGB • Gwenview ARM64</span>
      </div>
    </div>
  );
};
