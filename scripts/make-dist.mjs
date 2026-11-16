/* Assemble the public artifact: only what the browser needs, nothing else. */
import { cpSync, mkdirSync, readFileSync, readdirSync, rmSync, statSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const out = join(root, "dist");

/* Optional search-console verification files (google1234abcd.html) dropped at the root. */
const verificationFiles = readdirSync(root).filter((file) =>
  /^google[a-z0-9]+\.html$/i.test(file),
);

const PUBLIC_FILES = [
  "index.html",
  "robots.txt",
  "sitemap.xml",
  "_headers",
  "_redirects",
  ...verificationFiles,
];

rmSync(out, { recursive: true, force: true });
mkdirSync(out, { recursive: true });

for (const file of PUBLIC_FILES) cpSync(join(root, file), join(out, file));
cpSync(join(root, "assets"), join(out, "assets"), { recursive: true });

/* The French page is a real directory with its own URL (/fr/), not a copy of the
   Arabic document: it ships as-is so relative `../assets/…` paths keep working. */
cpSync(join(root, "fr"), join(out, "fr"), { recursive: true });

/* Browsers probe /favicon.ico before reading <link rel="icon">: ship it at the root. */
cpSync(join(root, "assets", "img", "favicon.ico"), join(out, "favicon.ico"));

/* Stamp the sitemap with the build date: `lastmod` can never go stale again. */
const sitemap = join(out, "sitemap.xml");
writeFileSync(
  sitemap,
  readFileSync(sitemap, "utf8").replace(
    /<lastmod>[^<]*<\/lastmod>/g,
    `<lastmod>${new Date().toISOString().slice(0, 10)}</lastmod>`,
  ),
);

const walk = (dir) =>
  readdirSync(dir, { withFileTypes: true }).flatMap((entry) =>
    entry.isDirectory() ? walk(join(dir, entry.name)) : [join(dir, entry.name)],
  );

const files = walk(out);
const bytes = files.reduce((sum, file) => sum + statSync(file).size, 0);
console.log(`dist: ${files.length} files, ${(bytes / 1024).toFixed(1)} KB`);
