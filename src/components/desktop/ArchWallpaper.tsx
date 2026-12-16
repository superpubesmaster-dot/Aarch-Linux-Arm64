import React from 'react';

export type WallpaperId = 'arch-carbon' | 'arch-cyber' | 'arch-nord' | 'arch-matrix';

interface WallpaperProps {
  id: WallpaperId;
}

export const WALLPAPERS: { id: WallpaperId; name: string; previewColor: string }[] = [
  { id: 'arch-carbon', name: 'Material Carbon (Default)', previewColor: '#141416' },
  { id: 'arch-cyber', name: 'Material Slate Geometric', previewColor: '#191c22' },
  { id: 'arch-nord', name: 'Nordic Matte Peaks', previewColor: '#1b1f26' },
  { id: 'arch-matrix', name: 'Obsidian Monochrome', previewColor: '#101214' },
];

export const ArchWallpaper: React.FC<WallpaperProps> = ({ id }) => {
  if (id === 'arch-cyber') {
    return (
      <div className="absolute inset-0 overflow-hidden bg-[#16181d] select-none pointer-events-none">
        {/* Matte architectural diagonal planes */}
        <svg className="absolute inset-0 w-full h-full" preserveAspectRatio="none" viewBox="0 0 1440 900">
          <polygon points="0,0 900,0 520,900 0,900" fill="#1a1d24" />
          <polygon points="900,0 1440,0 1440,560 720,900" fill="#13151a" />
          <line x1="900" y1="0" x2="520" y2="900" stroke="rgba(255,255,255,0.03)" strokeWidth="1" />
        </svg>

        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 flex flex-col items-center">
          <svg className="w-52 h-52" viewBox="0 0 300 300" fill="none">
            <path
              d="M150 25 L45 260 L95 245 L150 140 L205 245 L255 260 Z"
              fill="#272b34"
              stroke="rgba(255,255,255,0.08)"
              strokeWidth="1.5"
            />
            <path
              d="M105 210 C130 235 170 235 195 210 C175 195 125 195 105 210 Z"
              fill="#16181d"
            />
          </svg>
          <div className="mt-5 text-center">
            <h1 className="text-2xl font-semibold tracking-[0.28em] text-zinc-300 font-sans">
              ARCH LINUX ARM
            </h1>
            <p className="text-[11px] uppercase tracking-[0.3em] text-zinc-500 font-mono mt-1.5">
              aarch64 • Kernel 6.12.4 • Wayland
            </p>
          </div>
        </div>
      </div>
    );
  }

  if (id === 'arch-nord') {
    return (
      <div className="absolute inset-0 overflow-hidden bg-[#181b21] select-none pointer-events-none">
        {/* Flat matte layered mountain vectors */}
        <svg className="absolute bottom-0 w-full h-[55%]" preserveAspectRatio="none" viewBox="0 0 1440 600">
          <path d="M0,600 L0,320 L240,180 L480,280 L720,120 L960,260 L1200,160 L1440,300 L1440,600 Z" fill="#1e222a" />
          <path d="M0,600 L0,420 L280,260 L600,380 L880,220 L1140,360 L1440,240 L1440,600 Z" fill="#14171d" />
        </svg>

        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 flex flex-col items-center">
          <svg className="w-48 h-48" viewBox="0 0 300 300" fill="none">
            <path
              d="M150 25 L45 260 L95 245 L150 140 L205 245 L255 260 Z"
              fill="url(#archNordMatGrad)"
            />
            <path
              d="M105 210 C130 235 170 235 195 210 C175 195 125 195 105 210 Z"
              fill="#181b21"
            />
            <defs>
              <linearGradient id="archNordMatGrad" x1="150" y1="25" x2="150" y2="260" gradientUnits="userSpaceOnUse">
                <stop offset="0%" stopColor="#7eb3ed" />
                <stop offset="100%" stopColor="#467eb8" />
              </linearGradient>
            </defs>
          </svg>
          <div className="mt-4 text-center">
            <h1 className="text-2xl font-semibold tracking-[0.25em] text-zinc-200 font-sans">
              ARCH LINUX ARM
            </h1>
            <p className="text-xs uppercase tracking-[0.28em] text-zinc-500 font-mono mt-1">
              Simplicity • Modernism • Pragmatism
            </p>
          </div>
        </div>
      </div>
    );
  }

  if (id === 'arch-matrix') {
    return (
      <div className="absolute inset-0 overflow-hidden bg-[#101214] select-none pointer-events-none">
        <div
          className="absolute inset-0 opacity-40"
          style={{
            backgroundImage: 'radial-gradient(rgba(255, 255, 255, 0.05) 1px, transparent 1px)',
            backgroundSize: '28px 28px',
          }}
        />
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 flex flex-col items-center">
          <svg className="w-48 h-48" viewBox="0 0 300 300" fill="none">
            <path
              d="M150 25 L45 260 L95 245 L150 140 L205 245 L255 260 Z"
              fill="#272a2e"
              stroke="#3f444a"
              strokeWidth="1.5"
            />
            <path
              d="M105 210 C130 235 170 235 195 210 C175 195 125 195 105 210 Z"
              fill="#101214"
            />
          </svg>
          <div className="mt-4 text-center">
            <h1 className="text-2xl font-semibold tracking-[0.28em] text-zinc-300 font-mono">
              ARCH LINUX ARM
            </h1>
            <p className="text-xs uppercase tracking-[0.25em] text-zinc-500 font-mono mt-1">
              [alarm@archlinux-arm ~]$
            </p>
          </div>
        </div>
      </div>
    );
  }

  // Default: 'arch-carbon' — sleek matte Material Dark carbon
  return (
    <div className="absolute inset-0 overflow-hidden bg-[#121214] select-none pointer-events-none">
      {/* Subtle tonal matte surface gradient */}
      <div
        className="absolute inset-0"
        style={{
          background: 'radial-gradient(circle at 50% 48%, #1d1e22 0%, #121214 70%)',
        }}
      />

      {/* Micro carbon dot texture */}
      <div
        className="absolute inset-0 opacity-25"
        style={{
          backgroundImage: 'radial-gradient(rgba(255, 255, 255, 0.06) 1px, transparent 1px)',
          backgroundSize: '24px 24px',
        }}
      />

      {/* Hero Arch Linux ARM Crest — crisp matte elevation, zero neon glow */}
      <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 flex flex-col items-center">
        <svg
          className="w-56 h-56 drop-shadow-[0_12px_28px_rgba(0,0,0,0.55)]"
          viewBox="0 0 300 300"
          fill="none"
        >
          <path
            d="M150 20 L35 265 L88 250 L150 135 L212 250 L265 265 Z"
            fill="url(#archMatMainGrad)"
          />
          <path
            d="M105 210 C130 235 170 235 195 210 C175 195 125 195 105 210 Z"
            fill="#16171a"
          />
          <text
            x="150"
            y="190"
            textAnchor="middle"
            fill="#e4e4e7"
            fontSize="13"
            fontFamily="monospace"
            fontWeight="bold"
            letterSpacing="3"
            opacity="0.85"
          >
            ARM64
          </text>
          <defs>
            <linearGradient id="archMatMainGrad" x1="150" y1="20" x2="150" y2="265" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#6ea4db" />
              <stop offset="55%" stopColor="#467eb8" />
              <stop offset="100%" stopColor="#2c547d" />
            </linearGradient>
          </defs>
        </svg>

        <div className="mt-5 text-center">
          <div className="flex items-center justify-center gap-3">
            <span className="h-[1px] w-8 bg-white/15"></span>
            <h1 className="text-2xl font-semibold tracking-[0.32em] text-zinc-200 font-sans">
              ARCH LINUX <span className="text-[#6ea4db]">ARM</span>
            </h1>
            <span className="h-[1px] w-8 bg-white/15"></span>
          </div>
          <div className="flex items-center justify-center gap-4 text-[11px] font-mono uppercase tracking-[0.28em] text-zinc-500 mt-2">
            <span>aarch64</span>
            <span>•</span>
            <span>Linux 6.12.4</span>
            <span>•</span>
            <span>Rolling Release</span>
          </div>
        </div>
      </div>
    </div>
  );
};
