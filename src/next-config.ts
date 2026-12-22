import type { NextConfig } from "next";

type Kopf = Awaited<ReturnType<NonNullable<NextConfig["headers"]>>>[number];

/** *.vercel.app nie indexieren: Duplikate der echten Domain. Gilt für Seiten und Dateien. */
export const VERCEL_NOINDEX: Kopf = {
  source: "/:path*",
  has: [{ type: "host", value: "(?<vercel>.*)\\.vercel\\.app" }],
  headers: [{ key: "X-Robots-Tag", value: "noindex, nofollow" }],
};

/** vorschau.<kundendomain> (Freigabe durch den Kunden) nie indexieren, sonst steht sie als Doppelgänger bei Google. */
export const VORSCHAU_NOINDEX: Kopf = {
  source: "/:path*",
  has: [{ type: "host", value: "vorschau\\.(?<vorschau>.*)" }],
  headers: [{ key: "X-Robots-Tag", value: "noindex, nofollow" }],
};

/** Jeder Vorschau-Bau bei Vercel, unter welcher Adresse auch immer. */
const VORSCHAU_BAU_NOINDEX: Kopf = {
  source: "/:path*",
  headers: [{ key: "X-Robots-Tag", value: "noindex, nofollow" }],
};

/**
 * next.config.ts jeder Kunden-Website:
 *   export default mitKern({ trailingSlash: true, … });
 * Ergänzt den noindex-Kopf für *.vercel.app, vorschau.* und jeden Vorschau-Bau, ohne eigene headers() zu verlieren.
 */
export function mitKern(config: NextConfig = {}): NextConfig {
  const eigene = config.headers;
  return {
    ...config,
    async headers() {
      const vorschau = process.env.VERCEL_ENV === "preview" ? [VORSCHAU_BAU_NOINDEX] : [];
      return [VERCEL_NOINDEX, VORSCHAU_NOINDEX, ...vorschau, ...(eigene ? await eigene() : [])];
    },
  };
}
