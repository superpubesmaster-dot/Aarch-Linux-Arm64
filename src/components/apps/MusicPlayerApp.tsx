import React, { useState } from 'react';
import { Music, Play, Pause, SkipForward, SkipBack, Volume2, Radio, Disc } from 'lucide-react';
import { sound } from '../../utils/audio';

export const MusicPlayerApp: React.FC = () => {
  const [isPlaying, setIsPlaying] = useState(false);
  const [currentTrack, setCurrentTrack] = useState(0);

  const tracks = [
    { title: 'Arch ARM Startup Chime', artist: 'System Audio Core', duration: '0:03' },
    { title: 'Cyber Pulse Ambient', artist: 'PipeWire Synth Engine', duration: '0:45' },
    { title: 'Nordic Aurora Resonance', artist: 'Linux Audio Project', duration: '1:12' },
  ];

  const handlePlayToggle = () => {
    sound.playClick();
    if (!isPlaying) {
      sound.playStartup();
    }
    setIsPlaying(!isPlaying);
  };

  const handleTrackChange = (idx: number) => {
    sound.playClick();
    setCurrentTrack(idx);
    sound.playStartup();
    setIsPlaying(true);
  };

  return (
    <div className="flex-1 flex flex-col bg-[#18181b] text-zinc-100 select-none overflow-hidden">
      {/* Top Banner with Album Art & Visualizer */}
      <div className="p-6 bg-[#1e1e22] border-b border-white/[0.07] flex items-center gap-6 shrink-0">
        <div className="w-28 h-28 rounded-2xl bg-[#27272c] border border-white/[0.08] p-1.5 shadow-lg flex items-center justify-center shrink-0">
          <div className="w-full h-full rounded-xl bg-[#141416] flex items-center justify-center text-[#7eb3ed]">
            <Disc size={44} className={isPlaying ? 'animate-spin' : ''} />
          </div>
        </div>

        <div className="flex-1 min-w-0">
          <span className="text-[10px] text-[#7eb3ed] font-mono uppercase tracking-wider">
            Now Playing • Elisa Player (ARM64)
          </span>
          <h2 className="text-xl font-bold text-zinc-100 truncate mt-1">
            {tracks[currentTrack].title}
          </h2>
          <p className="text-xs text-zinc-400 font-medium">{tracks[currentTrack].artist}</p>

          {/* Equalizer bars */}
          <div className="flex items-end gap-1 h-6 mt-3">
            {[40, 80, 60, 95, 45, 75, 90, 50, 70, 85, 60, 40].map((h, i) => (
              <div
                key={i}
                style={{
                  height: isPlaying ? `${Math.max(15, (h + Math.sin(Date.now() / 200 + i) * 30))}%` : '20%',
                  transition: 'height 0.15s ease',
                }}
                className="w-1.5 bg-[#649bd4] rounded-full"
              />
            ))}
          </div>
        </div>
      </div>

      {/* Playlist */}
      <div className="flex-1 p-3 overflow-y-auto space-y-1 bg-[#18181b]">
        <span className="text-[10px] font-semibold text-zinc-500 uppercase tracking-wider px-2 py-1 block">
          Playlist
        </span>
        {tracks.map((t, idx) => {
          const isSelected = currentTrack === idx;
          return (
            <button
              key={t.title}
              type="button"
              onClick={() => handleTrackChange(idx)}
              className={`w-full flex items-center justify-between p-2.5 rounded-xl text-left transition-colors ${
                isSelected
                  ? 'bg-white/10 text-zinc-100 border border-white/[0.08]'
                  : 'hover:bg-white/[0.04] text-zinc-300'
              }`}
            >
              <div className="flex items-center gap-3 min-w-0">
                <Music size={14} className={isSelected ? 'text-[#7eb3ed]' : 'text-zinc-500'} />
                <div className="min-w-0">
                  <span className="text-xs font-semibold truncate block">{t.title}</span>
                  <span className="text-[10px] text-zinc-500 font-mono">{t.artist}</span>
                </div>
              </div>
              <span className="text-[11px] font-mono text-zinc-400">{t.duration}</span>
            </button>
          );
        })}
      </div>

      {/* Bottom Controls Bar */}
      <div className="h-14 bg-[#222226] border-t border-white/[0.07] px-4 flex items-center justify-between shrink-0">
        <div className="flex items-center gap-2">
          <button
            type="button"
            aria-label="Previous track"
            onClick={() => handleTrackChange((currentTrack - 1 + tracks.length) % tracks.length)}
            className="p-2 rounded-xl hover:bg-white/[0.06] text-zinc-400 hover:text-zinc-100 transition-colors"
          >
            <SkipBack size={16} />
          </button>
          <button
            type="button"
            aria-label={isPlaying ? 'Pause' : 'Play'}
            onClick={handlePlayToggle}
            className="p-2.5 rounded-xl bg-[#649bd4] hover:bg-[#77ace2] text-zinc-950 font-semibold transition-colors shadow-sm"
          >
            {isPlaying ? <Pause size={18} /> : <Play size={18} />}
          </button>
          <button
            type="button"
            aria-label="Next track"
            onClick={() => handleTrackChange((currentTrack + 1) % tracks.length)}
            className="p-2 rounded-xl hover:bg-white/[0.06] text-zinc-400 hover:text-zinc-100 transition-colors"
          >
            <SkipForward size={16} />
          </button>
        </div>

        <div className="flex items-center gap-2 text-xs font-mono text-zinc-400">
          <Volume2 size={15} className="text-[#7eb3ed]" />
          <span>Output: PipeWire / ALSA PCM</span>
        </div>
      </div>
    </div>
  );
};
