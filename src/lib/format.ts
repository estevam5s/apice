const ZERO_DECIMAL = new Set(["bif","clp","djf","gnf","jpy","kmf","krw","mga","pyg","rwf","ugx","vnd","vuv","xaf","xof","xpf"]);

export function money(cents: number | string | null | undefined, currency = "brl", opts: { compact?: boolean } = {}) {
  const v = Number(cents ?? 0) / (ZERO_DECIMAL.has(currency.toLowerCase()) ? 1 : 100);
  return new Intl.NumberFormat("pt-BR", {
    style: "currency", currency: currency.toUpperCase(),
    notation: opts.compact && Math.abs(v) >= 10000 ? "compact" : "standard",
    maximumFractionDigits: opts.compact && Math.abs(v) >= 10000 ? 1 : 2,
  }).format(v);
}
export const num = (n: number | string | null | undefined) => new Intl.NumberFormat("pt-BR").format(Number(n ?? 0));
export function date(d: Date | string | null | undefined, withTime = false) {
  if (!d) return "—";
  return new Intl.DateTimeFormat("pt-BR", { day: "2-digit", month: "short", year: "numeric", ...(withTime ? { hour: "2-digit", minute: "2-digit" } : {}), timeZone: "America/Sao_Paulo" }).format(new Date(d));
}
export function ago(d: Date | string | null | undefined) {
  if (!d) return "nunca";
  const s = (Date.now() - new Date(d).getTime()) / 1000;
  if (s < 60) return "agora";
  if (s < 3600) return `há ${Math.floor(s / 60)} min`;
  if (s < 86400) return `há ${Math.floor(s / 3600)} h`;
  return `há ${Math.floor(s / 86400)} d`;
}
export const pct = (a: number, b: number) => (b ? ((a - b) / b) * 100 : a ? 100 : 0);
export const STATE: Record<string, { label: string; tone: "ok" | "warn" | "bad" | "muted" | "info"; dot: string }> = {
  READY: { label: "Pronto", tone: "ok", dot: "#1a9a4f" },
  ERROR: { label: "Erro", tone: "bad", dot: "#e5484d" },
  BUILDING: { label: "Montando", tone: "warn", dot: "#f5a524" },
  INITIALIZING: { label: "Iniciando", tone: "warn", dot: "#f5a524" },
  QUEUED: { label: "Na fila", tone: "muted", dot: "#a1a1a1" },
  CANCELED: { label: "Cancelado", tone: "muted", dot: "#a1a1a1" },
};
export const stateOf = (s?: string | null) => (s && STATE[s]) || { label: s ?? "Sem deploy", tone: "muted" as const, dot: "#d4d4d4" };

/** Duração entre duas datas, em "1 min 12 s". */
export function dur(a?: string | Date | null, b?: string | Date | null) {
  if (!a || !b) return "";
  const s = Math.max(0, Math.round((new Date(b).getTime() - new Date(a).getTime()) / 1000));
  return s < 60 ? `${s} s` : `${Math.floor(s / 60)} min ${String(s % 60).padStart(2, "0")} s`;
}

export const TARGETS: Record<string, string> = { production: "Produção", preview: "Prévia", development: "Desenvolvimento" };
export const FRAMEWORK: Record<string, string> = { nextjs: "Next.js", vite: "Vite", remix: "Remix", astro: "Astro", nuxtjs: "Nuxt", sveltekit: "SvelteKit", "create-react-app": "Create React App", vue: "Vue", gatsby: "Gatsby", hono: "Hono", express: "Express" };
export const fw = (f?: string | null) => (f ? FRAMEWORK[f] ?? f : "Outro");

export function bytes(n: number | string | null | undefined) {
  const v = Number(n ?? 0); if (!v) return "0 B";
  const u = ["B", "KB", "MB", "GB", "TB"]; const i = Math.min(u.length - 1, Math.floor(Math.log(v) / Math.log(1024)));
  return `${(v / 1024 ** i).toFixed(i ? 1 : 0).replace(".", ",")} ${u[i]}`;
}
