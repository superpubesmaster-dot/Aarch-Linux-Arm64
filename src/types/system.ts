/**
 * Arch Linux ARM (aarch64) Types Definition
 */

export interface FSNode {
  path: string;
  name: string;
  type: 'file' | 'dir';
  content?: string;
  size: number;
  permissions: string;
  owner: string;
  group: string;
  modified: string;
  icon?: string;
}

export interface PacmanPackage {
  name: string;
  version: string;
  description: string;
  repo: 'core' | 'extra' | 'alarm' | 'aur';
  architecture: 'aarch64' | 'any';
  size: string;
  installed: boolean;
  installDate?: string;
  dependencies?: string[];
  category: 'System' | 'Development' | 'Utilities' | 'Internet' | 'Multimedia' | 'Games' | 'Desktop';
  icon?: string;
  commandName?: string;
  isApp?: boolean;
}

export interface SystemProcess {
  pid: number;
  user: string;
  cpu: number;
  mem: number;
  vsz: number;
  rss: number;
  tty: string;
  stat: string;
  start: string;
  time: string;
  command: string;
  name: string;
  isKillable?: boolean;
}

export interface SystemdService {
  name: string;
  description: string;
  loadState: 'loaded' | 'not-found';
  activeState: 'active' | 'inactive' | 'failed';
  subState: 'running' | 'dead' | 'exited';
  enabled: boolean;
  pid?: number;
}

export interface CpuCoreStats {
  id: number;
  usage: number; // 0 to 100
  freqMHz: number;
  tempC: number;
}

export type GpuPowerProfile = 'balanced' | 'performance' | 'overdrive';

export interface GpuStats {
  model: string;
  architecture: string;
  driver: string;
  api: string;
  bus: string;
  usage: number; // 0 to 100
  coreClockMHz: number;
  maxClockMHz: number;
  memClockMHz: number;
  vramUsedMB: number;
  vramTotalMB: number;
  powerWatts: number;
  maxPowerWatts: number;
  tempC: number;
  fanRpm: number;
  powerProfile: GpuPowerProfile;
  gameModeActive: boolean;
  shaderUnits: number;
  tflops: number;
}

export interface HardwareInfo {
  architecture: string;
  cpuModel: string;
  cpuCores: number;
  gpuModel: string;
  vramTotalMB: number;
  totalRamMB: number;
  usedRamMB: number;
  totalDiskGB: number;
  usedDiskGB: number;
  kernelVersion: string;
  hostname: string;
  uptimeSeconds: number;
  temperatureC: number;
}

export interface DesktopWindow {
  id: string;
  appId: string;
  title: string;
  icon: string;
  isOpen: boolean;
  isMinimized: boolean;
  isMaximized: boolean;
  x: number;
  y: number;
  width: number;
  height: number;
  zIndex: number;
  customData?: Record<string, any>;
}

export interface DesktopShortcut {
  id: string;
  title: string;
  icon: string;
  appId: string;
  filePath?: string;
  x?: number;
  y?: number;
}

export interface SystemNotification {
  id: string;
  title: string;
  message: string;
  timestamp: string;
  type: 'info' | 'success' | 'warning' | 'error';
  appIcon?: string;
  read: boolean;
}
