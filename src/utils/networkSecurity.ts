export interface UrlValidationResult {
  valid: boolean;
  url?: URL;
  reason?: string;
}

export interface SafeDocBlock {
  type: 'heading' | 'paragraph' | 'listItem' | 'code';
  level?: 1 | 2 | 3;
  text: string;
}

export interface SafeDocLink {
  text: string;
  href: string;
}

export interface SafeParsedDocument {
  title: string;
  description: string;
  canonicalUrl?: string;
  blocks: SafeDocBlock[];
  links: SafeDocLink[];
}

const BLOCKED_HOSTNAMES = new Set([
  'localhost',
  'localhost.localdomain',
  'ip6-localhost',
  'ip6-loopback',
  'metadata.google.internal',
  'metadata',
  '0.0.0.0',
]);

function parseIpv4Parts(ip: string): number[] | null {
  const parts = ip.split('.');
  if (parts.length !== 4) return null;
  const nums: number[] = [];
  for (const part of parts) {
    if (!/^\d{1,3}$/.test(part)) return null;
    const n = Number(part);
    if (!Number.isInteger(n) || n < 0 || n > 255) return null;
    nums.push(n);
  }
  return nums;
}

export function isPrivateOrReservedIp(rawIp: string): boolean {
  const ip = rawIp.trim().toLowerCase().replace(/^\[|\]$/g, '');
  if (!ip) return true;

  // Strip IPv6 zone index if present (e.g. fe80::1%eth0)
  const cleanIp = ip.split('%')[0];

  // IPv4-mapped IPv6 addresses (e.g. ::ffff:127.0.0.1 or ::ffff:7f00:1)
  if (cleanIp.startsWith('::ffff:')) {
    const mapped = cleanIp.slice(7);
    if (mapped.includes('.')) {
      return isPrivateOrReservedIp(mapped);
    }
    const hexMatch = /^([0-9a-f]{1,4}):([0-9a-f]{1,4})$/.exec(mapped);
    if (hexMatch) {
      const hi = parseInt(hexMatch[1], 16);
      const lo = parseInt(hexMatch[2], 16);
      const v4 = `${(hi >> 8) & 0xff}.${hi & 0xff}.${(lo >> 8) & 0xff}.${lo & 0xff}`;
      return isPrivateOrReservedIp(v4);
    }
    return true;
  }

  const v4 = parseIpv4Parts(cleanIp);
  if (v4) {
    const [a, b, c] = v4;
    if (a === 0) return true; // 0.0.0.0/8 ("this" network)
    if (a === 10) return true; // 10.0.0.0/8 RFC1918
    if (a === 100 && b >= 64 && b <= 127) return true; // 100.64.0.0/10 CGNAT
    if (a === 127) return true; // 127.0.0.0/8 loopback
    if (a === 169 && b === 254) return true; // 169.254.0.0/16 link-local / cloud metadata
    if (a === 172 && b >= 16 && b <= 31) return true; // 172.16.0.0/12 RFC1918
    if (a === 192 && b === 0 && c === 0) return true; // 192.0.0.0/24 IETF protocol
    if (a === 192 && b === 0 && c === 2) return true; // 192.0.2.0/24 TEST-NET-1
    if (a === 192 && b === 168) return true; // 192.168.0.0/16 RFC1918
    if (a === 198 && (b === 18 || b === 19)) return true; // 198.18.0.0/15 benchmarking
    if (a === 198 && b === 51 && c === 100) return true; // 198.51.100.0/24 TEST-NET-2
    if (a === 203 && b === 0 && c === 113) return true; // 203.0.113.0/24 TEST-NET-3
    if (a >= 224) return true; // 224.0.0.0/4 multicast + 240.0.0.0/4 reserved + broadcast
    return false;
  }

  // IPv6 checks
  if (cleanIp.includes(':')) {
    if (cleanIp === '::' || cleanIp === '::1') return true;
    // Unspecified expanded
    if (/^(0+:){7}0+$/.test(cleanIp) || /^(0+:){7}0*1$/.test(cleanIp)) return true;

    const firstGroup = cleanIp.split(':')[0] || '0';
    const firstVal = parseInt(firstGroup, 16);
    if (!Number.isNaN(firstVal)) {
      // fc00::/7 unique local addresses (fc00..fdff)
      if ((firstVal & 0xfe00) === 0xfc00) return true;
      // fe80::/10 link-local
      if ((firstVal & 0xffc0) === 0xfe80) return true;
      // ff00::/8 multicast
      if ((firstVal & 0xff00) === 0xff00) return true;
      // 2001:db8::/32 documentation
      if (cleanIp.startsWith('2001:db8:') || cleanIp.startsWith('2001:0db8:')) return true;
    }
    return false;
  }

  return false;
}

export function isLocalOrInternalHostname(rawHostname: string): boolean {
  const host = rawHostname.trim().toLowerCase().replace(/^\[|\]$/g, '').replace(/\.$/, '');
  if (!host) return true;
  if (BLOCKED_HOSTNAMES.has(host)) return true;
  if (
    host.endsWith('.localhost') ||
    host.endsWith('.local') ||
    host.endsWith('.internal') ||
    host.endsWith('.arpa')
  ) {
    return true;
  }
  if (isPrivateOrReservedIp(host)) return true;
  return false;
}

export function validatePublicUrl(rawUrl: string): UrlValidationResult {
  const trimmed = rawUrl.trim();
  if (!trimmed || trimmed.length > 2048) {
    return { valid: false, reason: 'Enter a valid URL under 2048 characters.' };
  }

  let parsed: URL;
  try {
    parsed = new URL(trimmed);
  } catch {
    return { valid: false, reason: 'Malformed URL.' };
  }

  if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
    return { valid: false, reason: `Unsupported protocol "${parsed.protocol}". Only http and https are allowed.` };
  }

  if (parsed.username || parsed.password) {
    return { valid: false, reason: 'Embedded credentials in URLs are not allowed.' };
  }

  const host = parsed.hostname.toLowerCase().replace(/^\[|\]$/g, '');
  if (!host || isLocalOrInternalHostname(host)) {
    return { valid: false, reason: 'Access to local or private network addresses is restricted.' };
  }

  // Must either be an IPv4/IPv6 public literal or a domain with a dot
  const isIpLiteral = parseIpv4Parts(host) !== null || host.includes(':');
  if (!isIpLiteral && !host.includes('.')) {
    return { valid: false, reason: 'Hostname must include a valid domain suffix.' };
  }

  return { valid: true, url: parsed };
}

export function validateHostnameOrIpTarget(rawHost: string): { valid: boolean; host?: string; reason?: string } {
  const trimmed = rawHost.trim();
  if (!trimmed || trimmed.length > 253) {
    return { valid: false, reason: 'Invalid hostname.' };
  }

  // Allow URL input by extracting hostname cleanly if user pasted a URL
  let candidate = trimmed;
  if (candidate.includes('://')) {
    const check = validatePublicUrl(candidate);
    if (!check.valid || !check.url) {
      return { valid: false, reason: check.reason || 'Invalid target host.' };
    }
    candidate = check.url.hostname;
  }

  const host = candidate.toLowerCase().replace(/^\[|\]$/g, '').replace(/\.$/, '');
  if (isLocalOrInternalHostname(host)) {
    return { valid: false, reason: 'Local or private network targets are restricted.' };
  }

  const validHostname = /^[a-z0-9]([a-z0-9-]{0,61}[a-z0-9])?(\.[a-z0-9]([a-z0-9-]{0,61}[a-z0-9])?)+$/;
  const validIpv4 = parseIpv4Parts(host) !== null;
  const validIpv6 = /^[0-9a-f:]+$/.test(host) && host.includes(':');

  if (!validHostname.test(host) && !validIpv4 && !validIpv6) {
    return { valid: false, reason: `Invalid host format: ${host}` };
  }

  return { valid: true, host };
}

export function sanitizeLinkHref(rawHref: string, baseUrl: string): string | null {
  const trimmed = rawHref.trim();
  if (!trimmed || trimmed.startsWith('#')) return null;

  const lower = trimmed.toLowerCase();
  if (
    lower.startsWith('javascript:') ||
    lower.startsWith('data:') ||
    lower.startsWith('vbscript:') ||
    lower.startsWith('mailto:') ||
    lower.startsWith('tel:')
  ) {
    return null;
  }

  try {
    const resolved = new URL(trimmed, baseUrl);
    const checked = validatePublicUrl(resolved.toString());
    return checked.valid && checked.url ? checked.url.toString() : null;
  } catch {
    return null;
  }
}

export function decodeHtmlEntities(input: string): string {
  return input
    .replace(/&nbsp;/gi, ' ')
    .replace(/&amp;/gi, '&')
    .replace(/&lt;/gi, '<')
    .replace(/&gt;/gi, '>')
    .replace(/&quot;/gi, '"')
    .replace(/&#39;|&apos;/gi, "'")
    .replace(/&mdash;/gi, '—')
    .replace(/&ndash;/gi, '–')
    .replace(/&middot;/gi, '·')
    .replace(/&#(\d+);/g, (_, num) => {
      const code = Number(num);
      return Number.isFinite(code) && code > 0 && code < 0x10ffff ? String.fromCodePoint(code) : '';
    })
    .replace(/&#x([0-9a-f]+);/gi, (_, hex) => {
      const code = parseInt(hex, 16);
      return Number.isFinite(code) && code > 0 && code < 0x10ffff ? String.fromCodePoint(code) : '';
    });
}

function stripTagsToText(fragment: string): string {
  return decodeHtmlEntities(fragment.replace(/<[^>]+>/g, ' '))
    .replace(/\s+/g, ' ')
    .trim();
}

export function parseHtmlToSafeDocument(rawHtml: string, finalUrl: string): SafeParsedDocument {
  // Remove active/script/style/embedded/svg tags completely before extracting text or links
  const cleaned = rawHtml
    .replace(/<!--[\s\S]*?-->/g, ' ')
    .replace(/<(script|style|noscript|svg|iframe|object|embed|template|canvas|video|audio)[^>]*>[\s\S]*?<\/\1>/gi, ' ');

  // Title
  const titleMatch = /<title[^>]*>([\s\S]*?)<\/title>/i.exec(cleaned);
  const title = titleMatch ? stripTagsToText(titleMatch[1]) : finalUrl;

  // Description meta
  const metaDescRegex =
    /<meta[^>]+(?:name|property)=["'](?:description|og:description)["'][^>]*content=["']([^"']*)["'][^>]*>|<meta[^>]+content=["']([^"']*)["'][^>]*(?:name|property)=["'](?:description|og:description)["'][^>]*>/i;
  const metaMatch = metaDescRegex.exec(cleaned);
  const description = metaMatch ? stripTagsToText(metaMatch[1] || metaMatch[2] || '') : '';

  // Canonical link
  const canonicalMatch =
    /<link[^>]+rel=["']canonical["'][^>]*href=["']([^"']*)["'][^>]*>/i.exec(cleaned);
  const canonicalUrl = canonicalMatch ? sanitizeLinkHref(canonicalMatch[1], finalUrl) || undefined : undefined;

  // Prefer <main> or <article> content when substantial, fallback to <body> or whole cleaned doc
  const mainMatch =
    /<main[^>]*>([\s\S]*?)<\/main>/i.exec(cleaned) ||
    /<article[^>]*>([\s\S]*?)<\/article>/i.exec(cleaned);
  const bodyMatch = /<body[^>]*>([\s\S]*?)<\/body>/i.exec(cleaned);
  const rawScope =
    mainMatch && stripTagsToText(mainMatch[1]).length > 160
      ? mainMatch[1]
      : bodyMatch
      ? bodyMatch[1]
      : cleaned;

  // Strip navigation/header/footer wrappers from readable content blocks
  const strippedScope = rawScope
    .replace(/<(nav|header|footer|aside)[^>]*>[\s\S]*?<\/\1>/gi, ' ')
    .replace(/<div[^>]+(?:id|class)=["'][^"']*(?:navbar|nav-menu|sidebar|footer|cookie)[^"']*["'][^>]*>[\s\S]*?<\/div>/gi, ' ');
  const contentScope =
    stripTagsToText(strippedScope).length > 120 ? strippedScope : rawScope;

  // Extract structured blocks in document order
  const blocks: SafeDocBlock[] = [];
  const blockRegex = /<(h1|h2|h3|p|li|blockquote|pre)[^>]*>([\s\S]*?)<\/\1>/gi;
  let match: RegExpExecArray | null;
  const seenText = new Set<string>();

  while ((match = blockRegex.exec(contentScope)) !== null && blocks.length < 120) {
    const tag = match[1].toLowerCase();
    const rawInner = match[2];

    if (tag === 'pre') {
      const codeText = decodeHtmlEntities(rawInner.replace(/<br\s*\/?>/gi, '\n').replace(/<[^>]+>/g, ''))
        .trim()
        .slice(0, 1200);
      if (codeText.length >= 2) {
        blocks.push({ type: 'code', text: codeText });
      }
      continue;
    }

    const text = stripTagsToText(rawInner);
    if (!text || text.length < 2) continue;
    // Skip boilerplate repeated nav items
    if (seenText.has(text)) continue;
    seenText.add(text);

    if (tag === 'h1' || tag === 'h2' || tag === 'h3') {
      const level = tag === 'h1' ? 1 : tag === 'h2' ? 2 : 3;
      blocks.push({ type: 'heading', level, text: text.slice(0, 260) });
    } else if (tag === 'li') {
      blocks.push({ type: 'listItem', text: text.slice(0, 420) });
    } else {
      blocks.push({ type: 'paragraph', text: text.slice(0, 900) });
    }
  }

  // Fallback plain-text paragraphs if page didn't use semantic block tags
  if (blocks.length === 0) {
    const fallbackText = stripTagsToText(contentScope);
    if (fallbackText) {
      blocks.push({ type: 'paragraph', text: fallbackText.slice(0, 1800) });
    }
  }

  // Extract sanitized navigable hyperlinks from content + nav
  const links: SafeDocLink[] = [];
  const seenHref = new Set<string>();
  const linkRegex = /<a[^>]+href=["']([^"']+)["'][^>]*>([\s\S]*?)<\/a>/gi;
  const linkSource = bodyMatch ? bodyMatch[1] : cleaned;

  while ((match = linkRegex.exec(linkSource)) !== null && links.length < 40) {
    const safeHref = sanitizeLinkHref(match[1], finalUrl);
    if (!safeHref || seenHref.has(safeHref) || safeHref === finalUrl) continue;
    const linkText = stripTagsToText(match[2]).slice(0, 80);
    if (!linkText || linkText.length < 2) continue;
    seenHref.add(safeHref);
    links.push({ text: linkText, href: safeHref });
  }

  return {
    title: title || finalUrl,
    description,
    canonicalUrl,
    blocks,
    links,
  };
}
