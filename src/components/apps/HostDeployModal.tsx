import React, { useMemo, useState } from 'react';
import {
  ShieldCheck,
  Smartphone,
  Download,
  Copy,
  Check,
  Maximize2,
  Usb,
  X,
  Lock,
  Terminal,
} from 'lucide-react';
import { BuildVariant, ParsedAppPreview, sanitizeProjectSlug } from '../../utils/androidIde';
import {
  WebUsbProbeResult,
  buildGradleProjectZip,
  generateHostDeployGuide,
  requestWebUsbAdbDevice,
  validateAppNamespaceForInstall,
} from '../../utils/hostDeploy';
import { sound } from '../../utils/audio';

interface HostDeployModalProps {
  isOpen: boolean;
  onClose: () => void;
  projectSlug: string;
  filesMap: Record<string, string>;
  preview: ParsedAppPreview;
  variant: BuildVariant;
  onLaunchHostFullscreen: () => void;
  onLogMessage: (level: 'I' | 'W' | 'E' | 'D', tag: string, msg: string) => void;
  onNotify?: (title: string, message: string, type?: 'info' | 'success' | 'warning' | 'error') => void;
}

export const HostDeployModal: React.FC<HostDeployModalProps> = ({
  isOpen,
  onClose,
  projectSlug,
  filesMap,
  preview,
  variant,
  onLaunchHostFullscreen,
  onLogMessage,
  onNotify,
}) => {
  const [copiedScript, setCopiedScript] = useState(false);
  const [usbResult, setUsbResult] = useState<WebUsbProbeResult | null>(null);
  const [usbBusy, setUsbBusy] = useState(false);

  const namespaceCheck = useMemo(
    () => validateAppNamespaceForInstall(preview.applicationId),
    [preview.applicationId]
  );

  const guide = useMemo(
    () => generateHostDeployGuide(projectSlug, preview.applicationId, variant),
    [projectSlug, preview.applicationId, variant]
  );

  if (!isOpen) return null;

  const handleExportZip = () => {
    sound.playClick();
    if (!namespaceCheck.valid) {
      onNotify?.('Export Blocked', namespaceCheck.reason || 'Invalid package namespace.', 'error');
      return;
    }

    const zipBytes = buildGradleProjectZip(projectSlug, filesMap);
    const blob = new Blob([zipBytes.buffer as ArrayBuffer], { type: 'application/zip' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    const filename = `${sanitizeProjectSlug(projectSlug)}-arm64-src.zip`;
    link.href = url;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    setTimeout(() => URL.revokeObjectURL(url), 1000);

    onLogMessage('I', 'HostDeploy', `Exported local Gradle archive ${filename} (${Math.round(zipBytes.length / 1024)} KB) with 0 server uploads.`);
    onNotify?.('Project Bundle Exported', `${filename} generated locally in browser memory.`, 'success');
  };

  const handleCopyScript = async () => {
    sound.playClick();
    try {
      await navigator.clipboard.writeText(guide.termuxScript);
      setCopiedScript(true);
      setTimeout(() => setCopiedScript(false), 1800);
    } catch {
      onNotify?.('Clipboard Notice', 'Select and copy the Termux / Wireless ADB script manually.', 'info');
    }
  };

  const handleProbeUsb = async () => {
    sound.playClick();
    setUsbBusy(true);
    const res = await requestWebUsbAdbDevice();
    setUsbResult(res);
    setUsbBusy(false);
    onLogMessage(
      res.connected ? 'I' : 'W',
      'WebUSB-ADB',
      res.message
    );
  };

  return (
    <div
      onClick={onClose}
      className="absolute inset-0 z-30 bg-black/65 flex items-center justify-center p-4"
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Deploy to Host Phone"
        onClick={e => e.stopPropagation()}
        className="w-full max-w-2xl max-h-full bg-[#1b1b1f] border border-white/[0.1] rounded-xl shadow-2xl flex flex-col overflow-hidden"
      >
        {/* Header */}
        <div className="px-5 py-3.5 bg-[#202026] border-b border-white/[0.08] flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <ShieldCheck size={18} className="text-emerald-400 shrink-0" />
            <div>
              <h2 className="text-sm font-semibold text-zinc-100">
                Deploy to Host Phone Environment
              </h2>
              <p className="text-[11px] text-zinc-400">
                Sandboxed native execution & local-only export — zero personal data access
              </p>
            </div>
          </div>
          <button
            type="button"
            aria-label="Close Host Deploy dialog"
            onClick={onClose}
            className="p-1.5 rounded-lg hover:bg-white/[0.08] text-zinc-400 hover:text-zinc-100 cursor-pointer"
          >
            <X size={16} />
          </button>
        </div>

        {/* Scrollable Body */}
        <div className="flex-1 overflow-y-auto p-5 space-y-4">
          {/* Privacy & Isolation Policy Banner */}
          <div className="rounded-xl bg-[#141417] border border-emerald-500/25 p-3.5 space-y-2">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-semibold text-emerald-300 flex items-center gap-1.5">
                <Lock size={13} />
                Verified Zero-Compromise Isolation
              </span>
              <span
                className={`text-[11px] font-mono ${
                  namespaceCheck.valid ? 'text-zinc-400' : 'text-rose-400'
                }`}
              >
                UID Namespace: {preview.applicationId}
              </span>
            </div>
            <ul className="space-y-1 text-[11px] text-zinc-300">
              {guide.safeguards.map((item, idx) => (
                <li key={idx} className="flex items-start gap-2">
                  <span className="text-emerald-400 font-bold">•</span>
                  <span>{item}</span>
                </li>
              ))}
            </ul>
            {!namespaceCheck.valid && (
              <div className="mt-1.5 text-[11px] text-rose-300 font-medium">
                Warning: {namespaceCheck.reason}
              </div>
            )}
          </div>

          {/* Channel 1: Instant Sandboxed Fullscreen on Host Device */}
          <div className="rounded-xl bg-[#212127] border border-white/[0.08] p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="space-y-1">
              <div className="text-xs font-semibold text-zinc-100 flex items-center gap-1.5">
                <Smartphone size={14} className="text-[#7eb3ed]" />
                <span>1. Launch Native on Host Screen (Sandboxed)</span>
              </div>
              <p className="text-[11px] text-zinc-400 leading-relaxed">
                Runs your compiled Compose interface full-screen directly on your host phone display
                for native touch & viewport testing without requesting any device permissions.
              </p>
            </div>
            <button
              type="button"
              onClick={() => {
                sound.playClick();
                onLaunchHostFullscreen();
                onClose();
              }}
              className="px-3.5 py-2 rounded-lg bg-[#4ade80] hover:bg-[#65e896] text-zinc-950 font-semibold text-xs flex items-center gap-1.5 shrink-0 cursor-pointer transition-colors"
            >
              <Maximize2 size={13} />
              <span>Launch Native Screen</span>
            </button>
          </div>

          {/* Channel 2: 100% Local Gradle .zip + Wireless ADB / Termux */}
          <div className="rounded-xl bg-[#212127] border border-white/[0.08] p-4 space-y-3">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="space-y-1">
                <div className="text-xs font-semibold text-zinc-100 flex items-center gap-1.5">
                  <Terminal size={14} className="text-amber-300" />
                  <span>2. Local Gradle Project Export + Wireless ADB / Termux</span>
                </div>
                <p className="text-[11px] text-zinc-400">
                  Packages your Kotlin/Compose project as a local .zip (0 server uploads) to compile
                  & install natively via Android Wireless Debugging under its own isolated app ID.
                </p>
              </div>
              <button
                type="button"
                onClick={handleExportZip}
                disabled={!namespaceCheck.valid}
                className="px-3.5 py-2 rounded-lg bg-[#649bd4] hover:bg-[#77ace2] disabled:opacity-45 text-zinc-950 font-semibold text-xs flex items-center gap-1.5 shrink-0 cursor-pointer transition-colors"
              >
                <Download size={13} />
                <span>Download Gradle .zip</span>
              </button>
            </div>

            <div className="rounded-lg bg-[#141417] border border-white/[0.06] p-2.5 space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-[10.5px] font-mono text-zinc-400 uppercase tracking-wide">
                  On-Device Termux / Wireless ADB ({variant})
                </span>
                <button
                  type="button"
                  onClick={handleCopyScript}
                  className="px-2 py-1 rounded bg-[#27272e] hover:bg-[#32323b] text-[11px] text-zinc-200 flex items-center gap-1 cursor-pointer"
                >
                  {copiedScript ? <Check size={11} className="text-emerald-400" /> : <Copy size={11} />}
                  <span>{copiedScript ? 'Copied' : 'Copy Commands'}</span>
                </button>
              </div>
              <pre className="text-[11px] font-mono text-zinc-300 overflow-x-auto leading-relaxed whitespace-pre">
                {guide.termuxScript}
              </pre>
            </div>
          </div>

          {/* Channel 3: WebUSB Hardware ADB Bridge */}
          <div className="rounded-xl bg-[#212127] border border-white/[0.08] p-4 space-y-2.5">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="space-y-1">
                <div className="text-xs font-semibold text-zinc-100 flex items-center gap-1.5">
                  <Usb size={14} className="text-[#7eb3ed]" />
                  <span>3. WebUSB Hardware ADB Bridge (USB-OTG)</span>
                </div>
                <p className="text-[11px] text-zinc-400">
                  Requests an explicit hardware ADB device prompt for USB-connected Android phones.
                  Never scans storage or background devices without your approval.
                </p>
              </div>
              <button
                type="button"
                onClick={handleProbeUsb}
                disabled={usbBusy}
                className="px-3.5 py-2 rounded-lg bg-[#2a2a32] hover:bg-[#34343e] border border-white/[0.08] text-xs font-medium text-zinc-100 flex items-center gap-1.5 shrink-0 cursor-pointer transition-colors"
              >
                <Usb size={13} className="text-[#7eb3ed]" />
                <span>{usbBusy ? 'Prompting...' : 'Connect USB-OTG Device'}</span>
              </button>
            </div>

            {usbResult && (
              <div
                className={`rounded-lg p-2.5 text-[11px] border ${
                  usbResult.connected
                    ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-200'
                    : 'bg-[#141417] border-white/[0.06] text-zinc-300'
                }`}
              >
                <div className="font-medium">
                  {usbResult.connected
                    ? `${usbResult.deviceName} (${usbResult.vendorIdHex})`
                    : 'Hardware Probe Status'}
                </div>
                <div className="opacity-85 mt-0.5">{usbResult.message}</div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
