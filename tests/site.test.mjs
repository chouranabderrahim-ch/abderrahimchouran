/* Contract tests for the single-page site. No dependencies: node --test. */
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync, existsSync } from "node:fs";
import { gzipSync } from "node:zlib";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const read = (p) => readFileSync(join(root, p), "utf8");

const html = read("index.html");
const js = read("assets/js/main.js");
const css = read("assets/css/site.css");

const DOMAIN = "https://abderrahimchouran.ma/";
const ld = JSON.parse(
  html.match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/)[1],
);
const meta = (key) => {
  const m = html.match(new RegExp(`<meta (?:property|name)="${key}" content="([^"]*)"`));
  return m ? m[1] : null;
};
const section = (id) => {
  const start = html.indexOf(`id="${id}"`);
  assert.notEqual(start, -1, `section #${id} is missing`);
  return html.slice(start, html.indexOf("</section>", start));
};

test("domain: canonical, og:url and JSON-LD all point at the official personal domain", () => {
  const canonical = html.match(/<link rel="canonical" href="([^"]+)"/)[1];
  assert.equal(canonical, DOMAIN);
  assert.equal(meta("og:url"), DOMAIN);
  assert.equal(ld.url, DOMAIN);
  assert.equal(ld["@type"], "DrivingSchool");
});

test("domain: social images are absolute and live on the same domain", () => {
  for (const key of ["og:image", "twitter:image"]) {
    const value = meta(key);
    assert.ok(value.startsWith(DOMAIN), `${key} must be absolute on ${DOMAIN}`);
    assert.match(value, /og-cover\.png$/);
  }
  assert.equal(ld.image, meta("og:image"));
});

test("no leftovers from the old hosting path or the group branches", () => {
  assert.ok(!html.includes("chouran.ma/abderrahim"), "old canonical path still present");
  for (const branch of ["شوران النجاح", "النجاح — تامسنا", "الأطلس", "المغرب العربي", "الشيخ الظاوي", "تمارة"]) {
    assert.ok(!html.includes(branch), `other branch leaked: ${branch}`);
  }
});

test("identity: the director/monitor role is stated in Arabic and French", () => {
  assert.match(html, /<h1[^>]*>[\s\S]*?عبد الرحيم شوران/);
  assert.ok(html.includes("مدير ومدرّب تعليم السياقة"));
  assert.ok(html.includes("Directeur &amp; Moniteur de conduite"));
  assert.match(meta("description"), /مدير/);
});

test("registration: a dedicated section explains the steps for Nour 1", () => {
  const reg = section("inscription");
  assert.ok(reg.includes("الأصناف"), "categories missing");
  for (const cat of [">A<", ">B<", ">C<", ">EC<"]) assert.ok(reg.includes(cat), `category ${cat} missing`);
  const steps = reg.match(/<li class="flex gap-4">/g) || [];
  assert.ok(steps.length >= 4, `expected 4 registration steps, found ${steps.length}`);
  assert.ok(reg.includes("wa.me/212661539712"), "registration WhatsApp CTA missing");
  assert.ok(reg.includes("الشهادة الطبية"), "documents hint missing");
});

test("branch facts: full address, two phone numbers, verified coordinates", () => {
  assert.ok(html.includes("الشقة رقم 01"), "apartment number missing");
  assert.ok(html.includes("إقامة النور 1"));
  assert.ok(html.includes("تامسنا 12200"));
  assert.equal(ld.address.streetAddress.includes("الشقة رقم 01"), true);
  assert.equal(ld.address.postalCode, "12200");
  assert.equal(ld.telephone, "+212661539712");
  assert.equal(ld.geo.latitude, 33.8458269);
  assert.equal(ld.geo.longitude, -6.9393279);
  assert.ok(html.includes("tel:+212537480404"));
  assert.ok(html.includes("tel:+212661539712"));
});

test("published branch statistics are quoted with their source and period", () => {
  const reg = section("inscription");
  assert.ok(reg.includes("85.78"), "theory first-attempt rate missing");
  assert.ok(reg.includes("82.38"), "practical first-attempt rate missing");
  assert.ok(html.includes("NARSA"));
  assert.ok(html.includes("2022"));
  assert.ok(html.includes("2025"));
});

test("navigation: every section is reachable on desktop, mobile and footer", () => {
  for (const id of ["about", "videos", "formation", "inscription", "contact"]) {
    const count = (html.match(new RegExp(`href="#${id}"`, "g")) || []).length;
    assert.ok(count >= 3, `#${id} has only ${count} entry points`);
  }
  const ids = new Set([...html.matchAll(/id="([^"]+)"/g)].map((m) => m[1]));
  for (const [, target] of html.matchAll(/href="#([^"]+)"/g)) {
    assert.ok(ids.has(target), `dangling anchor #${target}`);
  }
});

test("video facade: six lessons, zero YouTube iframes before a click", () => {
  const buttons = html.match(/data-video="/g) || [];
  assert.equal(buttons.length, 6);
  assert.equal((html.match(/data-video-title="/g) || []).length, 6);
  assert.equal((html.match(/<iframe/g) || []).length, 1, "only the map may ship an iframe");
  assert.ok(html.includes("google.com/maps"));
  assert.ok(js.includes("youtube-nocookie.com/embed/"));
});

test("SEO/schema: founder, map, channel and Arabic name are declared", () => {
  assert.equal(ld.founder.name, "عبد الرحيم شوران");
  assert.match(ld.founder.jobTitle, /مدير/);
  assert.ok(ld.sameAs.some((url) => url.includes("youtube.com/@ChouranAbderrahim")));
  assert.ok(ld.hasMap.includes("maps.app.goo.gl"));
  assert.ok(ld.address.addressCountry === "MA");
});

test("accessibility and hygiene: RTL, one H1, skip link, no placeholders", () => {
  assert.ok(html.includes('<html lang="ar" dir="rtl">'));
  assert.equal((html.match(/<h1/g) || []).length, 1);
  assert.ok(html.includes("تجاوز إلى المحتوى"));
  assert.match(html, /<iframe[^>]+title="/);
  assert.ok(!/lorem ipsum|TODO|FIXME|placeholder/i.test(html), "placeholder token found");
  for (const tag of html.match(/<a [^>]*target="_blank"[^>]*>/g) || []) {
    assert.match(tag, /rel="noopener"/);
  }
});

test("budget: CSS stays under 12 KB gzipped and JS stays dependency-free", () => {
  assert.ok(gzipSync(Buffer.from(css), { level: 9 }).length < 12 * 1024);
  assert.ok(!/\bimport\s|\brequire\(/.test(js), "runtime dependency introduced");
  assert.ok(!/\bconsole\.log\(/.test(js), "ungated console.log introduced");
});

test("categories: A/B/C/EC carry the official NARSA age, hours, exam and dossier", () => {
  const enrolment = section("inscription");

  for (const id of ["cat-a", "cat-b", "cat-c", "cat-ec"]) {
    assert.ok(enrolment.includes(`id="${id}"`), `missing category card #${id}`);
  }

  // minimum ages: A and B 18, C and EC 21
  assert.match(enrolment, /18 سنة/);
  assert.match(enrolment, /21 سنة/);

  // theory exam: 46 questions / 38 for A, C, EC — 40 / 32 for B
  assert.match(enrolment, /38\s*\/\s*46/);
  assert.match(enrolment, /32\s*\/\s*40/);

  // official vehicle definitions
  assert.match(enrolment, /125 سم³/);
  assert.match(enrolment, /3[.,]5 طن|3500 كغ/);
  assert.match(enrolment, /750 كغ/);

  // dossier items NARSA requires, written out instead of "ask the office"
  assert.match(enrolment, /شهادة طبية/);
  assert.match(enrolment, /3 أشهر/);
  assert.match(enrolment, /35\s*[×x]\s*45/);
  assert.match(enrolment, /نسخة من الرخصة/);
  assert.match(enrolment, /شهادة نهاية التكوين/);

  // one prefilled WhatsApp entry per category
  assert.ok((enrolment.match(/data-wa-text="[^"]*لصنف/g) || []).length >= 4);

  // native disclosure widgets, no JS dependency
  assert.ok((enrolment.match(/<details/g) || []).length >= 4);
  assert.ok((enrolment.match(/<summary/g) || []).length >= 4);

  // claim is sourced, not invented
  assert.match(enrolment, /khadamatnarsa\.ma/);
});

test("search console: the Google verification meta is the last element in <head>", () => {
  const head = html.slice(0, html.indexOf("</head>"));
  const marker =
    '<meta name="google-site-verification" content="Wj4FJJFdbfouXnGcGGt3e0oTBSlvm_xb9HAWY_h9UYc" />';
  assert.ok(head.includes(marker), "verification meta missing");
  assert.match(head.slice(head.lastIndexOf(marker) + marker.length), /^\s*$/);
  assert.equal((html.match(/google-site-verification/g) || []).length, 1, "tag duplicated");
});

test("branding: institutional logo and real category photos are wired as files", () => {
  assert.equal((html.match(/src="assets\/img\/logo-chouran\.svg"/g) || []).length, 2, "logo must render in header and footer");
  assert.equal(ld.logo, `${DOMAIN}assets/img/logo-chouran.svg`);
  assert.match(html, /<link rel="apple-touch-icon" href="assets\/img\/apple-touch-icon\.png">/);

  for (const cat of ["a", "b", "c", "ec"]) {
    const img = html.match(new RegExp(`<img src="assets/img/cat-${cat}\\.webp"[^>]*>`));
    assert.ok(img, `category photo ${cat} not mapped`);
    assert.match(img[0], /alt="[^"]*شوران[^"]*"/, `category photo ${cat} needs a descriptive alt`);
    assert.match(img[0], /width="480" height="270"/, `category photo ${cat} needs intrinsic size`);
    assert.match(img[0], /srcset="assets\/img\/cat-\w+-320\.webp 320w, assets\/img\/cat-\w+\.webp 480w"/);
    assert.match(img[0], /sizes="\(min-width: 640px\) 476px, 300px"/);
    assert.match(img[0], /loading="lazy"/);

    // reduced-motion users get the still frame instead of the animation
    assert.match(
      html,
      new RegExp(`<source media="\\(prefers-reduced-motion: reduce\\)" srcset="assets/img/cat-${cat}-still\\.webp">`),
    );
    assert.ok(!html.includes(`assets/img/cat-${cat}.svg`), `cartoon asset cat-${cat}.svg still referenced`);
  }

  // the fleet photos come from the group archive and the caption says so
  assert.match(html, /الأرشيف الرسمي لأسطول مؤسسة شوران/);
  assert.match(html, /href="https:\/\/chouran\.ma\/"/);
  assert.match(html, /التواصل مع فرع النور 1/);

  // every local asset the document points at exists in the repo, so nothing 404s in prod
  const local = new Set([
    ...[...html.matchAll(/(?:src|href)="(assets\/[^"]+)"/g)].map((m) => m[1]),
    ...[...html.matchAll(/srcset="([^"]+)"/g)].flatMap((m) => m[1].split(",").map((s) => s.trim().split(" ")[0])),
  ]);
  assert.ok(local.size >= 12, `expected the asset set, found ${local.size}`);
  for (const src of local) assert.ok(existsSync(join(root, src)), `missing asset: ${src}`);
});

test("deployment: _headers ships the security policy, robots and sitemap", () => {
  const toml = read("netlify.toml");
  assert.match(toml, /publish\s*=\s*"dist"/);
  assert.match(toml, /command\s*=\s*"npm run dist"/);
  assert.ok(!/\[\[headers\]\]/.test(toml), "headers duplicated: they belong in _headers");

  const headers = read("_headers");
  assert.match(headers, /^\/\*$/m);
  assert.match(headers, /Content-Security-Policy: default-src 'self'/);
  assert.match(headers, /X-Content-Type-Options: nosniff/);
  assert.match(headers, /X-Frame-Options: SAMEORIGIN/);
  assert.match(headers, /Referrer-Policy: strict-origin-when-cross-origin/);
  assert.match(headers, /frame-src https:\/\/www\.google\.com https:\/\/www\.youtube-nocookie\.com/);
  assert.match(headers, /upgrade-insecure-requests/);
  assert.match(headers, /\/assets\/img\/\*[\s\S]*Cache-Control: public, max-age=604800/);
  assert.match(read("scripts/make-dist.mjs"), /"_headers"/);
  assert.match(read("scripts/make-dist.mjs"), /google\[a-z0-9\]\+\\\.html/, "verification files must ship");

  assert.match(read("robots.txt"), /Sitemap: https:\/\/abderrahimchouran\.ma\/sitemap\.xml/);
  assert.match(read("sitemap.xml"), /<loc>https:\/\/abderrahimchouran\.ma\/<\/loc>/);

  const pkg = JSON.parse(read("package.json"));
  assert.match(pkg.scripts.dist, /make-dist\.mjs/);
});

