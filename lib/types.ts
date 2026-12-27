// ─── Issue severity ────────────────────────────────────────────────────────────

export type IssueSeverity = "critical" | "high" | "medium" | "low" | "info";
export type IssueCategory =
  | "title" | "meta" | "headings" | "images" | "links"
  | "performance" | "structured_data" | "social" | "content" | "technical";

export interface SeoIssue {
  id:             string;
  severity:       IssueSeverity;
  category:       IssueCategory;
  message:        string;
  recommendation: string;
  element?:       string;   // offending HTML snippet
  url?:           string;   // which page
}

// ─── Per-page result ───────────────────────────────────────────────────────────

export interface PageResult {
  url:              string;
  statusCode:       number;
  responseTimeMs:   number;
  pageSizeBytes:    number;
  redirectCount:    number;
  isHttps:          boolean;
  contentType:      string;
  contentHash:      string;   // SHA-1 for duplicate detection

  // Metadata
  title:            string | null;
  titleLength:      number;
  description:      string | null;
  descriptionLength:number;
  canonicalUrl:     string | null;
  robotsMeta:       string | null;
  viewportMeta:     string | null;
  charset:          string | null;

  // Headings
  h1Count:          number;
  h1Texts:          string[];
  h2Count:          number;
  headings:         { level: number; text: string }[];

  // Images
  imageCount:       number;
  imagesMissingAlt: number;

  // Links
  internalLinks:    string[];
  externalLinkCount:number;
  genericAnchorCount:number;
  linksMissingTitle:number;

  // Open Graph
  ogTitle:          string | null;
  ogDescription:    string | null;
  ogImage:          string | null;

  // Structured data
  hasJsonLd:        boolean;
  schemaTypes:      string[];

  // Content
  wordCount:        number;
  readingTimeMin:   number;
  topKeywords:      { word: string; count: number }[];
  bigrams:          { phrase: string; count: number }[];

  // Performance headers
  compression:      string | null;  // gzip/br/none
  cacheControl:     string | null;
  etag:             boolean;
  http2:            boolean;
  securityHeaders:  { name: string; present: boolean }[];

  // Issues for this page
  issues: SeoIssue[];

  // Scores (0-100)
  scores: PageScores;
}

export interface PageScores {
  overall:     number;
  technical:   number;
  content:     number;
  performance: number;
  social:      number;
}

// ─── Analysis config ───────────────────────────────────────────────────────────

export interface AnalysisConfig {
  url:           string;
  crawlDepth:    number;    // 1 = single page, 2+ = follow links
  maxPages:      number;
  followSitemap: boolean;
  useAi:         boolean;
  aiProvider:    "openrouter" | "anthropic";
  aiModel:       string;
  aiApiKey?:     string;
}

// ─── Analysis result ───────────────────────────────────────────────────────────

export type AnalysisPhase =
  | "init" | "crawling" | "analyzing" | "ai" | "report" | "done" | "failed";

export interface AnalysisSummary {
  pagesAnalyzed:     number;
  totalIssues:       number;
  critical:          number;
  high:              number;
  medium:            number;
  low:               number;
  info:              number;
  avgScore:          number;
  avgResponseTimeMs: number;
  avgPageSizeKb:     number;
  duplicatePages:    number;
  grade:             "A" | "B" | "C" | "D" | "F";
  topKeywords:       { word: string; count: number }[];
  scores:            PageScores;
}

export interface AiInsight {
  overallAssessment: string;
  strengths:         string[];
  criticalIssues:    string[];
  quickWins:         string[];
  contentStrategy:   string;
  technicalPriority: string;
  estimatedImpact:   string;
}

export interface Analysis {
  id:          string;
  name:        string;
  config:      AnalysisConfig;
  status:      "pending" | "running" | "completed" | "failed";
  phase:       AnalysisPhase;
  progress:    number;
  logs:        AnalysisLog[];
  pages:       PageResult[];
  summary?:    AnalysisSummary;
  aiInsight?:  AiInsight;
  report?:     string;
  createdAt:   string;
  startedAt?:  string;
  completedAt?:string;
  durationMs?: number;
  error?:      string;
}

export interface AnalysisLog {
  ts:      number;
  level:   "info" | "warn" | "error" | "success";
  message: string;
}

// ─── SSE ──────────────────────────────────────────────────────────────────────

export type SseEvent =
  | { type: "log";      data: AnalysisLog }
  | { type: "page";     data: PageResult }
  | { type: "progress"; data: { phase: AnalysisPhase; progress: number } }
  | { type: "done";     data: AnalysisSummary }
  | { type: "error";    data: { message: string } };
