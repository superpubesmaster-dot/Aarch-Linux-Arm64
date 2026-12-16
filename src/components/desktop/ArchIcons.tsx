import React from 'react';

interface IconProps {
  className?: string;
  size?: number;
}

/**
 * Sleek Dark Material Arch Linux Crest
 */
export const ArchLogo: React.FC<IconProps> = ({ className = 'w-6 h-6', size }) => (
  <svg
    viewBox="0 0 300 300"
    fill="none"
    className={className}
    style={size ? { width: size, height: size } : undefined}
  >
    <defs>
      <linearGradient id="archLogoMatGrad" x1="150" y1="20" x2="150" y2="265" gradientUnits="userSpaceOnUse">
        <stop offset="0%" stopColor="#7eb3ed" />
        <stop offset="100%" stopColor="#467eb8" />
      </linearGradient>
    </defs>
    <path
      d="M150 20 L35 265 L88 250 L150 135 L212 250 L265 265 Z"
      fill="url(#archLogoMatGrad)"
    />
    <path
      d="M105 210 C130 235 170 235 195 210 C175 195 125 195 105 210 Z"
      fill="#18181b"
    />
  </svg>
);

/**
 * Material Dark Home Folder Icon
 */
export const ArchHomeFolderIcon: React.FC<IconProps> = ({ className = 'w-12 h-12', size }) => (
  <svg
    viewBox="0 0 64 64"
    fill="none"
    className={className}
    style={size ? { width: size, height: size } : undefined}
  >
    <defs>
      <linearGradient id="matFolderBackGrad" x1="32" y1="8" x2="32" y2="56" gradientUnits="userSpaceOnUse">
        <stop offset="0%" stopColor="#467eb8" />
        <stop offset="100%" stopColor="#325c8a" />
      </linearGradient>
      <linearGradient id="matFolderFrontGrad" x1="32" y1="20" x2="32" y2="58" gradientUnits="userSpaceOnUse">
        <stop offset="0%" stopColor="#649bd4" />
        <stop offset="100%" stopColor="#4476ab" />
      </linearGradient>
    </defs>
    <path
      d="M6 14 C6 11 8 9 11 9 L24 9 L30 15 L53 15 C56 15 58 17 58 20 L58 50 C58 53 56 55 53 55 L11 55 C8 55 6 53 6 50 Z"
      fill="url(#matFolderBackGrad)"
    />
    <rect x="12" y="14" width="40" height="20" rx="3" fill="#e4e4e7" opacity="0.85" />
    <path
      d="M6 22 C6 19 8 17 11 17 L53 17 C56 17 58 19 58 22 L58 52 C58 55 56 57 53 57 L11 57 C8 57 6 55 6 52 Z"
      fill="url(#matFolderFrontGrad)"
    />
    <path
      d="M32 28 L23 36 L26 36 L26 44 L30 44 L30 39 L34 39 L34 44 L38 44 L38 36 L41 36 Z"
      fill="#18181b"
      opacity="0.75"
    />
  </svg>
);

/**
 * Material Dark Root Drive Icon
 */
export const ArchRootDriveIcon: React.FC<IconProps> = ({ className = 'w-12 h-12', size }) => (
  <svg
    viewBox="0 0 64 64"
    fill="none"
    className={className}
    style={size ? { width: size, height: size } : undefined}
  >
    <rect x="8" y="14" width="48" height="36" rx="6" fill="#27272a" stroke="#3f3f46" strokeWidth="1.5" />
    <circle cx="14" cy="20" r="1.5" fill="#71717a" />
    <circle cx="50" cy="20" r="1.5" fill="#71717a" />
    <circle cx="14" cy="44" r="1.5" fill="#71717a" />
    <circle cx="50" cy="44" r="1.5" fill="#71717a" />
    <circle cx="44" cy="32" r="2" fill="#649bd4" />
    <circle cx="50" cy="32" r="2" fill="#4ade80" opacity="0.8" />
    <rect x="18" y="22" width="20" height="20" rx="4" fill="#18181b" stroke="#52525b" strokeWidth="1" />
    <path d="M28 25 L21 39 L23 38 L28 32 L33 38 L35 39 Z" fill="#649bd4" />
  </svg>
);

/**
 * Material Dark Terminal Icon
 */
export const ArchTerminalIcon: React.FC<IconProps> = ({ className = 'w-12 h-12', size }) => (
  <svg
    viewBox="0 0 64 64"
    fill="none"
    className={className}
    style={size ? { width: size, height: size } : undefined}
  >
    <rect x="8" y="10" width="48" height="44" rx="8" fill="#1f1f23" stroke="#3f3f46" strokeWidth="1.5" />
    <circle cx="16" cy="17" r="2" fill="#a1a1aa" opacity="0.6" />
    <circle cx="22" cy="17" r="2" fill="#a1a1aa" opacity="0.6" />
    <circle cx="28" cy="17" r="2" fill="#a1a1aa" opacity="0.6" />
    <line x1="8" y1="23" x2="56" y2="23" stroke="#3f3f46" strokeWidth="1" />
    <path d="M16 31 L24 37 L16 43" stroke="#7eb3ed" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
    <line x1="28" y1="43" x2="40" y2="43" stroke="#e4e4e7" strokeWidth="3" strokeLinecap="round" />
  </svg>
);

/**
 * Material Dark Package Box Icon
 */
export const ArchPamacIcon: React.FC<IconProps> = ({ className = 'w-12 h-12', size }) => (
  <svg
    viewBox="0 0 64 64"
    fill="none"
    className={className}
    style={size ? { width: size, height: size } : undefined}
  >
    <path
      d="M32 10 L52 20 L52 44 L32 54 L12 44 L12 20 Z"
      fill="#3f3f46"
      stroke="#52525b"
      strokeWidth="1.2"
    />
    <path d="M32 10 L52 20 L32 30 L12 20 Z" fill="#52525b" />
    <path d="M32 30 L32 54" stroke="#27272a" strokeWidth="1.5" />
    <polygon points="32,23 37,28 32,33 27,28" fill="#649bd4" />
    <path d="M32 25 L29 31 L30 30 L32 27 L34 30 L35 31 Z" fill="#18181b" />
  </svg>
);

/**
 * Material Dark System Monitor Icon
 */
export const ArchBtopIcon: React.FC<IconProps> = ({ className = 'w-12 h-12', size }) => (
  <svg
    viewBox="0 0 64 64"
    fill="none"
    className={className}
    style={size ? { width: size, height: size } : undefined}
  >
    <rect x="8" y="10" width="48" height="44" rx="8" fill="#1f1f23" stroke="#3f3f46" strokeWidth="1.5" />
    <line x1="8" y1="24" x2="56" y2="24" stroke="#2e2e33" strokeWidth="1" />
    <line x1="8" y1="38" x2="56" y2="38" stroke="#2e2e33" strokeWidth="1" />
    <line x1="24" y1="10" x2="24" y2="54" stroke="#2e2e33" strokeWidth="1" />
    <line x1="40" y1="10" x2="40" y2="54" stroke="#2e2e33" strokeWidth="1" />
    <path
      d="M10 38 L20 38 L25 20 L30 46 L35 28 L40 40 L54 40"
      stroke="#649bd4"
      strokeWidth="2.5"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
    <circle cx="35" cy="28" r="2.5" fill="#e4e4e7" />
  </svg>
);

/**
 * Material Dark Browser Icon
 */
export const ArchChromiumIcon: React.FC<IconProps> = ({ className = 'w-12 h-12', size }) => (
  <svg
    viewBox="0 0 64 64"
    fill="none"
    className={className}
    style={size ? { width: size, height: size } : undefined}
  >
    <circle cx="32" cy="32" r="24" fill="#27272a" stroke="#52525b" strokeWidth="1.5" />
    <ellipse cx="32" cy="32" rx="20" ry="9" stroke="#71717a" strokeWidth="1.5" transform="rotate(-30 32 32)" />
    <circle cx="32" cy="32" r="10" fill="#18181b" stroke="#649bd4" strokeWidth="2" />
    <circle cx="32" cy="32" r="4.5" fill="#7eb3ed" />
  </svg>
);

/**
 * Material Dark Kate Text Editor Icon
 */
export const ArchKateIcon: React.FC<IconProps> = ({ className = 'w-12 h-12', size }) => (
  <svg
    viewBox="0 0 64 64"
    fill="none"
    className={className}
    style={size ? { width: size, height: size } : undefined}
  >
    <path
      d="M14 10 C14 8 16 6 18 6 L38 6 L50 18 L50 54 C50 56 48 58 46 58 L18 58 C16 58 14 56 14 54 Z"
      fill="#27272a"
      stroke="#52525b"
      strokeWidth="1.5"
    />
    <path d="M38 6 L38 18 L50 18 Z" fill="#3f3f46" />
    <path d="M22 30 L28 24 L28 36 Z" fill="#649bd4" />
    <path d="M42 30 L36 24 L36 36 Z" fill="#649bd4" />
    <line x1="28" y1="44" x2="36" y2="44" stroke="#a1a1aa" strokeWidth="2" strokeLinecap="round" />
  </svg>
);

/**
 * Material Dark Settings Control Icon
 */
export const ArchSettingsIcon: React.FC<IconProps> = ({ className = 'w-12 h-12', size }) => (
  <svg
    viewBox="0 0 64 64"
    fill="none"
    className={className}
    style={size ? { width: size, height: size } : undefined}
  >
    <circle cx="32" cy="32" r="20" fill="#27272a" stroke="#52525b" strokeWidth="1.5" />
    {[0, 45, 90, 135, 180, 225, 270, 315].map(deg => (
      <rect
        key={deg}
        x="30"
        y="7"
        width="4"
        height="5"
        rx="1"
        fill="#71717a"
        transform={`rotate(${deg} 32 32)`}
      />
    ))}
    <circle cx="32" cy="32" r="12" fill="#18181b" stroke="#649bd4" strokeWidth="2" />
    <circle cx="32" cy="32" r="5" fill="#7eb3ed" />
  </svg>
);

/**
 * Material Dark Trash Icon
 */
export const ArchTrashIcon: React.FC<IconProps> = ({ className = 'w-12 h-12', size }) => (
  <svg
    viewBox="0 0 64 64"
    fill="none"
    className={className}
    style={size ? { width: size, height: size } : undefined}
  >
    <rect x="18" y="14" width="28" height="4" rx="2" fill="#52525b" />
    <rect x="27" y="11" width="10" height="3" rx="1.5" fill="#71717a" />
    <path
      d="M20 20 L23 52 C23 54 25 56 27 56 L37 56 C39 56 41 54 41 52 L44 20 Z"
      fill="#27272a"
      stroke="#52525b"
      strokeWidth="1.5"
    />
    <line x1="28" y1="26" x2="29" y2="48" stroke="#3f3f46" strokeWidth="1.5" strokeLinecap="round" />
    <line x1="32" y1="26" x2="32" y2="48" stroke="#3f3f46" strokeWidth="1.5" strokeLinecap="round" />
    <line x1="36" y1="26" x2="35" y2="48" stroke="#3f3f46" strokeWidth="1.5" strokeLinecap="round" />
  </svg>
);

/**
 * Material Dark Text Document Icon
 */
export const ArchDocumentIcon: React.FC<IconProps> = ({ className = 'w-12 h-12', size }) => (
  <svg
    viewBox="0 0 64 64"
    fill="none"
    className={className}
    style={size ? { width: size, height: size } : undefined}
  >
    <rect x="14" y="8" width="36" height="48" rx="4" fill="#27272a" stroke="#52525b" strokeWidth="1.5" />
    <path d="M32 16 L27 26 L29 25 L32 21 L35 25 L37 26 Z" fill="#649bd4" />
    <line x1="22" y1="32" x2="42" y2="32" stroke="#a1a1aa" strokeWidth="2" strokeLinecap="round" />
    <line x1="22" y1="38" x2="42" y2="38" stroke="#a1a1aa" strokeWidth="2" strokeLinecap="round" />
    <line x1="22" y1="44" x2="34" y2="44" stroke="#71717a" strokeWidth="2" strokeLinecap="round" />
  </svg>
);

/**
 * Material Dark Discrete GPU / Vulkan Studio Icon
 */
export const ArchGpuIcon: React.FC<IconProps> = ({ className = 'w-12 h-12', size }) => (
  <svg
    viewBox="0 0 64 64"
    fill="none"
    className={className}
    style={size ? { width: size, height: size } : undefined}
  >
    <rect x="6" y="16" width="52" height="32" rx="6" fill="#27272a" stroke="#52525b" strokeWidth="1.5" />
    <rect x="14" y="48" width="26" height="4" rx="1" fill="#649bd4" />
    <circle cx="22" cy="32" r="9" fill="#18181b" stroke="#649bd4" strokeWidth="1.5" />
    <circle cx="42" cy="32" r="9" fill="#18181b" stroke="#649bd4" strokeWidth="1.5" />
    <circle cx="22" cy="32" r="2.5" fill="#7eb3ed" />
    <circle cx="42" cy="32" r="2.5" fill="#7eb3ed" />
    <path d="M22 23 L22 41 M13 32 L31 32" stroke="#52525b" strokeWidth="1.2" />
    <path d="M42 23 L42 41 M33 32 L51 32" stroke="#52525b" strokeWidth="1.2" />
  </svg>
);

/**
 * Material Dark Doom ARM64 Icon
 */
export const ArchDoomIcon: React.FC<IconProps> = ({ className = 'w-12 h-12', size }) => (
  <svg
    viewBox="0 0 64 64"
    fill="none"
    className={className}
    style={size ? { width: size, height: size } : undefined}
  >
    <rect x="8" y="10" width="48" height="44" rx="8" fill="#27272a" stroke="#52525b" strokeWidth="1.5" />
    <circle cx="32" cy="32" r="14" fill="#18181b" stroke="#dc2626" strokeWidth="2" />
    <line x1="32" y1="14" x2="32" y2="24" stroke="#f87171" strokeWidth="2" strokeLinecap="round" />
    <line x1="32" y1="40" x2="32" y2="50" stroke="#f87171" strokeWidth="2" strokeLinecap="round" />
    <line x1="14" y1="32" x2="24" y2="32" stroke="#f87171" strokeWidth="2" strokeLinecap="round" />
    <line x1="40" y1="32" x2="50" y2="32" stroke="#f87171" strokeWidth="2" strokeLinecap="round" />
    <circle cx="32" cy="32" r="3" fill="#fbbf24" />
  </svg>
);

/**
 * Material Dark Games Folder Icon (Call of Duty / ARM64 Library)
 */
export const ArchGamesFolderIcon: React.FC<IconProps> = ({ className = 'w-12 h-12', size }) => (
  <svg
    viewBox="0 0 64 64"
    fill="none"
    className={className}
    style={size ? { width: size, height: size } : undefined}
  >
    <defs>
      <linearGradient id="matGamesBackGrad" x1="32" y1="8" x2="32" y2="56" gradientUnits="userSpaceOnUse">
        <stop offset="0%" stopColor="#3c6ea3" />
        <stop offset="100%" stopColor="#26476b" />
      </linearGradient>
      <linearGradient id="matGamesFrontGrad" x1="32" y1="20" x2="32" y2="58" gradientUnits="userSpaceOnUse">
        <stop offset="0%" stopColor="#5289c4" />
        <stop offset="100%" stopColor="#355f8f" />
      </linearGradient>
    </defs>
    <path
      d="M6 14 C6 11 8 9 11 9 L24 9 L30 15 L53 15 C56 15 58 17 58 20 L58 50 C58 53 56 55 53 55 L11 55 C8 55 6 53 6 50 Z"
      fill="url(#matGamesBackGrad)"
    />
    <rect x="12" y="14" width="40" height="20" rx="3" fill="#e4e4e7" opacity="0.82" />
    <path
      d="M6 22 C6 19 8 17 11 17 L53 17 C56 17 58 19 58 22 L58 52 C58 55 56 57 53 57 L11 57 C8 57 6 55 6 52 Z"
      fill="url(#matGamesFrontGrad)"
    />
    {/* Matte gamepad emblem */}
    <path
      d="M22 30 C19 30 17 33 16 38 C15.5 41 17 44 19.5 44 C21.5 44 23 41.5 25 41.5 L39 41.5 C41 41.5 42.5 44 44.5 44 C47 44 48.5 41 48 38 C47 33 45 30 42 30 Z"
      fill="#18181b"
      opacity="0.82"
    />
    <path d="M23 33.5 V38.5 M20.5 36 H25.5" stroke="#7eb3ed" strokeWidth="1.8" strokeLinecap="round" />
    <circle cx="40.5" cy="34.5" r="1.4" fill="#7eb3ed" />
    <circle cx="43.5" cy="37" r="1.4" fill="#e4e4e7" />
  </svg>
);

/**
 * Material Dark Network & Security Suite Icon
 */
export const ArchNetworkSuiteIcon: React.FC<IconProps> = ({ className = 'w-12 h-12', size }) => (
  <svg
    viewBox="0 0 64 64"
    fill="none"
    className={className}
    style={size ? { width: size, height: size } : undefined}
  >
    <rect x="8" y="10" width="48" height="44" rx="8" fill="#1f1f23" stroke="#3f3f46" strokeWidth="1.5" />
    <path
      d="M32 18 L45 23.5 V33.5 C45 41.5 39.2 46.8 32 49.5 C24.8 46.8 19 41.5 19 33.5 V23.5 Z"
      fill="#18181b"
      stroke="#649bd4"
      strokeWidth="2"
      strokeLinejoin="round"
    />
    <path
      d="M24 34 L29 29 L33 33 L40 26"
      stroke="#7eb3ed"
      strokeWidth="2.2"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
    <circle cx="40" cy="26" r="2.2" fill="#4ade80" />
  </svg>
);

/**
 * Material Dark Android Studio ARM64 IDE Icon
 */
export const ArchAndroidStudioIcon: React.FC<IconProps> = ({ className = 'w-12 h-12', size }) => (
  <svg
    viewBox="0 0 64 64"
    fill="none"
    className={className}
    style={size ? { width: size, height: size } : undefined}
  >
    <rect x="8" y="8" width="48" height="48" rx="10" fill="#1f2026" stroke="#3f3f46" strokeWidth="1.5" />
    {/* Blueprint corner accent */}
    <path d="M18 46 H46" stroke="#3f3f46" strokeWidth="1.5" strokeLinecap="round" />
    {/* Studio drafting A-compass */}
    <path
      d="M32 15 L20 44 M32 15 L44 44"
      stroke="#e4e4e7"
      strokeWidth="3.2"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
    <path d="M23.5 34.5 H40.5" stroke="#7eb3ed" strokeWidth="2.6" strokeLinecap="round" />
    <circle cx="32" cy="17" r="3" fill="#4ade80" stroke="#1f2026" strokeWidth="1.2" />
    {/* Compact Android antenna head crest inside top */}
    <path d="M25.5 48 C25.5 44.5 28.4 42 32 42 C35.6 42 38.5 44.5 38.5 48 Z" fill="#4ade80" opacity="0.9" />
  </svg>
);
