import React, { useState } from 'react';
import {
  Search,
  Download,
  Trash2,
  RefreshCw,
  Package,
  CheckCircle2,
} from 'lucide-react';
import { PacmanPackage } from '../../types/system';
import { packageManager } from '../../system/packages';
import { sound } from '../../utils/audio';

interface PamacAppProps {
  onNotification?: (title: string, message: string, type: 'info' | 'success' | 'warning' | 'error') => void;
}

export const PamacApp: React.FC<PamacAppProps> = ({ onNotification }) => {
  const [activeTab, setActiveTab] = useState<'browse' | 'installed' | 'updates'>('browse');
  const [search, setSearch] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string>('All');
  const [packages, setPackages] = useState<PacmanPackage[]>(() => packageManager.getAllPackages());
  const [isProcessing, setIsProcessing] = useState(false);
  const [transactionLog, setTransactionLog] = useState<string[]>([]);

  const refreshList = () => {
    setPackages(packageManager.getAllPackages());
  };

  const handleInstall = (pkg: PacmanPackage) => {
    sound.playClick();
    setIsProcessing(true);
    setTransactionLog([
      `:: Resolving dependencies for ${pkg.name}...`,
      `:: Looking for conflicting packages...`,
      `Packages (1) ${pkg.name}-${pkg.version} (${pkg.architecture})`,
      `:: Proceed with installation? [Y/n] Y`,
      `(1/1) checking keys in keyring... [100%]`,
      `(1/1) downloading ${pkg.name}-${pkg.version}-aarch64.pkg.tar.zst...`,
      `(1/1) checking package integrity...`,
      `(1/1) installing ${pkg.name}...`,
      `:: Running ALPM post-transaction hooks...`,
      `[✓] Package '${pkg.name}' installed successfully!`,
    ]);

    setTimeout(() => {
      packageManager.installPackage(pkg.name);
      refreshList();
      setIsProcessing(false);
      sound.playNotification();
      onNotification?.(
        'Package Installed',
        `Successfully installed ${pkg.name} (${pkg.version}) on aarch64.`,
        'success'
      );
    }, 1200);
  };

  const handleRemove = (pkg: PacmanPackage) => {
    sound.playClick();
    setIsProcessing(true);
    setTransactionLog([
      `:: Checking dependencies for ${pkg.name}...`,
      `:: Removing ${pkg.name}-${pkg.version}...`,
      `:: Running ALPM post-transaction hooks...`,
      `[✓] Package '${pkg.name}' removed from system.`,
    ]);

    setTimeout(() => {
      const res = packageManager.removePackage(pkg.name);
      refreshList();
      setIsProcessing(false);
      sound.playWindowAction();
      if (res.success) {
        onNotification?.(
          'Package Removed',
          `Removed package ${pkg.name} from Arch Linux ARM.`,
          'info'
        );
      } else {
        onNotification?.('Removal Error', res.message, 'error');
      }
    }, 800);
  };

  const categories = ['All', 'System', 'Development', 'Utilities', 'Internet', 'Multimedia', 'Games'];

  const displayedPackages = packages.filter(pkg => {
    if (activeTab === 'installed' && !pkg.installed) return false;
    if (activeTab === 'updates') {
      return false;
    }

    const matchesSearch =
      pkg.name.toLowerCase().includes(search.toLowerCase()) ||
      pkg.description.toLowerCase().includes(search.toLowerCase());
    if (!matchesSearch) return false;

    if (selectedCategory === 'All') return true;
    return pkg.category === selectedCategory;
  });

  const installedCount = packages.filter(p => p.installed).length;

  return (
    <div className="flex-1 flex flex-col bg-[#18181b] text-zinc-100 select-none overflow-hidden">
      {/* Header Toolbar */}
      <div className="h-12 bg-[#222226] border-b border-white/[0.07] px-4 flex items-center justify-between shrink-0 gap-3">
        <div className="flex items-center gap-1">
          <button
            onClick={() => {
              sound.playClick();
              setActiveTab('browse');
            }}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors ${
              activeTab === 'browse'
                ? 'bg-white/10 text-zinc-100'
                : 'text-zinc-400 hover:text-zinc-200 hover:bg-white/[0.05]'
            }`}
          >
            Browse
          </button>
          <button
            onClick={() => {
              sound.playClick();
              setActiveTab('installed');
            }}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors flex items-center gap-1.5 ${
              activeTab === 'installed'
                ? 'bg-white/10 text-zinc-100'
                : 'text-zinc-400 hover:text-zinc-200 hover:bg-white/[0.05]'
            }`}
          >
            <span>Installed</span>
            <span className="text-[10px] px-1.5 py-0.2 rounded-full bg-white/[0.08] text-zinc-300 font-mono">
              {installedCount}
            </span>
          </button>
          <button
            onClick={() => {
              sound.playClick();
              setActiveTab('updates');
            }}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors flex items-center gap-1.5 ${
              activeTab === 'updates'
                ? 'bg-white/10 text-zinc-100'
                : 'text-zinc-400 hover:text-zinc-200 hover:bg-white/[0.05]'
            }`}
          >
            <span>Updates</span>
            <span className="text-[10px] px-1.5 py-0.2 rounded-full bg-emerald-500/15 text-emerald-300 font-mono">
              0
            </span>
          </button>
        </div>

        <div className="relative w-72">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-zinc-500" />
          <input
            type="text"
            value={search}
            onChange={e => setSearch(e.target.value)}
            placeholder="Search Arch packages or AUR..."
            className="w-full bg-[#18181b] border border-white/[0.08] rounded-xl pl-9 pr-3 py-1.5 text-xs text-white placeholder-zinc-500 focus:outline-none focus:border-[#7eb3ed]/60"
          />
        </div>
      </div>

      {/* Main Body */}
      <div className="flex-1 flex overflow-hidden">
        <div className="w-44 bg-[#141416] border-r border-white/[0.06] p-2.5 flex flex-col gap-1 overflow-y-auto shrink-0">
          <span className="text-[10px] font-semibold text-zinc-500 uppercase tracking-wider px-2 py-1">
            Categories
          </span>
          {categories.map(cat => (
            <button
              key={cat}
              onClick={() => {
                sound.playClick();
                setSelectedCategory(cat);
              }}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium text-left transition-colors ${
                selectedCategory === cat
                  ? 'bg-white/10 text-zinc-100 font-semibold'
                  : 'text-zinc-400 hover:bg-white/[0.05] hover:text-zinc-200'
              }`}
            >
              {cat}
            </button>
          ))}

          <div className="mt-auto p-2 border-t border-white/[0.06] text-[10px] text-zinc-500 font-mono">
            Repos: core, extra, alarm, aur<br />
            Arch Linux ARM aarch64
          </div>
        </div>

        {/* Packages Grid */}
        <div className="flex-1 p-4 overflow-y-auto bg-[#18181b]">
          {activeTab === 'updates' ? (
            <div className="h-full flex flex-col items-center justify-center text-center p-8 text-zinc-400">
              <CheckCircle2 size={44} className="text-emerald-400 mb-3" />
              <h3 className="text-base font-semibold text-zinc-100">Your system is up to date</h3>
              <p className="text-xs text-zinc-400 mt-1 max-w-sm">
                Arch Linux ARM rolling release is synchronized with the latest packages.
              </p>
            </div>
          ) : displayedPackages.length === 0 ? (
            <div className="h-full flex flex-col items-center justify-center text-center text-zinc-500">
              <Package size={36} className="opacity-30 text-zinc-400 mb-2" />
              <p className="text-xs">No packages found matching &quot;{search}&quot;</p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {displayedPackages.map(pkg => (
                <div
                  key={pkg.name}
                  className="p-3.5 rounded-xl bg-[#222226] border border-white/[0.07] hover:border-white/[0.14] flex flex-col justify-between gap-3 transition-colors"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-2.5 min-w-0 flex-1">
                      <div className="w-10 h-10 rounded-xl bg-[#2a2a30] border border-white/[0.06] flex items-center justify-center text-[#7eb3ed] shrink-0">
                        <Package size={20} />
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-2 min-w-0">
                          <span className="text-xs font-semibold text-zinc-100 truncate">
                            {pkg.name}
                          </span>
                          <span className="text-[10px] px-1.5 py-0.2 rounded bg-white/[0.06] text-zinc-400 font-mono shrink-0">
                            {pkg.architecture}
                          </span>
                        </div>
                        <span className="text-[10px] text-zinc-400 font-mono block truncate">{pkg.version} • {pkg.repo}</span>
                      </div>
                    </div>

                    <div className="shrink-0">
                      {pkg.installed ? (
                        <button
                          onClick={e => {
                            e.stopPropagation();
                            handleRemove(pkg);
                          }}
                          className="px-2.5 py-1 rounded-lg bg-[#2c2c32] hover:bg-red-500/20 hover:text-red-300 border border-white/[0.07] hover:border-red-500/30 text-zinc-300 text-xs font-medium flex items-center gap-1 transition-colors"
                        >
                          <Trash2 size={12} />
                          <span>Remove</span>
                        </button>
                      ) : (
                        <button
                          onClick={e => {
                            e.stopPropagation();
                            handleInstall(pkg);
                          }}
                          className="px-3 py-1 rounded-lg bg-[#649bd4] hover:bg-[#77ace2] text-zinc-950 text-xs font-semibold flex items-center gap-1 transition-colors"
                        >
                          <Download size={12} />
                          <span>Install</span>
                        </button>
                      )}
                    </div>
                  </div>

                  <p className="text-[11px] text-zinc-400 line-clamp-2 leading-relaxed">
                    {pkg.description}
                  </p>

                  <div className="flex items-center justify-between text-[10px] font-mono text-zinc-500 pt-2 border-t border-white/[0.06]">
                    <span>Category: {pkg.category}</span>
                    <span>Download Size: {pkg.size}</span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Package Transaction Progress Modal */}
      {isProcessing && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="w-[480px] bg-[#1e1e22] border border-white/[0.1] rounded-2xl p-5 shadow-2xl flex flex-col gap-3 font-mono">
            <div className="flex items-center gap-2 pb-2 border-b border-white/[0.07]">
              <RefreshCw size={16} className="text-[#7eb3ed] animate-spin" />
              <span className="text-xs font-semibold text-zinc-100 uppercase tracking-wider">
                Pacman ALPM Transaction in Progress
              </span>
            </div>

            <div className="bg-[#141416] rounded-xl p-3 max-h-48 overflow-y-auto text-[11px] text-zinc-300 space-y-1 border border-white/[0.06]">
              {transactionLog.map((line, i) => (
                <div key={i}>{line}</div>
              ))}
            </div>

            <div className="w-full bg-[#2a2a30] rounded-full h-1.5 overflow-hidden">
              <div className="bg-[#649bd4] h-full w-2/3 animate-pulse" />
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
