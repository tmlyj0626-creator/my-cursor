const STATIC_EXTENSIONS = new Set([
  '.css',
  '.js',
  '.mjs',
  '.map',
  '.png',
  '.jpg',
  '.jpeg',
  '.gif',
  '.svg',
  '.ico',
  '.webp',
  '.woff',
  '.woff2',
  '.ttf',
  '.eot',
  '.mp4',
  '.webm',
  '.mp3',
  '.wav',
  '.pdf',
]);

const STATIC_MIME_PREFIXES = [
  'text/css',
  'text/javascript',
  'application/javascript',
  'application/x-javascript',
  'image/',
  'font/',
  'audio/',
  'video/',
];

/**
 * @param {object} har
 * @param {{ includeStatic?: boolean, hostAllowlist?: string[] }} [options]
 */
export function filterHar(har, options = {}) {
  if (!har?.log?.entries) {
    throw new Error('无效的 HAR：缺少 log.entries');
  }

  const includeStatic = Boolean(options.includeStatic);
  const hostAllowlist = (options.hostAllowlist || [])
    .map((item) => item.toLowerCase())
    .filter(Boolean);

  const entries = har.log.entries.filter((entry) => {
    const url = entry?.request?.url || '';
    if (!url || url.startsWith('data:') || url.startsWith('blob:')) {
      return false;
    }

    if (hostAllowlist.length > 0) {
      try {
        const host = new URL(url).hostname.toLowerCase();
        if (!hostAllowlist.some((allowed) => host === allowed || host.endsWith(`.${allowed}`))) {
          return false;
        }
      } catch {
        return false;
      }
    }

    if (!includeStatic && isStaticAsset(entry)) {
      return false;
    }

    return true;
  });

  return {
    ...har,
    log: {
      ...har.log,
      entries,
    },
  };
}

/**
 * @param {object} entry
 */
export function isStaticAsset(entry) {
  const url = entry?.request?.url || '';
  const mime = entry?.response?.content?.mimeType || '';

  try {
    const pathname = new URL(url).pathname.toLowerCase();
    const ext = pathname.includes('.') ? pathname.slice(pathname.lastIndexOf('.')) : '';
    if (STATIC_EXTENSIONS.has(ext)) {
      return true;
    }
  } catch {
    // ignore invalid URL
  }

  const lowerMime = mime.toLowerCase();
  return STATIC_MIME_PREFIXES.some((prefix) => lowerMime.startsWith(prefix));
}

/**
 * 汇总 HAR 中的主机列表，便于导出前筛选。
 * @param {object} har
 */
export function listHosts(har) {
  const counts = new Map();
  for (const entry of har?.log?.entries || []) {
    try {
      const host = new URL(entry.request.url).hostname;
      counts.set(host, (counts.get(host) || 0) + 1);
    } catch {
      // skip
    }
  }
  return [...counts.entries()]
    .map(([host, count]) => ({ host, count }))
    .sort((a, b) => b.count - a.count);
}
