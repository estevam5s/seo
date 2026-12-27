import { type ClassValue, clsx } from "clsx";
import { twMerge } from "tailwind-merge";
import { randomUUID, createHash } from "crypto";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function uuid(): string {
  return randomUUID();
}

export function sha1(text: string): string {
  return createHash("sha1").update(text).digest("hex");
}

export function fmtBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export function fmtMs(ms: number): string {
  if (ms < 1000) return `${ms}ms`;
  return `${(ms / 1000).toFixed(2)}s`;
}

export function gradeFromScore(score: number): "A" | "B" | "C" | "D" | "F" {
  if (score >= 90) return "A";
  if (score >= 75) return "B";
  if (score >= 55) return "C";
  if (score >= 35) return "D";
  return "F";
}

export function gradeColor(grade: string): string {
  return grade === "A" ? "text-emerald-400" :
         grade === "B" ? "text-cyan-400" :
         grade === "C" ? "text-yellow-400" :
         grade === "D" ? "text-orange-400" :
                         "text-red-400";
}

export function scoreBg(score: number): string {
  if (score >= 90) return "bg-emerald-950/50 border-emerald-800/40";
  if (score >= 75) return "bg-cyan-950/50 border-cyan-800/40";
  if (score >= 55) return "bg-yellow-950/50 border-yellow-800/40";
  if (score >= 35) return "bg-orange-950/50 border-orange-800/40";
  return "bg-red-950/50 border-red-800/40";
}

export function issueSeverityColor(sev: string): string {
  return sev === "critical" ? "text-red-400"    :
         sev === "high"     ? "text-orange-400"  :
         sev === "medium"   ? "text-yellow-400"  :
         sev === "low"      ? "text-blue-400"    :
                              "text-gray-500";
}

export function issueSeverityBg(sev: string): string {
  return sev === "critical" ? "bg-red-950/50 border-red-900/50"       :
         sev === "high"     ? "bg-orange-950/50 border-orange-900/50"  :
         sev === "medium"   ? "bg-yellow-950/50 border-yellow-900/40"  :
         sev === "low"      ? "bg-blue-950/50 border-blue-900/40"      :
                              "bg-gray-900/50 border-gray-800/40";
}
