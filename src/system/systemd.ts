import { SystemdService } from '../types/system';

export const INITIAL_SERVICES: SystemdService[] = [
  {
    name: 'systemd-journald.service',
    description: 'Journal Service',
    loadState: 'loaded',
    activeState: 'active',
    subState: 'running',
    enabled: true,
    pid: 142,
  },
  {
    name: 'NetworkManager.service',
    description: 'Network Manager',
    loadState: 'loaded',
    activeState: 'active',
    subState: 'running',
    enabled: true,
    pid: 210,
  },
  {
    name: 'sddm.service',
    description: 'Simple Desktop Display Manager',
    loadState: 'loaded',
    activeState: 'active',
    subState: 'running',
    enabled: true,
    pid: 324,
  },
  {
    name: 'pipewire.service',
    description: 'PipeWire Multimedia Service',
    loadState: 'loaded',
    activeState: 'active',
    subState: 'running',
    enabled: true,
    pid: 512,
  },
  {
    name: 'sshd.service',
    description: 'OpenSSH Daemon for remote access',
    loadState: 'loaded',
    activeState: 'active',
    subState: 'running',
    enabled: true,
    pid: 580,
  },
  {
    name: 'bluetooth.service',
    description: 'Bluetooth service',
    loadState: 'loaded',
    activeState: 'inactive',
    subState: 'dead',
    enabled: false,
  },
  {
    name: 'cronie.service',
    description: 'Periodic Command Scheduler',
    loadState: 'loaded',
    activeState: 'active',
    subState: 'running',
    enabled: true,
    pid: 615,
  },
  {
    name: 'ufw.service',
    description: 'Uncomplicated Firewall',
    loadState: 'loaded',
    activeState: 'active',
    subState: 'running',
    enabled: true,
    pid: 670,
  },
  {
    name: 'gamemoded.service',
    description: 'Feral Interactive GameMode Performance Daemon',
    loadState: 'loaded',
    activeState: 'active',
    subState: 'running',
    enabled: true,
    pid: 388,
  },
  {
    name: 'amdgpu-powerd.service',
    description: 'RDNA 3 PCIe eGPU Thermal & Clock Governor',
    loadState: 'loaded',
    activeState: 'active',
    subState: 'running',
    enabled: true,
    pid: 394,
  },
];

export class SystemdManager {
  private services: SystemdService[];

  constructor() {
    this.services = JSON.parse(JSON.stringify(INITIAL_SERVICES));
  }

  public getServices(): SystemdService[] {
    return [...this.services];
  }

  public findService(name: string): SystemdService | undefined {
    const formatted = name.endsWith('.service') ? name : `${name}.service`;
    return this.services.find(s => s.name === formatted || s.name === name);
  }

  public startService(name: string): { success: boolean; message: string } {
    const s = this.findService(name);
    if (!s) return { success: false, message: `Failed to start ${name}: Unit ${name} not found.` };
    s.activeState = 'active';
    s.subState = 'running';
    s.pid = Math.floor(Math.random() * 800) + 1000;
    return { success: true, message: `Started ${s.name}.` };
  }

  public stopService(name: string): { success: boolean; message: string } {
    const s = this.findService(name);
    if (!s) return { success: false, message: `Failed to stop ${name}: Unit ${name} not found.` };
    if (s.name === 'systemd-journald.service') {
      return { success: false, message: `Cannot stop essential unit ${s.name}.` };
    }
    s.activeState = 'inactive';
    s.subState = 'dead';
    s.pid = undefined;
    return { success: true, message: `Stopped ${s.name}.` };
  }

  public restartService(name: string): { success: boolean; message: string } {
    const stopRes = this.stopService(name);
    if (!stopRes.success) return stopRes;
    return this.startService(name);
  }
}

export const systemd = new SystemdManager();
