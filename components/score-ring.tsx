"use client";
import { cn, gradeColor } from "@/lib/utils";

interface Props { score: number; size?: number; label?: string; className?: string; }

export function ScoreRing({ score, size = 80, label, className }: Props) {
  const r      = (size / 2) - 6;
  const circ   = 2 * Math.PI * r;
  const offset = circ - (score / 100) * circ;
  const grade  = score >= 90 ? "A" : score >= 75 ? "B" : score >= 55 ? "C" : score >= 35 ? "D" : "F";
  const color  = score >= 90 ? "#10b981" : score >= 75 ? "#06b6d4" : score >= 55 ? "#f59e0b" : score >= 35 ? "#f97316" : "#ef4444";

  return (
    <div className={cn("flex flex-col items-center gap-1", className)}>
      <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`}>
        <circle cx={size/2} cy={size/2} r={r} fill="none" stroke="#1e2d3d" strokeWidth="6" />
        <circle cx={size/2} cy={size/2} r={r} fill="none" stroke={color} strokeWidth="6"
          strokeDasharray={circ} strokeDashoffset={offset}
          strokeLinecap="round" transform={`rotate(-90 ${size/2} ${size/2})`}
          className="score-ring" />
        <text x="50%" y="50%" textAnchor="middle" dominantBaseline="central"
          fill={color} fontWeight="800" fontFamily="JetBrains Mono,monospace"
          fontSize={size * 0.24}>{grade}</text>
      </svg>
      {label && <span className="text-xs text-gray-500 font-mono">{label}</span>}
    </div>
  );
}
