import React from 'react';
import { OperatorAppearance } from '../../utils/bo2Operators';

interface OperatorPortraitSvgProps {
  appearance: OperatorAppearance;
  className?: string;
  label?: string;
}

export const OperatorPortraitSvg: React.FC<OperatorPortraitSvgProps> = ({
  appearance,
  className = 'w-16 h-16',
  label,
}) => {
  const {
    skinHex,
    hairHex,
    armorHex,
    clothHex,
    trimHex,
    headgear,
    facialHair,
    scar,
    eyepatch,
    shades,
  } = appearance;

  const isMasked = headgear === 'balaclava';
  const faceFill = isMasked ? '#222624' : skinHex;

  return (
    <svg
      viewBox="0 0 120 128"
      className={className}
      role={label ? 'img' : undefined}
      aria-label={label}
      aria-hidden={label ? undefined : true}
    >
      <defs>
        <linearGradient id={`bg-${trimHex.replace('#', '')}`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#23242a" />
          <stop offset="100%" stopColor="#141418" />
        </linearGradient>
      </defs>

      {/* Matte Dark Backdrop */}
      <rect width="120" height="128" rx="12" fill={`url(#bg-${trimHex.replace('#', '')})`} />
      {/* Subtle Top Tactical Accent Line */}
      <rect x="0" y="0" width="120" height="3" fill={trimHex} opacity="0.85" />

      {/* Tactical Grid Backdrop Lines */}
      <line x1="16" y1="0" x2="16" y2="128" stroke="#ffffff" strokeOpacity="0.03" strokeWidth="1" />
      <line x1="60" y1="0" x2="60" y2="128" stroke="#ffffff" strokeOpacity="0.03" strokeWidth="1" />
      <line x1="104" y1="0" x2="104" y2="128" stroke="#ffffff" strokeOpacity="0.03" strokeWidth="1" />

      {/* Shoulders & Combat Shirt Sleeves */}
      <path
        d="M10 128 C12 96 26 84 42 82 L78 82 C94 84 108 96 110 128 Z"
        fill={clothHex}
      />

      {/* Plate Carrier Vest */}
      <path
        d="M24 128 L28 89 C34 85 45 83 60 83 C75 83 86 85 92 89 L96 128 Z"
        fill={armorHex}
      />

      {/* Shoulder Straps & Trim Buckles */}
      <rect x="33" y="84" width="10" height="22" rx="2" fill="#18181b" />
      <rect x="77" y="84" width="10" height="22" rx="2" fill="#18181b" />
      <rect x="34" y="92" width="8" height="4" fill={trimHex} />
      <rect x="78" y="92" width="8" height="4" fill={trimHex} />

      {/* Chest Radio / Rig Bar & Mag Pouches */}
      <rect x="38" y="102" width="44" height="4" rx="1.5" fill={trimHex} opacity="0.9" />
      <rect x="35" y="110" width="14" height="16" rx="2" fill="#17171b" stroke="#2f2f37" strokeWidth="1" />
      <rect x="53" y="110" width="14" height="16" rx="2" fill="#17171b" stroke="#2f2f37" strokeWidth="1" />
      <rect x="71" y="110" width="14" height="16" rx="2" fill="#17171b" stroke="#2f2f37" strokeWidth="1" />

      {/* Neck & Collar Shadow */}
      <path d="M48 70 L72 70 L74 87 C65 92 55 92 46 87 Z" fill={isMasked ? '#1c1f1d' : skinHex} />
      <path d="M48 72 C55 77 65 77 72 72 L72 78 C65 82 55 82 48 78 Z" fill="#000000" opacity="0.22" />

      {/* Ears */}
      {!isMasked && headgear !== 'headset' && (
        <>
          <rect x="33" y="45" width="6" height="14" rx="3" fill={skinHex} />
          <rect x="81" y="45" width="6" height="14" rx="3" fill={skinHex} />
        </>
      )}

      {/* Head Base */}
      <rect x="37" y="24" width="46" height="53" rx="20" fill={faceFill} />

      {/* Balaclava Eye Opening */}
      {isMasked && (
        <rect x="42" y="40" width="36" height="14" rx="5" fill={skinHex} />
      )}

      {/* Facial Hair */}
      {!isMasked && facialHair === 'stubble' && (
        <path
          d="M38 56 C38 69 47 77 60 77 C73 77 82 69 82 56 L78 58 C73 66 67 69 60 69 C53 69 47 66 42 58 Z"
          fill={hairHex}
          opacity="0.32"
        />
      )}
      {!isMasked && facialHair === 'beard' && (
        <path
          d="M37 53 C37 69 46 79 60 79 C74 79 83 69 83 53 L78 55 C74 63 68 65 60 65 C52 65 46 63 42 55 Z"
          fill={hairHex}
        />
      )}
      {!isMasked && facialHair === 'goatee' && (
        <path
          d="M49 58 L71 58 C71 69 67 77 60 77 C53 77 49 69 49 58 Z"
          fill={hairHex}
        />
      )}

      {/* Nose & Mouth */}
      {!isMasked && (
        <>
          <path d="M58 47 L60 55 L63 54" fill="none" stroke="#000000" strokeOpacity="0.24" strokeWidth="1.6" strokeLinecap="round" />
          <path d="M53 62 Q60 64.5 67 62" fill="none" stroke="#18181b" strokeOpacity="0.5" strokeWidth="1.8" strokeLinecap="round" />
        </>
      )}

      {/* Scar */}
      {!isMasked && scar && (
        <line
          x1="46"
          y1="38"
          x2="51"
          y2="54"
          stroke="#7f1d1d"
          strokeWidth="1.8"
          strokeLinecap="round"
        />
      )}

      {/* Eyes / Eyepatch / Shades / Visor */}
      {headgear === 'visor' ? (
        <g>
          <rect x="39" y="40" width="42" height="13" rx="4" fill="#111827" stroke={trimHex} strokeWidth="1.5" />
          <rect x="43" y="43" width="34" height="5" rx="2" fill={trimHex} opacity="0.85" />
        </g>
      ) : shades ? (
        <g>
          <rect x="41" y="41" width="16" height="10" rx="2.5" fill="#121215" stroke="#52525b" strokeWidth="1" />
          <rect x="63" y="41" width="16" height="10" rx="2.5" fill="#121215" stroke="#52525b" strokeWidth="1" />
          <rect x="57" y="44" width="6" height="2" fill="#52525b" />
        </g>
      ) : (
        <g>
          {/* Left Eye + Brow */}
          <line x1="43" y1="41" x2="53" y2="42" stroke={hairHex} strokeWidth="2.2" strokeLinecap="round" />
          <ellipse cx="48.5" cy="46.5" rx="3.2" ry="2.2" fill="#fafafa" />
          <circle cx="48.5" cy="46.5" r="1.4" fill="#18181b" />

          {/* Right Eye or Eyepatch */}
          {eyepatch ? (
            <g>
              <line x1="39" y1="36" x2="82" y2="51" stroke="#141416" strokeWidth="2" />
              <rect x="62" y="41" width="16" height="11" rx="4" fill="#141416" />
            </g>
          ) : (
            <>
              <line x1="67" y1="42" x2="77" y2="41" stroke={hairHex} strokeWidth="2.2" strokeLinecap="round" />
              <ellipse cx="71.5" cy="46.5" rx="3.2" ry="2.2" fill="#fafafa" />
              <circle cx="71.5" cy="46.5" r="1.4" fill="#18181b" />
            </>
          )}
        </g>
      )}

      {/* Hair & Headgear */}
      {headgear === 'helmet' && (
        <g>
          <path d="M33 43 C33 22 44 15 60 15 C76 15 87 22 87 43 Z" fill={armorHex} />
          <path d="M34 38 L86 38" stroke={trimHex} strokeWidth="2" opacity="0.8" />
          {/* NVG Mount */}
          <rect x="53" y="18" width="14" height="10" rx="2" fill="#18181b" />
          <circle cx="60" cy="23" r="2.2" fill={trimHex} />
        </g>
      )}

      {headgear === 'boonie' && (
        <g>
          <path d="M37 36 L40 20 C48 16 72 16 80 20 L83 36 Z" fill={armorHex} />
          <rect x="38" y="30" width="44" height="4" fill={trimHex} opacity="0.8" />
          <ellipse cx="60" cy="36" rx="35" ry="6.5" fill={clothHex} stroke="#141416" strokeWidth="1" />
        </g>
      )}

      {headgear === 'beret' && (
        <g>
          <path
            d="M36 37 C36 22 50 15 69 17 C85 19 91 27 83 37 Z"
            fill="#7f1d1d"
          />
          <rect x="36" y="34" width="47" height="4" rx="1.5" fill="#18181b" />
          <circle cx="52" cy="27" r="3" fill={trimHex} />
        </g>
      )}

      {headgear === 'cap' && (
        <g>
          <path d="M36 37 C36 21 46 16 60 16 C74 16 84 21 84 37 Z" fill={armorHex} />
          <path d="M35 35 L92 37 C88 41 72 41 35 38 Z" fill="#18181b" />
          <rect x="55" y="23" width="10" height="6" rx="1" fill={trimHex} />
        </g>
      )}

      {headgear === 'goggles' && (
        <g>
          <path d="M37 37 C37 22 46 18 60 18 C74 18 83 22 83 37 C74 32 46 32 37 37 Z" fill={hairHex} />
          <rect x="36" y="25" width="48" height="6" fill="#18181b" />
          <rect x="40" y="23" width="18" height="10" rx="3" fill="#27272a" stroke={trimHex} strokeWidth="1.5" />
          <rect x="62" y="23" width="18" height="10" rx="3" fill="#27272a" stroke={trimHex} strokeWidth="1.5" />
        </g>
      )}

      {(headgear === 'none' || headgear === 'headset' || headgear === 'visor') && (
        <path
          d="M37 37 C37 22 46 17 60 17 C74 17 83 22 83 37 C74 31 46 31 37 37 Z"
          fill={hairHex}
        />
      )}

      {headgear === 'headset' && (
        <g>
          {/* Headband */}
          <path d="M34 45 C34 19 44 13 60 13 C76 13 86 19 86 45" fill="none" stroke="#18181b" strokeWidth="4" />
          {/* Earcups */}
          <rect x="31" y="40" width="8" height="19" rx="3.5" fill="#18181b" stroke={trimHex} strokeWidth="1.2" />
          <rect x="81" y="40" width="8" height="19" rx="3.5" fill="#18181b" stroke={trimHex} strokeWidth="1.2" />
          {/* Comms Mic Boom */}
          <path d="M35 56 L47 64" stroke="#27272a" strokeWidth="2.2" strokeLinecap="round" />
          <circle cx="48" cy="64" r="2" fill={trimHex} />
        </g>
      )}
    </svg>
  );
};
