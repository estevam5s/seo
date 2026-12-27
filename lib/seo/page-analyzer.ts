/**
 * Per-page SEO analyzer.
 * Inspired by python-seo-analyzer (sethblack/python-seo-analyzer).
 * Checks: title, meta, headings, images, links, OG, structured data, performance headers.
 */

import * as cheerio from "cheerio";
import { sha1, uuid } from "../utils";
import type { PageResult, SeoIssue, PageScores, IssueCategory } from "../types";

// ── Stopwords (EN + PT) ───────────────────────────────────────────────────────
const STOPWORDS = new Set([
  "a","an","the","and","or","but","in","on","at","to","for","of","with",
  "is","it","its","this","that","as","by","be","was","are","were","has","have",
  "e","o","a","os","as","de","do","da","dos","das","em","no","na","nos","nas",
  "um","uma","para","por","com","que","se","não","mais","pelo","pela",
]);

function tokenize(text: string): string[] {
  return text.toLowerCase().replace(/[^a-záàãâéêíóôõúüçñ\s]/g, " ").split(/\s+/).filter(w => w.length > 2 && !STOPWORDS.has(w));
}

function topN<T>(map: Map<T, number>, n: number): { word: T; count: number }[] {
  return [...map.entries()].sort((a, b) => b[1] - a[1]).slice(0, n).map(([word, count]) => ({ word, count }));
}

// ── Fetch page ────────────────────────────────────────────────────────────────

interface FetchResult {
  html:           string;
  statusCode:     number;
  responseTimeMs: number;
  pageSizeBytes:  number;
  redirectCount:  number;
  contentType:    string;
  headers:        Record<string, string>;
  finalUrl:       string;
}

export async function fetchPage(url: string, timeoutMs = 10000): Promise<FetchResult> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  const t0 = Date.now();
  let redirectCount = 0;
  let current = url;

  try {
    const res = await fetch(current, {
      signal: controller.signal,
      redirect: "follow",
      headers: {
        "User-Agent": "SEOAnalyzerAI/1.0 (+https://seo-analyzer.ai)",
        "Accept":     "text/html,application/xhtml+xml",
        "Accept-Encoding": "gzip, deflate, br",
      },
    });

    const responseTimeMs = Date.now() - t0;
    const html = await res.text();
    const headers: Record<string, string> = {};
    res.headers.forEach((v, k) => { headers[k] = v; });

    return {
      html,
      statusCode:     res.status,
      responseTimeMs,
      pageSizeBytes:  new TextEncoder().encode(html).length,
      redirectCount,
      contentType:    headers["content-type"] ?? "",
      headers,
      finalUrl:       res.url ?? url,
    };
  } finally {
    clearTimeout(timer);
  }
}

// ── Issue builder ─────────────────────────────────────────────────────────────

function issue(
  severity: SeoIssue["severity"],
  category: IssueCategory,
  message:  string,
  rec:      string,
  element?: string,
): SeoIssue {
  return { id: uuid(), severity, category, message, recommendation: rec, element };
}

// ── Score calculator ──────────────────────────────────────────────────────────

function calcScores(issues: SeoIssue[], responseTimeMs: number, pageSizeBytes: number): PageScores {
  const deduct = (sev: SeoIssue["severity"]) =>
    issues.filter(i => i.severity === sev).length;

  // Technical: title, meta, canonical, headings, robots, viewport (max 100)
  const techIssues = issues.filter(i =>
    ["title","meta","headings","technical","structured_data"].includes(i.category)
  );
  const technical = Math.max(0, 100
    - deduct("critical") * 25
    - deduct("high")     * 10
    - techIssues.filter(i => i.severity === "medium").length * 5
    - techIssues.filter(i => i.severity === "low").length    * 2
  );

  // Content: word count, keywords, links
  const contentIssues = issues.filter(i => ["content","links","images"].includes(i.category));
  const content = Math.max(0, 100
    - contentIssues.filter(i => i.severity === "critical").length * 20
    - contentIssues.filter(i => i.severity === "high").length     * 10
    - contentIssues.filter(i => i.severity === "medium").length   * 5
    - contentIssues.filter(i => i.severity === "low").length      * 2
  );

  // Performance: response time + page size
  let perf = 100;
  if (responseTimeMs > 3000) perf -= 30;
  else if (responseTimeMs > 1500) perf -= 15;
  else if (responseTimeMs > 800) perf -= 5;
  if (pageSizeBytes > 3 * 1024 * 1024) perf -= 25;
  else if (pageSizeBytes > 1 * 1024 * 1024) perf -= 10;
  const perfIssues = issues.filter(i => i.category === "performance");
  perf = Math.max(0, perf - perfIssues.length * 5);

  // Social: OG, schema
  const socialIssues = issues.filter(i => ["social","structured_data"].includes(i.category));
  const social = Math.max(0, 100 - socialIssues.length * 10);

  const overall = Math.round(technical * 0.35 + content * 0.25 + perf * 0.25 + social * 0.15);

  return {
    overall:     Math.min(100, overall),
    technical:   Math.min(100, Math.round(technical)),
    content:     Math.min(100, Math.round(content)),
    performance: Math.min(100, Math.round(perf)),
    social:      Math.min(100, Math.round(social)),
  };
}

// ── Main page analyzer ────────────────────────────────────────────────────────

export async function analyzePage(url: string, timeoutMs = 10000): Promise<PageResult> {
  const fetched = await fetchPage(url, timeoutMs);
  const $ = cheerio.load(fetched.html);
  const issues: SeoIssue[] = [];

  // ── Title ──────────────────────────────────────────────────────────────────
  const title     = $("title").first().text().trim() || null;
  const titleLen  = title?.length ?? 0;
  if (!title) {
    issues.push(issue("critical", "title", "Page is missing a <title> tag", "Add a descriptive title tag between 10–70 characters."));
  } else if (titleLen < 10) {
    issues.push(issue("high", "title", `Title too short (${titleLen} chars)`, "Expand the title to at least 10 characters."));
  } else if (titleLen > 70) {
    issues.push(issue("medium", "title", `Title too long (${titleLen} chars, max 70)`, "Shorten the title to 70 characters or fewer to prevent truncation in SERPs."));
  }

  // ── Meta description ───────────────────────────────────────────────────────
  const descEl  = $('meta[name="description"]').attr("content")?.trim() ?? null;
  const descLen = descEl?.length ?? 0;
  if (!descEl) {
    issues.push(issue("high", "meta", "Missing meta description", "Add a meta description between 140–255 characters summarizing page content."));
  } else if (descLen < 50) {
    issues.push(issue("medium", "meta", `Meta description too short (${descLen} chars)`, "Expand to at least 140 characters to improve click-through rates."));
  } else if (descLen > 255) {
    issues.push(issue("low", "meta", `Meta description too long (${descLen} chars, max 255)`, "Shorten to 255 characters to avoid truncation."));
  }

  // ── Viewport / Mobile ──────────────────────────────────────────────────────
  const viewport = $('meta[name="viewport"]').attr("content")?.trim() ?? null;
  if (!viewport) {
    issues.push(issue("high", "technical", "Missing viewport meta tag", "Add <meta name=\"viewport\" content=\"width=device-width, initial-scale=1\"> for mobile compatibility."));
  }

  // ── Charset ───────────────────────────────────────────────────────────────
  const charset = $('meta[charset]').attr("charset") ?? $('meta[http-equiv="Content-Type"]').attr("content") ?? null;

  // ── Canonical ─────────────────────────────────────────────────────────────
  const canonical = $('link[rel="canonical"]').attr("href")?.trim() ?? null;
  if (!canonical) {
    issues.push(issue("medium", "technical", "No canonical URL specified", "Add a <link rel=\"canonical\" href=\"...\"> to prevent duplicate content issues."));
  }

  // ── Robots meta ───────────────────────────────────────────────────────────
  const robotsMeta = $('meta[name="robots"]').attr("content")?.trim() ?? null;
  if (robotsMeta?.includes("noindex")) {
    issues.push(issue("critical", "technical", "Page is set to noindex — will not appear in search results", "Remove 'noindex' from the robots meta tag unless intentional."));
  }

  // ── Headings ──────────────────────────────────────────────────────────────
  const h1Els   = $("h1");
  const h1Count = h1Els.length;
  const h1Texts = h1Els.map((_, el) => $(el).text().trim()).get();
  const h2Count = $("h2").length;

  if (h1Count === 0) {
    issues.push(issue("high", "headings", "No H1 heading found", "Add exactly one H1 tag that clearly describes the page topic."));
  } else if (h1Count > 1) {
    issues.push(issue("medium", "headings", `Multiple H1 tags (${h1Count})`, "Use only one H1 per page to clearly signal the main topic to search engines."));
  }
  if (h2Count === 0 && $("body").text().trim().length > 300) {
    issues.push(issue("low", "headings", "No H2 subheadings found", "Use H2 tags to structure content and help search engines understand page organization."));
  }

  const headings: { level: number; text: string }[] = [];
  $("h1,h2,h3,h4,h5,h6").each((_, el) => {
    const level = parseInt(el.tagName.slice(1));
    headings.push({ level, text: $(el).text().trim().substring(0, 120) });
  });

  // ── Images ────────────────────────────────────────────────────────────────
  let imageCount = 0;
  let imagesMissingAlt = 0;
  $("img").each((_, el) => {
    imageCount++;
    const alt = $(el).attr("alt");
    if (alt === undefined || alt === "") {
      imagesMissingAlt++;
      if (imagesMissingAlt <= 3) {
        const src = $(el).attr("src")?.substring(0, 60) ?? "";
        issues.push(issue("medium", "images", `Image missing alt attribute: ${src}`, "Add descriptive alt text to all images for accessibility and SEO.", `<img src="${src}" ...>`));
      }
    }
  });
  if (imagesMissingAlt > 3) {
    issues.push(issue("medium", "images", `${imagesMissingAlt} images missing alt attributes`, "Add descriptive alt text to all images."));
  }

  // ── Links ─────────────────────────────────────────────────────────────────
  const baseHost = (() => { try { return new URL(url).hostname; } catch { return ""; } })();
  const internalLinks: string[] = [];
  let externalLinkCount  = 0;
  let genericAnchorCount = 0;
  let linksMissingTitle  = 0;
  const GENERIC_TEXT = /^(click here|here|read more|learn more|more|this|link|page|article|leia mais|clique aqui|saiba mais|veja mais)$/i;

  $("a[href]").each((_, el) => {
    const href = $(el).attr("href") ?? "";
    const text = $(el).text().trim();
    const titleAttr = $(el).attr("title");

    if (!href || href.startsWith("mailto:") || href.startsWith("tel:") || href.startsWith("#")) return;

    try {
      const abs = href.startsWith("http") ? href : new URL(href, url).href;
      const host = new URL(abs).hostname;
      if (host === baseHost || host.endsWith(`.${baseHost}`)) {
        internalLinks.push(abs);
      } else {
        externalLinkCount++;
      }
    } catch { /* skip relative/broken */ }

    if (GENERIC_TEXT.test(text)) genericAnchorCount++;
    if (!titleAttr) linksMissingTitle++;
  });

  if (genericAnchorCount > 0) {
    issues.push(issue("low", "links", `${genericAnchorCount} links use generic anchor text ("click here", "read more"...)`, "Use descriptive, keyword-rich anchor text that tells users and search engines what the linked page is about."));
  }

  // ── Open Graph ────────────────────────────────────────────────────────────
  const ogTitle       = $('meta[property="og:title"]').attr("content")?.trim()       ?? null;
  const ogDescription = $('meta[property="og:description"]').attr("content")?.trim() ?? null;
  const ogImage       = $('meta[property="og:image"]').attr("content")?.trim()       ?? null;

  if (!ogTitle)       issues.push(issue("medium", "social", "Missing og:title tag",       "Add Open Graph meta tags to control how this page appears when shared on social media."));
  if (!ogDescription) issues.push(issue("low",    "social", "Missing og:description tag", "Add og:description for better social media previews."));
  if (!ogImage)       issues.push(issue("low",    "social", "Missing og:image tag",       "Add og:image (1200x630px recommended) for attractive social sharing previews."));

  // ── Structured data ───────────────────────────────────────────────────────
  const schemaTypes: string[] = [];
  $('script[type="application/ld+json"]').each((_, el) => {
    try {
      const json = JSON.parse($(el).html() ?? "{}");
      const t = json["@type"] ?? json.type;
      if (t) schemaTypes.push(Array.isArray(t) ? t.join(",") : String(t));
    } catch { /* skip */ }
  });
  const hasJsonLd = schemaTypes.length > 0;
  if (!hasJsonLd) {
    issues.push(issue("low", "structured_data", "No JSON-LD structured data found", "Add structured data (Organization, Article, Product, etc.) to help search engines understand your content and enable rich results."));
  }

  // ── Content analysis ──────────────────────────────────────────────────────
  const bodyText  = $("body").text().replace(/\s+/g, " ").trim();
  const words     = tokenize(bodyText);
  const wordCount = words.length;
  const readingTimeMin = Math.ceil(wordCount / 200);

  if (wordCount < 100) {
    issues.push(issue("high", "content", `Very thin content (${wordCount} words)`, "Pages with less than 300 words are often considered thin content. Add more substantive text."));
  } else if (wordCount < 300) {
    issues.push(issue("medium", "content", `Low word count (${wordCount} words)`, "Aim for at least 300 words for informational pages. Longer content tends to rank better."));
  }

  // Word frequency
  const wordMap = new Map<string, number>();
  for (const w of words) wordMap.set(w, (wordMap.get(w) ?? 0) + 1);
  const topKeywords = topN(wordMap, 12);

  // Bigrams
  const bigramMap = new Map<string, number>();
  for (let i = 0; i < words.length - 1; i++) {
    const bg = `${words[i]} ${words[i+1]}`;
    bigramMap.set(bg, (bigramMap.get(bg) ?? 0) + 1);
  }
  const bigrams = topN(bigramMap, 8).filter(b => b.count > 1).map(b => ({ phrase: b.word, count: b.count }));

  // ── Performance headers ───────────────────────────────────────────────────
  const h = fetched.headers;
  const compression  = h["content-encoding"] ?? null;
  const cacheControl = h["cache-control"] ?? null;
  const etag         = !!h["etag"];
  const http2        = (h[":protocol"] ?? h["alt-svc"] ?? "").includes("h2") ||
                       (h["x-protocol"] ?? "").includes("HTTP/2");

  const securityHeaders = [
    { name: "Strict-Transport-Security", present: !!h["strict-transport-security"] },
    { name: "X-Content-Type-Options",    present: !!h["x-content-type-options"] },
    { name: "X-Frame-Options",           present: !!h["x-frame-options"] },
    { name: "Content-Security-Policy",   present: !!h["content-security-policy"] },
    { name: "Referrer-Policy",           present: !!h["referrer-policy"] },
  ];

  if (!fetched.finalUrl.startsWith("https://")) {
    issues.push(issue("critical", "technical", "Site does not use HTTPS", "Migrate to HTTPS. SSL/TLS is a Google ranking factor and required for modern browsers."));
  }
  if (!compression) {
    issues.push(issue("medium", "performance", "No content compression (gzip/br)", "Enable gzip or Brotli compression on your server to reduce transfer size by 60–80%."));
  }
  if (!cacheControl) {
    issues.push(issue("low", "performance", "No Cache-Control header", "Set appropriate Cache-Control headers to improve repeat-visit performance."));
  }
  if (fetched.responseTimeMs > 2000) {
    issues.push(issue("high", "performance", `Slow response time: ${fetched.responseTimeMs}ms`, "Target < 200ms TTFB. Optimize server, use a CDN, and enable caching."));
  } else if (fetched.responseTimeMs > 800) {
    issues.push(issue("medium", "performance", `Response time: ${fetched.responseTimeMs}ms`, "Aim for under 200ms TTFB for optimal Core Web Vitals."));
  }
  if (fetched.pageSizeBytes > 1024 * 1024) {
    issues.push(issue("medium", "performance", `Large page size: ${(fetched.pageSizeBytes / 1024).toFixed(0)}KB`, "Optimize HTML size. Large pages slow down parsing and indexing."));
  }
  const missingSec = securityHeaders.filter(s => !s.present);
  if (missingSec.length > 2) {
    issues.push(issue("low", "technical", `Missing ${missingSec.length} security headers`, `Add: ${missingSec.map(s => s.name).join(", ")}`));
  }

  // ── Content hash for duplicate detection ──────────────────────────────────
  const contentHash = sha1(bodyText.substring(0, 5000));

  const scores = calcScores(issues, fetched.responseTimeMs, fetched.pageSizeBytes);

  return {
    url:               fetched.finalUrl,
    statusCode:        fetched.statusCode,
    responseTimeMs:    fetched.responseTimeMs,
    pageSizeBytes:     fetched.pageSizeBytes,
    redirectCount:     fetched.redirectCount,
    isHttps:           fetched.finalUrl.startsWith("https://"),
    contentType:       fetched.contentType,
    contentHash,
    title,
    titleLength:       titleLen,
    description:       descEl,
    descriptionLength: descLen,
    canonicalUrl:      canonical,
    robotsMeta,
    viewportMeta:      viewport,
    charset,
    h1Count,
    h1Texts,
    h2Count,
    headings,
    imageCount,
    imagesMissingAlt,
    internalLinks,
    externalLinkCount,
    genericAnchorCount,
    linksMissingTitle,
    ogTitle,
    ogDescription,
    ogImage,
    hasJsonLd,
    schemaTypes,
    wordCount,
    readingTimeMin,
    topKeywords,
    bigrams,
    compression,
    cacheControl,
    etag,
    http2,
    securityHeaders,
    issues,
    scores,
  };
}
