/* Assemble the public artifact: only what the browser needs, nothing else. */
import { cpSync, mkdirSync, readdirSync, rmSync, statSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const out = join(root, "dist");

/* Optional search-console verification files (google1234abcd.html) dropped at the root. */
const verificationFiles = readdirSync(root).filter((file) =>
  /^google[a-z0-9]+\.html$/i.test(file),
);

const PUBLIC_FILES = ["index.html", "robots.txt", "sitemap.xml", "_headers", ...verificationFiles];

rmSync(out, { recursive: true, force: true });
mkdirSync(out, { recursive: true });

for (const file of PUBLIC_FILES) cpSync(join(root, file), join(out, file));
cpSync(join(root, "assets"), join(out, "assets"), { recursive: true });

const walk = (dir) =>
  readdirSync(dir, { withFileTypes: true }).flatMap((entry) =>
    entry.isDirectory() ? walk(join(dir, entry.name)) : [join(dir, entry.name)],
  );

const files = walk(out);
const bytes = files.reduce((sum, file) => sum + statSync(file).size, 0);
console.log(`dist: ${files.length} files, ${(bytes / 1024).toFixed(1)} KB`);
