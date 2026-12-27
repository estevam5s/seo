import fs   from "fs";
import path from "path";
import type { Analysis, PageResult, AnalysisLog } from "./types";

const DATA_DIR   = process.env.DATA_DIR
  // Na Vercel só /tmp aceita gravação, e ele some quando a função dorme.
  ?? (process.env.VERCEL ? "/tmp/.data" : path.join(process.cwd(), ".data"));
const STORE_FILE = path.join(DATA_DIR, "analyses.json");

function ensure() {
  if (!fs.existsSync(DATA_DIR)) fs.mkdirSync(DATA_DIR, { recursive: true });
}
function load(): Analysis[] {
  ensure();
  if (!fs.existsSync(STORE_FILE)) return [];
  try { return JSON.parse(fs.readFileSync(STORE_FILE, "utf-8")); } catch { return []; }
}
function save(items: Analysis[]) {
  ensure();
  fs.writeFileSync(STORE_FILE, JSON.stringify(items, null, 2));
}

export const db = {
  list():               Analysis[]           { return load().sort((a,b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()); },
  get(id: string):      Analysis | undefined { return load().find(a => a.id === id); },
  insert(a: Analysis):  Analysis             { const all = load(); all.push(a); save(all); return a; },
  delete(id: string):   boolean              { const all = load(); const f = all.filter(a => a.id !== id); if (f.length === all.length) return false; save(f); return true; },

  update(id: string, patch: Partial<Analysis>): Analysis | undefined {
    const all = load();
    const i = all.findIndex(a => a.id === id);
    if (i === -1) return undefined;
    all[i] = { ...all[i], ...patch };
    save(all);
    return all[i];
  },

  appendLog(id: string, log: AnalysisLog) {
    const all = load();
    const i = all.findIndex(a => a.id === id);
    if (i === -1) return;
    all[i].logs.push(log);
    save(all);
  },

  appendPage(id: string, page: PageResult) {
    const all = load();
    const i = all.findIndex(a => a.id === id);
    if (i === -1) return;
    all[i].pages.push(page);
    save(all);
  },

  stats() {
    const all = load();
    const done = all.filter(a => a.status === "completed");
    return {
      total:     all.length,
      completed: done.length,
      running:   all.filter(a => a.status === "running").length,
      avgScore:  done.length ? Math.round(done.reduce((s, a) => s + (a.summary?.avgScore ?? 0), 0) / done.length) : 0,
      totalPages:done.reduce((s, a) => s + a.pages.length, 0),
    };
  },
};
