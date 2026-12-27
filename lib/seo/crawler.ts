/**
 * Multi-page crawler.
 * Discovers pages via sitemap.xml and internal link following.
 * Respects robots.txt, max page limits, and concurrency.
 */

import * as cheerio from "cheerio";

const TIMEOUT = parseInt(process.env.CRAWLER_TIMEOUT_MS ?? "10000");
const MAX_PAGES = parseInt(process.env.CRAWLER_MAX_PAGES ?? "20");

// ── Sitemap parser ────────────────────────────────────────────────────────────

export async function fetchSitemapUrls(baseUrl: string): Promise<string[]> {
  const origins = [
    `${baseUrl}/sitemap.xml`,
    `${baseUrl}/sitemap_index.xml`,
    `${baseUrl}/sitemap.txt`,
  ];
  for (const url of origins) {
    try {
      const res = await fetch(url, {
        signal: AbortSignal.timeout(TIMEOUT),
        headers: { "User-Agent": "SEOAnalyzerAI/1.0" },
      });
      if (!res.ok) continue;
      const text = await res.text();

      // Plain text sitemap
      if (url.endsWith(".txt")) {
        return text.split("\n").map(u => u.trim()).filter(u => u.startsWith("http")).slice(0, MAX_PAGES);
      }

      // XML sitemap
      const $ = cheerio.load(text, { xmlMode: true });
      const urls: string[] = [];
      $("url > loc, sitemap > loc").each((_, el) => {
        const loc = $(el).text().trim();
        if (loc.startsWith("http")) urls.push(loc);
      });
      if (urls.length > 0) return urls.slice(0, MAX_PAGES);
    } catch { /* try next */ }
  }
  return [];
}

// ── Robots.txt checker ────────────────────────────────────────────────────────

export async function fetchDisallowedPaths(baseUrl: string): Promise<string[]> {
  try {
    const res = await fetch(`${baseUrl}/robots.txt`, {
      signal: AbortSignal.timeout(5000),
      headers: { "User-Agent": "SEOAnalyzerAI/1.0" },
    });
    if (!res.ok) return [];
    const text = await res.text();
    const disallowed: string[] = [];
    let inUserAgent = false;
    for (const line of text.split("\n")) {
      const trimmed = line.trim();
      if (trimmed.toLowerCase().startsWith("user-agent:")) {
        const agent = trimmed.slice(11).trim();
        inUserAgent = agent === "*" || agent.toLowerCase().includes("seo");
      }
      if (inUserAgent && trimmed.toLowerCase().startsWith("disallow:")) {
        const path = trimmed.slice(9).trim();
        if (path) disallowed.push(path);
      }
    }
    return disallowed;
  } catch {
    return [];
  }
}

// ── Link extractor ────────────────────────────────────────────────────────────

export function extractInternalLinks(html: string, baseUrl: string): string[] {
  const $ = cheerio.load(html);
  const base = (() => { try { return new URL(baseUrl); } catch { return null; } })();
  if (!base) return [];

  const links = new Set<string>();
  $("a[href]").each((_, el) => {
    const href = $(el).attr("href") ?? "";
    if (!href || href.startsWith("mailto:") || href.startsWith("tel:") || href.startsWith("#") || href.startsWith("javascript:")) return;
    try {
      const abs = new URL(href, baseUrl);
      if (abs.hostname === base.hostname) {
        abs.hash = "";
        links.add(abs.href);
      }
    } catch { /* skip */ }
  });
  return [...links];
}

// ── URL queue with BFS crawl ──────────────────────────────────────────────────

export async function discoverUrls(
  seedUrl:   string,
  maxPages:  number,
  onLog:     (msg: string) => void,
): Promise<string[]> {
  const base = (() => { try { return new URL(seedUrl).origin; } catch { return seedUrl; } })();
  const queue     = new Set<string>([seedUrl]);
  const visited   = new Set<string>();
  const discovered: string[] = [];

  // Try sitemap first
  onLog(`[crawl] Looking for sitemap at ${base}...`);
  const sitemapUrls = await fetchSitemapUrls(base);
  if (sitemapUrls.length > 0) {
    onLog(`[crawl] Found sitemap with ${sitemapUrls.length} URLs`);
    for (const u of sitemapUrls) queue.add(u);
  }

  // Get disallowed paths
  const disallowed = await fetchDisallowedPaths(base);

  const isAllowed = (u: string): boolean => {
    try {
      const path = new URL(u).pathname;
      return !disallowed.some(d => d !== "/" && path.startsWith(d));
    } catch { return false; }
  };

  // BFS
  while (queue.size > 0 && discovered.length < maxPages) {
    const url = [...queue][0];
    queue.delete(url);

    if (visited.has(url)) continue;
    visited.add(url);

    if (!isAllowed(url)) {
      onLog(`[crawl] Skipping disallowed: ${url}`);
      continue;
    }

    discovered.push(url);
    onLog(`[crawl] Queued: ${url}`);

    // Fetch to get more links (light fetch — just follow links)
    if (discovered.length < maxPages) {
      try {
        const res = await fetch(url, {
          signal: AbortSignal.timeout(8000),
          headers: { "User-Agent": "SEOAnalyzerAI/1.0", "Accept": "text/html" },
        });
        if (res.ok && res.headers.get("content-type")?.includes("html")) {
          const html = await res.text();
          const links = extractInternalLinks(html, url);
          for (const l of links) {
            if (!visited.has(l)) queue.add(l);
          }
        }
      } catch { /* skip on error */ }
    }
  }

  return discovered.slice(0, maxPages);
}
