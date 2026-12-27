"use client";
import { cn, issueSeverityBg, issueSeverityColor } from "@/lib/utils";
import type { IssueSeverity } from "@/lib/types";

const LABELS: Record<IssueSeverity, string> = { critical:"CRITICAL", high:"HIGH", medium:"MEDIUM", low:"LOW", info:"INFO" };

export function IssueBadge({ severity, size = "md" }: { severity: IssueSeverity; size?: "sm"|"md" }) {
  return (
    <span className={cn(
      "inline-flex items-center font-mono font-semibold border rounded px-2",
      size === "sm" ? "text-[10px] py-0.5" : "text-xs py-1",
      issueSeverityBg(severity), issueSeverityColor(severity),
    )}>
      {LABELS[severity]}
    </span>
  );
}
