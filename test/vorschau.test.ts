// Vorschau-Domain vorschau.<kunde> (Tobi 22.12.2026): nie indexieren, nie in der Statistik zählen.
import { test, afterEach } from "node:test";
import assert from "node:assert/strict";
import { mitKern } from "../src/next-config.ts";
import { matomoKonfig, sollGezaehltWerden } from "../src/matomo.ts";

const vorher = process.env.VERCEL_ENV;
afterEach(() => { if (vorher === undefined) delete process.env.VERCEL_ENV; else process.env.VERCEL_ENV = vorher; });

const trifft = (muster: string, host: string) => new RegExp(`^${muster}$`).test(host);
const gesperrt = async (host: string) => {
  const koepfe = await mitKern({}).headers!();
  return koepfe.some((k) => k.headers.some((h) => h.key === "X-Robots-Tag" && h.value.includes("noindex"))
    && (!k.has || k.has.every((b) => b.type === "host" && trifft(b.value!, host))));
};

test("vorschau.<domain> trägt noindex, die echte Domain nicht", async () => {
  delete process.env.VERCEL_ENV;
  assert.equal(await gesperrt("vorschau.musterbau.example"), true);
  assert.equal(await gesperrt("musterbau.vercel.app"), true);
  assert.equal(await gesperrt("www.musterbau.example"), false);
  assert.equal(await gesperrt("musterbau-vorschau.example"), false);
});

test("jeder Vorschau-Bau trägt noindex, egal unter welcher Adresse", async () => {
  process.env.VERCEL_ENV = "preview";
  assert.equal(await gesperrt("irgendwas.musterbau.example"), true);
  process.env.VERCEL_ENV = "production";
  assert.equal(await gesperrt("irgendwas.musterbau.example"), false);
});

test("Vorschau zählt nie in Matomo", () => {
  const env = { MATOMO_URL: "https://m.example", MATOMO_SITE_ID: "1", MATOMO_TRACKING_TOKEN: "x" };
  assert.equal(matomoKonfig({ ...env, VERCEL_ENV: "preview" }), null);
  assert.notEqual(matomoKonfig({ ...env, VERCEL_ENV: "production" }), null);
  const headers = new Headers({ "sec-fetch-dest": "document", "accept-language": "de", "user-agent": "Mozilla/5.0 Chrome/158" });
  assert.equal(sollGezaehltWerden({ method: "GET", url: "https://vorschau.musterbau.example/", headers }), false);
  assert.equal(sollGezaehltWerden({ method: "GET", url: "https://www.musterbau.example/", headers }), true);
});
