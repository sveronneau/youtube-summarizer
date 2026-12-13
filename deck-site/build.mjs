#!/usr/bin/env node
// deck-site build: src/_head.html + src/sections/*.html (sorted) + src/_foot.html -> index.html
// Zero dependencies. Usage: node deck-site/build.mjs   (works from any cwd)
import { readFileSync, readdirSync, writeFileSync, existsSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const root = dirname(fileURLToPath(import.meta.url));
const src = join(root, "src");
const sectionsDir = join(src, "sections");

const read = (p) => readFileSync(p, "utf8").replace(/^\uFEFF/, "");

const head = read(join(src, "_head.html"));
const foot = read(join(src, "_foot.html"));
const sections = existsSync(sectionsDir)
  ? readdirSync(sectionsDir)
      .filter((f) => f.endsWith(".html"))
      .sort((a, b) => a.localeCompare(b, "en", { numeric: true }))
  : [];

const problems = [];
const ids = new Set();
const parts = sections.map((f) => {
  const html = read(join(sectionsDir, f));
  // Light lint for contract rules (CSP + security).
  if (/<script\b/i.test(html)) problems.push(`${f}: inline <script> is not allowed (CSP)`);
  if (/\sstyle\s*=/i.test(html)) problems.push(`${f}: inline style="" is not allowed (CSP)`);
  if (/\son[a-z]+\s*=/i.test(html)) problems.push(`${f}: on*= handlers are not allowed (CSP)`);
  for (const m of html.matchAll(/\sid="([^"]+)"/g)) {
    if (ids.has(m[1])) problems.push(`${f}: duplicate id "${m[1]}"`);
    ids.add(m[1]);
  }
  return `<!-- ===== ${f} ===== -->\n${html.trim()}\n`;
});

const out = `${head.trimEnd()}\n${parts.join("\n")}${foot.trimStart()}`;
writeFileSync(join(root, "index.html"), out, "utf8");

for (const p of problems) console.warn("WARN", p);
console.log(`built index.html from ${sections.length} section(s)${problems.length ? `, ${problems.length} warning(s)` : ""}`);
