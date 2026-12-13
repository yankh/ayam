// Lecture du contenu : fiches projets, réglages du site, choix de la planche.
import fs from "node:fs";
import path from "node:path";

export const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), "..");
const read = (p) => fs.readFileSync(path.join(ROOT, p), "utf8");

export function parseFields(text) {
  const data = {};
  for (const line of text.split("\n")) {
    const m = line.match(/^([a-z_]+):\s*(.*)$/);
    if (m) data[m[1]] = m[2].trim();
  }
  return data;
}

export function loadSite() {
  return parseFields(read("content/site.txt"));
}

export function loadChoix() {
  try { return JSON.parse(read("content/choix.json")); } catch { return { accueil: [], miniature: {} }; }
}

export function loadProjets() {
  const imgs = fs.readdirSync(path.join(ROOT, "static/img/p")).filter((f) => f.endsWith(".webp")).map((f) => f.replace(/\.webp$/, ""));
  const choix = loadChoix();
  return fs
    .readdirSync(path.join(ROOT, "content/projets"))
    .filter((f) => f.endsWith(".md"))
    .sort()
    .map((f) => {
      const [head, ...rest] = read(`content/projets/${f}`).split(/\n---\n/);
      const p = parseFields(head);
      p.slug = f.replace(/^\d+-/, "").replace(/\.md$/, "");
      p.texte = rest.join("\n---\n").trim();
      p.images = imgs
        .filter((n) => n.startsWith(p.slug + "-") && /^\d+$/.test(n.slice(p.slug.length + 1)))
        .sort((a, b) => +a.slice(p.slug.length + 1) - +b.slice(p.slug.length + 1));
      p.miniature = choix.miniature?.[p.slug] && p.images.includes(choix.miniature[p.slug]) ? choix.miniature[p.slug] : p.images[0];
      p.roles = (p.roles || "").split(",").map((x) => x.trim()).filter(Boolean);
      p.festivals = (p.festivals || "").split("·").map((x) => x.trim()).filter(Boolean);
      const [kind, ...v] = (p.video || "").split(":");
      p.youtube = kind === "youtube" ? v.join(":") : "";
      p.lien = kind === "lien" ? v.join(":") : "";
      return p;
    });
}
