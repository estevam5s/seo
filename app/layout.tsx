import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title:       "SEO Analyzer AI",
  description: "Full-stack SEO & performance analysis powered by AI",
};

export default function Root({ children }: { children: React.ReactNode }) {
  return (
    <html lang="pt-BR">
      <body>{children}</body>
    </html>
  );
}
