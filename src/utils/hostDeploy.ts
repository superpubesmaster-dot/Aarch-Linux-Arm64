import { BuildVariant, sanitizeProjectSlug } from './androidIde';

export interface NamespaceValidationResult {
  valid: boolean;
  reason?: string;
}

export interface HostDeployGuide {
  termuxScript: string;
  wirelessAdbSteps: string[];
  safeguards: string[];
}

export interface WebUsbProbeResult {
  supported: boolean;
  connected: boolean;
  deviceName?: string;
  serialNumber?: string;
  vendorIdHex?: string;
  message: string;
}

export const ADB_USB_FILTERS = [
  { classCode: 0xff, subclassCode: 0x42, protocolCode: 0x01 },
] as const;

const RESERVED_SYSTEM_PREFIXES = [
  'android',
  'com.android.',
  'com.google.android.',
  'system.',
];

/**
 * Ensures an exported Android applicationId is valid reverse-DNS and never
 * impersonates privileged Android OS or system vendor namespaces.
 */
export function validateAppNamespaceForInstall(applicationId: string): NamespaceValidationResult {
  const trimmed = applicationId.trim().toLowerCase();
  if (!trimmed) {
    return { valid: false, reason: 'Application ID cannot be empty.' };
  }
  if (!/^[a-z][a-z0-9_]*(\.[a-z][a-z0-9_]*)+$/.test(trimmed)) {
    return {
      valid: false,
      reason: 'Application ID must be valid reverse-DNS (e.g. org.archarm.myapp).',
    };
  }
  for (const prefix of RESERVED_SYSTEM_PREFIXES) {
    if (trimmed === prefix || trimmed.startsWith(prefix)) {
      return {
        valid: false,
        reason: `Namespace '${trimmed}' is reserved for OS/system packages and blocked for safety.`,
      };
    }
  }
  return { valid: true };
}

/**
 * Strips leading slashes and blocks path-traversal segments so client-generated
 * ZIP archives can never write outside their target project folder on extraction.
 */
export function sanitizeArchiveEntryPath(relPath: string): string | null {
  const cleaned = relPath.replace(/\\/g, '/').replace(/^\/+/, '').trim();
  if (!cleaned || cleaned.includes('\0')) return null;
  const parts = cleaned.split('/').filter(Boolean);
  if (parts.length === 0) return null;
  if (parts.some(p => p === '.' || p === '..')) return null;
  return parts.join('/');
}

const CRC32_TABLE = (() => {
  const table = new Uint32Array(256);
  for (let i = 0; i < 256; i++) {
    let c = i;
    for (let j = 0; j < 8; j++) {
      c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    }
    table[i] = c >>> 0;
  }
  return table;
})();

function crc32(bytes: Uint8Array): number {
  let crc = 0xffffffff;
  for (let i = 0; i < bytes.length; i++) {
    crc = CRC32_TABLE[(crc ^ bytes[i]) & 0xff] ^ (crc >>> 8);
  }
  return (crc ^ 0xffffffff) >>> 0;
}

/**
 * Generates a valid standard PKZIP archive 100% locally in browser memory
 * without uploading source code or accessing host device storage.
 */
export function buildGradleProjectZip(
  projectSlug: string,
  files: Record<string, string>
): Uint8Array {
  const safeRoot = sanitizeProjectSlug(projectSlug);
  const encoder = new TextEncoder();

  const localChunks: Uint8Array[] = [];
  const centralChunks: Uint8Array[] = [];
  let offset = 0;
  let entryCount = 0;

  const sortedPaths = Object.keys(files).sort((a, b) => a.localeCompare(b));

  for (const rawPath of sortedPaths) {
    const safeRel = sanitizeArchiveEntryPath(rawPath);
    if (!safeRel) continue;

    const fullEntryName = `${safeRoot}/${safeRel}`;
    const nameBytes = encoder.encode(fullEntryName);
    const dataBytes = encoder.encode(files[rawPath] ?? '');
    const checksum = crc32(dataBytes);

    // Local File Header (30 bytes + name)
    const lfh = new Uint8Array(30 + nameBytes.length);
    const lfhView = new DataView(lfh.buffer);
    lfhView.setUint32(0, 0x04034b50, true); // PK\x03\x04
    lfhView.setUint16(4, 20, true); // version needed 2.0
    lfhView.setUint16(6, 0x0800, true); // UTF-8 filename flag
    lfhView.setUint16(8, 0, true); // compression: 0 (store)
    lfhView.setUint16(10, 0, true); // mod time
    lfhView.setUint16(12, 0x5421, true); // mod date
    lfhView.setUint32(14, checksum, true);
    lfhView.setUint32(18, dataBytes.length, true);
    lfhView.setUint32(22, dataBytes.length, true);
    lfhView.setUint16(26, nameBytes.length, true);
    lfhView.setUint16(28, 0, true);
    lfh.set(nameBytes, 30);

    // Central Directory Header (46 bytes + name)
    const cdh = new Uint8Array(46 + nameBytes.length);
    const cdhView = new DataView(cdh.buffer);
    cdhView.setUint32(0, 0x02014b50, true); // PK\x01\x02
    cdhView.setUint16(4, 20, true); // version made by
    cdhView.setUint16(6, 20, true); // version needed
    cdhView.setUint16(8, 0x0800, true); // UTF-8 flag
    cdhView.setUint16(10, 0, true); // store
    cdhView.setUint16(12, 0, true);
    cdhView.setUint16(14, 0x5421, true);
    cdhView.setUint32(16, checksum, true);
    cdhView.setUint32(20, dataBytes.length, true);
    cdhView.setUint32(24, dataBytes.length, true);
    cdhView.setUint16(28, nameBytes.length, true);
    cdhView.setUint16(30, 0, true);
    cdhView.setUint16(32, 0, true);
    cdhView.setUint16(34, 0, true);
    cdhView.setUint16(36, 0, true);
    cdhView.setUint32(38, 0, true);
    cdhView.setUint32(42, offset, true);
    cdh.set(nameBytes, 46);

    localChunks.push(lfh, dataBytes);
    centralChunks.push(cdh);
    offset += lfh.length + dataBytes.length;
    entryCount++;
  }

  let centralSize = 0;
  for (const c of centralChunks) centralSize += c.length;

  // End of Central Directory Record (22 bytes)
  const eocd = new Uint8Array(22);
  const eocdView = new DataView(eocd.buffer);
  eocdView.setUint32(0, 0x06054b50, true); // PK\x05\x06
  eocdView.setUint16(4, 0, true);
  eocdView.setUint16(6, 0, true);
  eocdView.setUint16(8, entryCount, true);
  eocdView.setUint16(10, entryCount, true);
  eocdView.setUint32(12, centralSize, true);
  eocdView.setUint32(16, offset, true);
  eocdView.setUint16(20, 0, true);

  const totalSize = offset + centralSize + eocd.length;
  const archive = new Uint8Array(totalSize);
  let cursor = 0;
  for (const chunk of localChunks) {
    archive.set(chunk, cursor);
    cursor += chunk.length;
  }
  for (const chunk of centralChunks) {
    archive.set(chunk, cursor);
    cursor += chunk.length;
  }
  archive.set(eocd, cursor);
  return archive;
}

/**
 * Generates non-privileged Wireless Debugging and Termux commands so the developer
 * can build & launch their isolated app directly on an Android host phone.
 */
export function generateHostDeployGuide(
  projectSlug: string,
  applicationId: string,
  variant: BuildVariant
): HostDeployGuide {
  const safeSlug = sanitizeProjectSlug(projectSlug);
  const gradleTask = variant === 'release' ? 'installRelease' : 'installDebug';

  const termuxScript = [
    `# Run inside Termux on your Android host phone (non-root)`,
    `pkg update && pkg install -y openjdk-21 gradle android-tools unzip`,
    `unzip -q ~/storage/downloads/${safeSlug}-arm64-src.zip -d ~/projects`,
    `cd ~/projects/${safeSlug}`,
    `# Enable Settings > Developer Options > Wireless Debugging, then pair once:`,
    `adb pair 127.0.0.1:<PAIR_PORT>`,
    `adb connect 127.0.0.1:<CONNECT_PORT>`,
    `gradle ${gradleTask}`,
    `adb shell am start -n ${applicationId}/.MainActivity`,
  ].join('\n');

  const wirelessAdbSteps = [
    `Open Settings -> Developer Options -> Wireless Debugging on your phone.`,
    `Pair explicitly using Android's one-time 6-digit pairing code (adb pair <ip>:<port>).`,
    `Install strictly into your isolated app namespace (${applicationId}) via gradle ${gradleTask}.`,
  ];

  const safeguards = [
    `100% client-side archive generation: project source never leaves your browser.`,
    `Isolated Android UID: installs strictly under ${applicationId} with zero access to other apps or private user storage.`,
    `OS-gated authorization: Android requires explicit screen confirmation (Wireless Pairing or USB RSA trust) before any ADB command executes.`,
  ];

  return { termuxScript, wirelessAdbSteps, safeguards };
}

/**
 * Requests explicit user-approved access to an Android ADB USB device via WebUSB.
 * Never scans devices silently in the background or reads personal storage.
 */
export async function requestWebUsbAdbDevice(): Promise<WebUsbProbeResult> {
  const nav = typeof navigator !== 'undefined' ? (navigator as Navigator & { usb?: any }) : undefined;
  if (!nav || !nav.usb || typeof nav.usb.requestDevice !== 'function') {
    return {
      supported: false,
      connected: false,
      message:
        'WebUSB ADB is unavailable in this browser/context. Use Native Fullscreen Host Preview or Local Gradle Export + Wireless Debugging instead.',
    };
  }

  try {
    const device = await nav.usb.requestDevice({ filters: [...ADB_USB_FILTERS] });
    const vendorHex =
      typeof device?.vendorId === 'number'
        ? `0x${device.vendorId.toString(16).padStart(4, '0')}`
        : 'unknown';
    return {
      supported: true,
      connected: true,
      deviceName: device?.productName || 'Android ADB Device',
      serialNumber: device?.serialNumber || 'Authorized per-session',
      vendorIdHex: vendorHex,
      message: `Hardware USB interface authorized (${device?.productName || 'Android Device'}). Confirm the RSA trust prompt on the target phone screen to deploy ${'APK'}.`,
    };
  } catch (err: any) {
    const isCancel = err?.name === 'NotFoundError';
    return {
      supported: true,
      connected: false,
      message: isCancel
        ? 'No USB-OTG Android device was selected or USB debugging is disabled on the target device.'
        : `WebUSB connection declined or blocked by browser policy (${err?.message || 'Permission denied'}).`,
    };
  }
}
