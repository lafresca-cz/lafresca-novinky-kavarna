// La Fresca – café news API (Netlify Functions v2 + Netlify Blobs).
// Public:  GET  /api/obsah           – what visitors see (no hidden, scheduled or expired items)
//          GET  /foto/<name>         – uploaded photo
// Admin:   POST /api/admin/login     – {heslo} -> session cookie
//          POST /api/admin/logout
//          GET  /api/admin/obsah     – everything, with the revision number
//          POST /api/admin/obsah     – {rev, obsah} save; 409 when somebody else saved meanwhile
//          POST /api/admin/foto      – image bytes -> {url}
import { getStore } from "@netlify/blobs";
import { createHash, createHmac, randomUUID, timingSafeEqual } from "node:crypto";
import vychozi from "../lib/vychozi.mjs";

export const config = { path: ["/api/*", "/foto/*"] };

const KAVARNY = ["NHQ", "SHQ"];
const SESSION_HOURS = 12;
const MAX_FOTO = 4 * 1024 * 1024;

const store = (name) => getStore({ name, consistency: "strong" });
const json = (data, status = 200, headers = {}) =>
  new Response(JSON.stringify(data), {
    status,
    headers: { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store", ...headers },
  });
const env = (k) => (globalThis.Netlify?.env?.get(k) ?? process.env[k] ?? "").trim();

/* ---------- session ---------- */
// derived from the password, so changing the password logs everyone out
const secret = () => {
  const pw = env("ADMIN_PASSWORD");
  return pw ? createHash("sha256").update("lf-novinky|" + pw).digest("hex") : null;
};
const hmac = (body) => createHmac("sha256", secret()).update(body).digest("base64url");
function sign(payload) {
  const body = Buffer.from(JSON.stringify(payload)).toString("base64url");
  return body + "." + hmac(body);
}
function verify(token) {
  if (!token || !token.includes(".")) return false;
  const [body, sig] = token.split(".");
  const a = Buffer.from(sig), b = Buffer.from(hmac(body));
  if (a.length !== b.length || !timingSafeEqual(a, b)) return false;
  try { return JSON.parse(Buffer.from(body, "base64url").toString()).exp > Date.now(); } catch { return false; }
}
const cookieOf = (req) => (req.headers.get("cookie") || "").split(/;\s*/).find((c) => c.startsWith("lf_novinky="))?.slice(11);
const cookie = (val, maxAge) => `lf_novinky=${val}; Path=/api/admin; HttpOnly; Secure; SameSite=Strict; Max-Age=${maxAge}`;
const samePw = (a, b) => timingSafeEqual(createHash("sha256").update(a).digest(), createHash("sha256").update(b).digest());

/* 8 wrong passwords in 15 minutes lock the login for 15 minutes */
async function fails() {
  const s = await store("meta").get("login", { type: "json" });
  return (s?.fails || []).filter((t) => t > Date.now() - 15 * 60e3);
}

/* ---------- content ---------- */
const line = (v, max = 200) => String(v ?? "").replace(/[\u0000-\u001f\u007f]/g, " ").trim().slice(0, max);
const text = (v, max = 4000) => String(v ?? "").replace(/\r\n?/g, "\n").replace(/[\u0000-\u0009\u000b-\u001f\u007f]/g, " ").trim().slice(0, max);
const date = (v) => (/^\d{4}-\d{2}-\d{2}$/.test(v || "") ? v : "");
// only our own pictures: bundled ones or uploads
const photo = (v) => (/^\/(img|foto)\/[\w.-]+$/.test(v || "") ? v : "");
const places = (v) => KAVARNY.filter((k) => Array.isArray(v) && v.includes(k));
const id = (v) => (/^[\w-]{1,64}$/.test(v || "") ? v : randomUUID());
const list = (v, max) => (Array.isArray(v) ? v.slice(0, max) : []);

const page = (p) => ({ stitek: line(p?.stitek, 60), nadpis: text(p?.nadpis, 120), text: text(p?.text, 600), foto: photo(p?.foto) });

function tidy(o = {}) {
  return {
    uvod: page(o.uvod),
    kavarny: Object.fromEntries(KAVARNY.map((k) => [k, page(o.kavarny?.[k])])),
    aktuality: list(o.aktuality, 500).map((a) => ({
      id: id(a.id), nadpis: line(a.nadpis), text: text(a.text), foto: photo(a.foto), popis: line(a.popis, 400),
      kde: places(a.kde), od: date(a.od), do: date(a.do), nahore: !!a.nahore, skryto: !!a.skryto,
    })),
    nabidka: list(o.nabidka, 100).map((n) => ({
      id: id(n.id), typ: n.typ === "karta" ? "karta" : "banner", nadpis: text(n.nadpis, 120),
      foto: photo(n.foto), popis: line(n.popis, 600), kde: places(n.kde), skryto: !!n.skryto,
      polozky: list(n.polozky, 30).map((p) => ({ text: line(p.text, 120), foto: photo(p.foto) })).filter((p) => p.text),
    })),
    kontakt: {
      podekovani: line(o.kontakt?.podekovani), podpis: line(o.kontakt?.podpis, 80), jmeno: line(o.kontakt?.jmeno, 80),
      telefon: line(o.kontakt?.telefon, 40), email: line(o.kontakt?.email, 120),
      foto: photo(o.kontakt?.foto), qr: photo(o.kontakt?.qr),
    },
  };
}
function problem(o) {
  if (!o.uvod.nadpis || KAVARNY.some((k) => !o.kavarny[k].nadpis)) return "Nadpis stránky nesmí zůstat prázdný.";
  for (const a of o.aktuality) {
    if (!a.nadpis) return "Aktualita musí mít nadpis.";
    if (!a.kde.length) return `Vyber kavárnu u aktuality „${a.nadpis}“.`;
    if (!a.od) return `Doplň datum u aktuality „${a.nadpis}“.`;
    if (a.do && a.do < a.od) return `U aktuality „${a.nadpis}“ je konec dřív než začátek.`;
  }
  for (const n of o.nabidka) {
    if (!n.nadpis) return "Položka nabídky musí mít název.";
    if (!n.kde.length) return `Vyber kavárnu u nabídky „${n.nadpis.replace(/\n/g, " ")}“.`;
    if (!n.foto) return `Chybí obrázek u nabídky „${n.nadpis.replace(/\n/g, " ")}“.`;
  }
  return "";
}
const load = async () => (await store("obsah").get("web", { type: "json" })) || { rev: 0, obsah: vychozi };
const today = () => new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/Prague" }).format(new Date());

function visible(o) {
  const d = today();
  return {
    ...o,
    aktuality: o.aktuality
      .filter((a) => !a.skryto && a.od <= d && (!a.do || a.do >= d))
      .sort((a, b) => b.nahore - a.nahore || b.od.localeCompare(a.od)),
    nabidka: o.nabidka.filter((n) => !n.skryto),
  };
}

/* ---------- photos ---------- */
function imageType(b) {
  if (b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff) return ["jpg", "image/jpeg"];
  if (b.subarray(0, 8).toString("hex") === "89504e470d0a1a0a") return ["png", "image/png"];
  if (b.subarray(0, 4).toString("latin1") === "RIFF" && b.subarray(8, 12).toString("latin1") === "WEBP") return ["webp", "image/webp"];
  return null;
}
async function saveFoto(req) {
  const buf = Buffer.from(await req.arrayBuffer());
  if (buf.length > MAX_FOTO) return json({ error: "Obrázek je moc velký (max. 4 MB)." }, 413);
  const t = imageType(buf);
  if (!t) return json({ error: "Nepodporovaný formát. Použij JPG, PNG nebo WebP." }, 415);
  const name = `${randomUUID()}.${t[0]}`;
  await store("foto").set(name, new Blob([buf]), { metadata: { type: t[1] } });
  return json({ ok: true, url: "/foto/" + name });
}

/* ---------- routes ---------- */
export default async (req) => {
  const path = new URL(req.url).pathname.replace(/\/+$/, "");
  const route = req.method + " " + path;

  if (path.startsWith("/foto/") && req.method === "GET") {
    const name = path.slice(6);
    const r = /^[\w-]+\.(jpg|png|webp)$/.test(name) && (await store("foto").getWithMetadata(name, { type: "arrayBuffer" }));
    if (!r) return new Response("Obrázek nenalezen", { status: 404 });
    return new Response(r.data, {
      headers: { "Content-Type": r.metadata.type, "Cache-Control": "public, max-age=31536000, immutable", "X-Content-Type-Options": "nosniff" },
    });
  }
  if (route === "GET /api/obsah") return json(visible((await load()).obsah));
  if (!path.startsWith("/api/admin/")) return json({ error: "Nenalezeno." }, 404);
  if (!secret()) return json({ error: "Administrace není nastavená: chybí proměnná ADMIN_PASSWORD." }, 503);

  if (route === "POST /api/admin/login") {
    const f = await fails();
    if (f.length >= 8) return json({ error: "Příliš mnoho pokusů. Zkus to znovu za 15 minut." }, 429);
    const body = await req.json().catch(() => ({}));
    if (!samePw(String(body?.heslo || ""), env("ADMIN_PASSWORD"))) {
      await store("meta").setJSON("login", { fails: [...f, Date.now()] });
      await new Promise((r) => setTimeout(r, 700));
      return json({ error: "Nesprávné heslo." }, 401);
    }
    return json({ ok: true }, 200, { "Set-Cookie": cookie(sign({ exp: Date.now() + SESSION_HOURS * 3600e3 }), SESSION_HOURS * 3600) });
  }
  if (route === "POST /api/admin/logout") return json({ ok: true }, 200, { "Set-Cookie": cookie("", 0) });

  if (!verify(cookieOf(req))) return json({ error: "Přihlášení vypršelo. Přihlas se prosím znovu." }, 401);

  if (route === "GET /api/admin/obsah") return json({ ...(await load()), dnes: today() });
  if (route === "POST /api/admin/obsah") {
    const body = await req.json().catch(() => null);
    if (!body?.obsah) return json({ error: "Změnu se nepodařilo přečíst." }, 400);
    const now = await load();
    if (body.rev !== now.rev) return json({ error: "Mezitím někdo uložil jinou změnu. Načti stránku znovu a úpravu zopakuj." }, 409);
    const obsah = tidy(body.obsah);
    const err = problem(obsah);
    if (err) return json({ error: err }, 400);
    const next = { rev: now.rev + 1, ulozeno: new Date().toISOString(), obsah };
    await store("obsah").setJSON("web", next);
    return json({ ok: true, ...next });
  }
  if (route === "POST /api/admin/foto") return saveFoto(req);
  return json({ error: "Nenalezeno." }, 404);
};
