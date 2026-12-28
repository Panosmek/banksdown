import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const source = join(root, "dist", "index.html");
const target = join(root, "dist", "greekcartel", "index.html");

const title = "Greek Banking Cartel, 2026 Fee Rulings &amp; Bank Outages — BanksDown";
const description = "2026 Greek court rulings on illegal monthly bank account fees, the 2023 Hellenic Competition Commission cartel decision, Greek banking outages, and alternatives.";
const url = "https://banksdown.com/greekcartel";

let html = readFileSync(source, "utf8");
const replacements = [
  [/<title>[^<]*<\/title>/, `<title>${title}</title>`],
  [/<meta name="description" content="[^"]*" \/>/, `<meta name="description" content="${description}" />`],
  [/<link rel="canonical" href="[^"]*" \/>/, `<link rel="canonical" href="${url}" />`],
  [/<meta property="og:title" content="[^"]*" \/>/, `<meta property="og:title" content="${title}" />`],
  [/<meta property="og:description" content="[^"]*" \/>/, `<meta property="og:description" content="${description}" />`],
  [/<meta property="og:url" content="[^"]*" \/>/, `<meta property="og:url" content="${url}" />`],
  [/<meta name="twitter:title" content="[^"]*" \/>/, `<meta name="twitter:title" content="${title}" />`],
  [/<meta name="twitter:description" content="[^"]*" \/>/, `<meta name="twitter:description" content="${description}" />`]
];

for (const [pattern, value] of replacements) {
  if (!pattern.test(html)) {
    throw new Error("Missing metadata tag for " + pattern);
  }
  html = html.replace(pattern, value);
}

mkdirSync(dirname(target), { recursive: true });
writeFileSync(target, html);
