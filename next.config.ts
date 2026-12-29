import type { NextConfig } from "next";
const dev = process.env.NODE_ENV === "development";
const csp = ["default-src 'self'", `script-src 'self' 'unsafe-inline' https://sistemas.estevamsouza.com.br${dev ? " 'unsafe-eval'" : ""}`, "style-src 'self' 'unsafe-inline'", "img-src 'self' data: https://sistemas.estevamsouza.com.br blob:", "font-src 'self' data:", "connect-src 'self' https://sistemas.estevamsouza.com.br", "object-src 'none'", "base-uri 'self'", "form-action 'self'", "frame-ancestors 'none'"].join("; ");
const config: NextConfig = {
  poweredByHeader: false,
  async redirects() {
    // Endereços da versão anterior e nomes comuns.
    return ([["/login", "/entrar"], ["/dashboard", "/painel"], ["/analyses", "/painel/analises"], ["/history", "/painel/analises"], ["/blog", "/guias"], ["/precos", "/niveis"], ["/faq", "/perguntas"], ["/privacidade", "/legal/privacidade"], ["/termos", "/legal/termos"], ["/cookies", "/legal/cookies"]] as const).map(([source, destination]) => ({ source, destination, permanent: true }));
  },
  async headers() {
    return [{ source: "/(.*)", headers: [
      { key: "Content-Security-Policy", value: csp },
      { key: "Strict-Transport-Security", value: "max-age=63072000; includeSubDomains; preload" },
      { key: "X-Content-Type-Options", value: "nosniff" },
      { key: "X-Frame-Options", value: "DENY" },
      { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
      { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=(), payment=()" },
      { key: "Cross-Origin-Opener-Policy", value: "same-origin" },
    ] }];
  },
};
export default config;
