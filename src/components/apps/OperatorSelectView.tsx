import React from 'react';
import { ArrowLeft, Crosshair, HeartPulse, Play, Shield, Zap } from 'lucide-react';
import { BO2_OPERATORS, Bo2Operator, getOperatorRatings } from '../../utils/bo2Operators';
import { CodPlayMode } from '../../utils/codEngine';
import { OperatorPortraitSvg } from './OperatorPortraitSvg';

interface OperatorSelectViewProps {
  selectedOperatorId: string;
  onSelectOperator: (id: string) => void;
  mode: CodPlayMode;
  platformBadgeLabel?: string;
  onDeploy: (operatorId: string) => void;
  onBack: () => void;
}

export const OperatorSelectView: React.FC<OperatorSelectViewProps> = ({
  selectedOperatorId,
  onSelectOperator,
  mode,
  platformBadgeLabel,
  onDeploy,
  onBack,
}) => {
  const selectedOp: Bo2Operator =
    BO2_OPERATORS.find(op => op.id === selectedOperatorId) || BO2_OPERATORS[0];
  const ratings = getOperatorRatings(selectedOp);

  const statBars = [
    {
      label: 'Speed & Agility',
      value: ratings.speedAgility,
      detail: `${Math.round(selectedOp.stats.speedMult * 100)}% move · ${Math.round(selectedOp.stats.turnMult * 100)}% turn`,
      barHex: '#38bdf8',
      icon: Zap,
    },
    {
      label: 'Armor & Vitality',
      value: ratings.armorVitality,
      detail: `${selectedOp.stats.maxHp} HP · ${selectedOp.stats.maxArmor} Armor (${Math.round(selectedOp.stats.armorAbsorption * 100)}% abs)`,
      barHex: '#7eb3ed',
      icon: Shield,
    },
    {
      label: 'Regen & Revive',
      value: ratings.regenRevive,
      detail: `${selectedOp.stats.regenDelaySec.toFixed(1)}s delay · ${selectedOp.stats.regenRatePerSec.toFixed(1)} HP/s · ${selectedOp.stats.reviveTimeSec.toFixed(1)}s revive`,
      barHex: '#22c55e',
      icon: HeartPulse,
    },
    {
      label: 'Firepower & Handling',
      value: ratings.firepower,
      detail: `${Math.round(selectedOp.stats.damageMult * 100)}% dmg · ${Math.round((1 / selectedOp.stats.reloadMult) * 100)}% reload`,
      barHex: '#f59e0b',
      icon: Crosshair,
    },
  ];

  return (
    <div className="flex-1 flex flex-col bg-[#141416] text-zinc-100 overflow-hidden min-h-0">
      {/* Header */}
      <div className="px-4 py-2.5 bg-[#18181b] border-b border-white/[0.07] flex items-center justify-between gap-3 shrink-0">
        <div className="min-w-0">
          <div className="flex items-center gap-2">
            <h2 className="text-sm font-bold text-zinc-100 whitespace-nowrap">
              Black Ops II · Select Strike Operator (12)
            </h2>
            <span className="text-[11px] font-mono text-zinc-400 truncate hidden sm:inline">
              · {mode === 'online' ? platformBadgeLabel || 'ONLINE MATCH' : 'LOCAL LAN / BOTS'}
            </span>
          </div>
          <p className="text-[11px] text-zinc-400 truncate mt-0.5">
            Each operator carries a distinct specialized combat skill and tactical trade-off.
          </p>
        </div>

        <button
          type="button"
          onClick={onBack}
          className="px-3 py-1.5 rounded-lg bg-[#27272c] hover:bg-[#323238] border border-white/[0.08] text-zinc-200 text-[11px] font-medium flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer transition-colors"
        >
          <ArrowLeft size={13} />
          <span>Back to Games</span>
        </button>
      </div>

      {/* Main Split: 12-Character Roster + Selected Dossier */}
      <div className="flex-1 grid grid-cols-1 lg:grid-cols-12 gap-3 p-3.5 overflow-hidden min-h-0">
        {/* Left: 12 Playable Operators Grid */}
        <div className="lg:col-span-7 overflow-y-auto pr-1 min-h-0">
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
            {BO2_OPERATORS.map(op => {
              const isSelected = op.id === selectedOp.id;
              return (
                <button
                  key={op.id}
                  type="button"
                  aria-label={`Select ${op.name} (${op.callsign}) - ${op.specialtyTitle}`}
                  aria-pressed={isSelected}
                  onClick={() => onSelectOperator(op.id)}
                  className={`text-left p-2 rounded-xl border transition-colors cursor-pointer flex items-center gap-2.5 ${
                    isSelected
                      ? 'bg-[#22242c] border-[#649bd4] text-zinc-100'
                      : 'bg-[#1b1b1f] border-white/[0.07] hover:border-white/[0.16] text-zinc-200'
                  }`}
                >
                  <OperatorPortraitSvg
                    appearance={op.appearance}
                    className="w-12 h-13 rounded-lg shrink-0"
                  />
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-1">
                      <span className="text-xs font-bold text-zinc-100 truncate">
                        {op.name}
                      </span>
                    </div>
                    <div className="text-[10px] font-mono text-zinc-400 truncate mt-0.5">
                      {op.callsign} · {op.faction}
                    </div>
                    <div
                      className="text-[10px] font-semibold truncate mt-1"
                      style={{ color: op.appearance.trimHex }}
                    >
                      {op.specialtyTitle}
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* Right: Selected Operator Dossier */}
        <div className="lg:col-span-5 bg-[#1b1b1f] border border-white/[0.08] rounded-2xl p-3.5 flex flex-col justify-between gap-3 overflow-y-auto min-h-0">
          <div className="space-y-3">
            {/* Portrait & Identity */}
            <div className="flex items-start gap-3">
              <OperatorPortraitSvg
                appearance={selectedOp.appearance}
                label={`${selectedOp.name} portrait`}
                className="w-20 h-22 rounded-xl shrink-0"
              />
              <div className="min-w-0 flex-1">
                <div className="text-[10px] font-mono uppercase tracking-wider text-zinc-400">
                  Operator #{String(selectedOp.index).padStart(2, '0')} · {selectedOp.faction}
                </div>
                <h3 className="text-base font-extrabold text-zinc-100 truncate mt-0.5">
                  {selectedOp.name}
                </h3>
                <div className="text-xs font-mono text-zinc-300 mt-0.5">
                  {selectedOp.callsign} · {selectedOp.role}
                </div>
                <div className="text-[11px] font-mono text-zinc-400 mt-1">
                  Weapon: <span className="text-zinc-200">{selectedOp.signatureWeapon}</span>
                </div>
              </div>
            </div>

            {/* Specialized Skill Callout */}
            <div className="p-2.5 rounded-xl bg-[#141416] border border-white/[0.07] space-y-1">
              <div className="flex items-center justify-between gap-2">
                <span className="text-[10px] font-mono uppercase tracking-wider text-zinc-400">
                  Specialized Skill
                </span>
                <span
                  className="text-xs font-bold"
                  style={{ color: selectedOp.appearance.trimHex }}
                >
                  {selectedOp.specialtyTitle}
                </span>
              </div>
              <p className="text-xs text-zinc-200 leading-snug">
                {selectedOp.specialtySummary}
              </p>
              <p className="text-[11px] text-zinc-400 leading-snug">
                Trade-off: {selectedOp.tradeoffNote}
              </p>
            </div>

            {/* 4 Tabular Operator Stat Bars */}
            <div className="space-y-2 tabular-nums">
              {statBars.map(bar => {
                const Icon = bar.icon;
                return (
                  <div key={bar.label} className="space-y-1">
                    <div className="flex items-center justify-between text-[11px]">
                      <span className="flex items-center gap-1.5 text-zinc-200 font-medium">
                        <Icon size={12} style={{ color: bar.barHex }} />
                        <span>{bar.label}</span>
                      </span>
                      <span className="font-mono text-[10px] text-zinc-400">{bar.detail}</span>
                    </div>
                    <div className="h-1.5 w-full rounded-full bg-[#141416] overflow-hidden">
                      <div
                        className="h-full rounded-full transition-all duration-200"
                        style={{
                          width: `${bar.value}%`,
                          backgroundColor: bar.barHex,
                        }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Primary Deploy Action */}
          <button
            type="button"
            onClick={() => onDeploy(selectedOp.id)}
            className="w-full py-2.5 px-4 rounded-xl bg-[#649bd4] hover:bg-[#77ace2] text-zinc-950 font-bold text-xs flex items-center justify-center gap-2 whitespace-nowrap shrink-0 cursor-pointer transition-colors"
          >
            <Play size={14} />
            <span>
              {mode === 'online'
                ? `Deploy ${selectedOp.callsign} · Online`
                : `Deploy ${selectedOp.callsign} · Local Match`}
            </span>
          </button>
        </div>
      </div>
    </div>
  );
};
