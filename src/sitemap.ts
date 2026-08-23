export interface SitemapDiff {
  added: string[];
  removed: string[];
  unchanged: string[];
}

const ENTITY_MAP: Record<string, string> = {
  amp: '&',
  lt: '<',
  gt: '>',
  quot: String.fromCharCode(34),
  apos: String.fromCharCode(39),
};

function validCodePoint(value: number): boolean {
  return Number.isInteger(value) && value >= 0 && value <= 0x10ffff;
}

export function decodeXmlEntities(value: string): string {
  return value.replace(/&(#x?[0-9a-fA-F]+|[a-zA-Z]+);/g, (match, entity: string) => {
    if (entity.startsWith('#x') || entity.startsWith('#X')) {
      const codePoint = Number.parseInt(entity.slice(2), 16);
      return validCodePoint(codePoint) ? String.fromCodePoint(codePoint) : match;
    }
    if (entity.startsWith('#')) {
      const codePoint = Number.parseInt(entity.slice(1), 10);
      return validCodePoint(codePoint) ? String.fromCodePoint(codePoint) : match;
    }
    return ENTITY_MAP[entity] ?? match;
  });
}

export function extractLocUrls(xml: string): string[] {
  const urls: string[] = [];
  const seen = new Set<string>();
  const pattern = /<loc>\s*([\s\S]*?)\s*<\/loc>/gi;
  for (const match of xml.matchAll(pattern)) {
    const raw = match[1]?.trim() ?? '';
    const decoded = decodeXmlEntities(raw);
    if (decoded.length > 0 && !seen.has(decoded)) {
      seen.add(decoded);
      urls.push(decoded);
    }
  }
  return urls;
}

export function parseSitemap(xml: string, source = 'sitemap'): string[] {
  const root = xml.match(/<(urlset|sitemapindex)(\s|>)/i);
  if (!root) {
    throw new Error(`${source} does not look like a sitemap`);
  }
  return extractLocUrls(xml);
}

export function diffSitemaps(oldXml: string, newXml: string): SitemapDiff {
  const oldUrls = parseSitemap(oldXml, 'old sitemap');
  const newUrls = parseSitemap(newXml, 'new sitemap');
  const oldSet = new Set(oldUrls);
  const newSet = new Set(newUrls);
  return {
    added: newUrls.filter((url) => !oldSet.has(url)),
    removed: oldUrls.filter((url) => !newSet.has(url)),
    unchanged: newUrls.filter((url) => oldSet.has(url)),
  };
}
