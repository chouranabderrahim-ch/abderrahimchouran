# PROJECT_MAP

Product: **personal official site** — Abderrahim Chouran, directeur & moniteur de conduite,
مؤسسة شوران لتعليم السياقة — فرع النور 1 (شوران النور), تامسنا, Morocco.
Domain: **https://abderrahimchouran.ma/** — live, TLS + Force HTTPS on, DNS at Genious.
Live now: **https://abderrahimchouran.ma/** (HTTP 200, HTTP/2, production CSP, TLS 1.3, v3 deployed 2026-11-16).
Repo: `C:\Users\HP\Documents\Projet par défaut` · branch `main`
Spec received: 2026-11-13 · v2 (personal domain + registration) shipped 2026-11-13 · v3 (French page, valid Schema.org, GBP hours/socials, W3C-valid markup) **shipped 2026-11-16** · v3.2 (official CHOURAN mark + regenerated brand icons) **shipped in v3.4** · v3.3 Phase C (address/hours card split, brand contact card, French video lessons) **shipped in v3.4** · v3.4 (prefecture nomenclature + seven working-hours cards) **shipped 2026-11-17** · v3.5 (owner-supplied Google Maps destination) **shipped 2026-11-18** · Status: **`LIVE — v3.5, deploy `6afd59ab9d5a1f65aa6d7a09``**

Two documents, one goal: a WhatsApp message or a phone call. `/` serves Arabic (`dir="rtl"`),
`/fr/` serves genuine French copy (`dir="ltr"`); every section on both serves that goal.

---

## [TECH_STACK]

Versions verified against the registry/distribution on 2026-11-13, not from memory.

| Layer | Choice | Version | Why |
|---|---|---|---|
| Markup | HTML5, two documents: `/` Arabic (`lang="ar" dir="rtl"`), `/fr/` French (`lang="fr" dir="ltr"`) | — | No routing, no template engine; each page is complete HTML |
| Styling | Tailwind CSS (**compiled**, not the CDN) | `4.3.5` (`latest`, not deprecated) | CDN build is dev-only; compiled output is 36.5 KB raw / **6.70 KB gzip** |
| Behaviour | Vanilla JS, IIFE, no globals | ES2020 | 3.9 KB raw / **1.65 KB gzip**; no framework, no hydration |
| Build | `@tailwindcss/cli` via `npm run build` | `4.3.5` | Three scripts: `dev` (watch + minify), `build` (minify), `test` |
| Tests | `node --test` (built-in runner) | Node `26.13.1` | **26 contract tests**, 0 test dependencies |
| Hosting | Netlify (static CDN, free tier) | — | `dist/` artifact only; TLS via Let's Encrypt, `force_ssl` on, no server runtime |
| DNS | Genious.ma (`ns1..ns4.geniousdns.com`) | — | apex `A 75.2.60.5` + `www` `CNAME`; nameservers never moved |
| Runtime | Node.js | `26.13.1` LTS "Lithium" | Build-time only; the page needs no Node at runtime |
| npm | — | `11.20.0` | Bundled with Node 26; npm 12.x deliberately deferred |
| Type | IBM Plex Sans Arabic 400/500/600/700 | self-hosted woff2, `display=swap` | Arabic + Latin subsets in `assets/fonts/` (8 files, **251 KB** total, 2 preloaded). No Google Fonts request: that stylesheet was the single render-blocking dependency at **875 ms** |
| Media | YouTube embeds + Google Maps embed | — | 6 real videos, 1 map, both lazy |

**Runtime dependencies: 0.** Dev dependencies: 2 (`tailwindcss`, `@tailwindcss/cli`).
No deprecated package is used. No analytics, no cookie banner, no tracker.

**Palette** (contrast-audited): navy `#0b1b33` / `#12283f`, mist `#f5f7fa` / `#d7e0ea`,
amber `#f59e0b` / `#b45309`, WhatsApp green `#25d366` (functional only, never decorative).

---

## [SYSTEM_FLOW]

```
Visitor (mostly mobile, from Google Maps / WhatsApp / Instagram)
  │
  ├─ 1. Hero ─────── who? → name + "مدير ومدرّب تعليم السياقة" + branch badge + one CTA (WhatsApp)
  │                  trust: "أكثر من 70 ألفاً" (real subscriber count), notary-free claims
  ├─ 2. About ────── can I trust him? → role at Nour 1 + 3-step method + 4 traits
  ├─ 3. Videos ───── do I understand his teaching? → 6 real lessons, played in place
  ├─ 4. Formation ── what exactly will I learn? → theory → practice → parking → defensive
  ├─ 5. Registration → how do I enrol? → 5 official steps, 4 category cards (A/B/C/EC)
  │                     each with age, hours, theory exam and the literal NARSA dossier
  └─ 6. Contact ──── act now → WhatsApp, mobile tel, landline tel, address, map
       │
       └─► OUTCOME: wa.me opened with a prefilled Arabic message (generic or "I want to enrol
           at Nour 1"), or a phone call.

Exit paths kept alive at every scroll depth: sticky header CTA, hero CTA,
registration CTA, contact CTAs. No form: a form needs a backend, a backend is out of scope.
```

Order is the visitor's question order, not the school's service order.
The French page repeats the same journey in French, with its own copy and its own `WebPage`
node; the switch between `/` and `/fr/` is in the header, the mobile menu and the footer.

Deliberately **absent** (scope guard): pricing, testimonials, invented success rates,
blog, dark mode, newsletter, booking calendar.

---

## [ARCHITECTURE]

```
index.html                 ← Arabic page: 7 sections, semantic landmarks (87.5 KB raw / 14.7 KB gzip)
fr/index.html              ← French page: 6 sections, own copy + own @graph (56.0 KB raw / 10.3 KB gzip)
src/input.css              ← @font-face (8 subsets) + @theme tokens + component classes; explicitly scans fr/index.html
assets/css/site.css        ← build output (minified). Never edited by hand.
                             `npm run dev` and `npm run build` both pass `--minify`, so the
                             watcher can never overwrite the tracked file with a bigger,
                             unminified build (this actually happened once and was fixed).
assets/fonts/*.woff2       ← 8 self-hosted IBM Plex Sans Arabic subsets, 251 KB (400 + 700 arabic preloaded)
assets/js/main.js          ← 5 behaviours, 3.9 KB, no dependencies
assets/img/chouran-logo-{96,192,384}.{webp,png}
                           ← the official CHOURAN mark (red "C", steering wheel, road),
                             imported from the chouran.ma reference project; header renders
                             it through <picture> at 56 px, footer at 40 px on a white plate
assets/img/favicon-32.png  ← brand icons regenerated from the official mark
assets/img/favicon.ico     ← 32×32 PNG inside an ICO container (no ico encoder needed)
assets/img/apple-touch-icon.png / logo-512.png
                           ← 180 and 512 px opaque plates; logo-512 is the JSON-LD logo URL
assets/img/og-cover.png    ← 1200×630 social card (141 KB)
assets/img/yt-*.webp       ← 6 self-hosted 480×270 video posters, 141 KB total
assets/img/branch-*.webp   ← 3 branch photographs at 800 + 480 (3:2 crop), 177 KB total
_headers                   ← CSP + security headers + font/image cache; copied verbatim into dist/
_redirects                 ← `/index.html → /` and `/fr/index.html → /fr/` (301); `/fr → /fr/` is Netlify's own normalisation, never a rule (it loops)
netlify.toml               ← build only: publish dir, command, Node version
scripts/make-dist.mjs      ← assembles dist/: both pages + assets + robots + sitemap (lastmod stamped) + headers + redirects + root /favicon.ico
robots.txt / sitemap.xml   ← two URLs with `xhtml:link` hreflang alternates; image extension on `/`; `lastmod` stamped at build time
DEPLOY.md                  ← runbook: build → Netlify → DNS at Genious → TLS → verify
tests/site.test.mjs        ← 29 contract tests: domain, identity, names, snippet, hours, categories, branding, facade, a11y, FR page, privacy, deploy
package.json               ← 4 scripts, 2 devDependencies, 0 test dependencies
PROJECT_MAP.md             ← this file
```

`dist/` is gitignored; it is produced by `npm run dist` and is the only thing uploaded.

The domain change (2026-11-13) touched only absolute URLs and copy: `canonical`, `og:url`,
`og:image`, `twitter:image`, JSON-LD `url`/`image`, and the branch name. Every asset path
stayed relative, so the site still runs at `/` locally and from any subfolder.

Rules actually applied:

1. **No micro-files.** One HTML, one CSS source, one JS file. No `components/`, `utils/`, `sections/`.
2. **No premature abstraction.** There is no `core/` layer: no logic repeats twice yet.
   `.container-page`, `.section`, `.btn`, `.card`, `.eyebrow`, `.h2` exist because each is used 4+ times.
3. **RTL is native.** Logical utilities (`ms-*`, `ps-*`, `text-start`) and `dir="rtl"` on `<html>`.
   No `left/right` overrides, no `rtl:` patch classes.
4. **Progressive enhancement.** Every WhatsApp link works without JS (`wa.me/<number>`);
   JS only appends the prefilled message. The page renders fully with JS disabled.
5. **Performance is structural, not a plugin.** Zero JS libraries; CSS 6.70 KB gzip;
   below-the-fold images `loading="lazy"`; YouTube is a **facade** — 0 iframes until click.
6. **Identity changes are guarded by tests, not by memory.** `npm test` asserts the domain,
   the branch name, the A/B/C/EC categories, the address, the two phone numbers and the
   absence of the other three branches. A future edit that regresses any of these fails
   before it ships. Legal/registration facts live in the map as owner-confirmable items.

### Logging (protocol 4, scaled honestly)

A static page must not ship a logger. Instead:

- **0 `console.*` calls** on any normal path.
- `?debug` enables one gated `console.debug` channel (`log()` in `main.js`) — four uses.
- Failure path for embeds: if the iframe cannot be created, the visitor is sent to YouTube
  in a new tab instead of being trapped. That is the only error branch, and it is covered.
- No blocking work on input: scroll listener is `{ passive: true }`; no layout reads in the handler.

### Verification log (protocol 2 — executed, not assumed)

| Check | Method | Result |
|---|---|---|
| No console/network errors | CDP `console` + `pageerror` + `requestfailed` during load | **0 errors, 0 failed requests** |
| RTL + language | `document.documentElement.lang/dir` | `ar` / `rtl` |
| Mobile overflow | 390×844 → `scrollWidth − clientWidth` | **0 px** |
| CTA above the fold | 360×740, hero CTA `getBoundingClientRect().bottom` | **502 px** (viewport 740) |
| CTA tap target | same | **48 px** ≥ 44 |
| Small targets | every `a`/`button` at 390 px | **0** below 26 px |
| YouTube facade | count before/after click | **0 → 1** iframe, `youtube-nocookie`, correct `src`, title, caption |
| Video ids | 8 candidates via `youtube.com/oembed` | **HTTP 200**, author = `Chouran Abderrahim` |
| Filters | `grep lorem\|TODO\|FIXME\|placeholder` | **0 hits** |
| Contrast | computed styles, WCAG AA on every text node | **0 failures** (300 nodes scanned) |
| Headings | DOM order | 1 × H1, 5 × H2, 4 × H3 |
| Links | `tel:` ×5, `wa.me` ×5 (prefilled), maps ×1, channel ×1 | all correct; `target=_blank` all `rel="noopener"` |
| A11y basics | skip link, 3 nav landmarks, iframe titles, `aria-expanded`, alt coverage | pass |
| CSS budget | gzip | **6.70 KB** (target < 10 KB) |
| Contract tests | `npm test` (node:test) | **29/29 pass** (v3.4 — adds the seven-card hours and prefecture-nomenclature contracts, AR and FR) |
| Breakpoints | 320 / 390 / 768 / 1024 / 1440, `scrollWidth − clientWidth` | **0 px** at all five |
| Desktop nav | 5 links vs brand/WhatsApp rects, 768 → 1440 | no overlap, mobile menu stays hidden |
| Registration CTA | `wa.me` link after JS message injection | «أرغب في التسجيل بفرع النور 1 (تامسنا)…» |
| Branch exclusivity | grep for the other three branches | **0 hits** |
| Social card | re-captured from the new hero | 1200×630, **141 KB** |
| Deploy artifact | `npm run dist` | **53 files, 2,654.5 KB** (v3.4: prefecture nomenclature, seven independent hours cards on both pages) — no `node_modules`, no tests |
| Production CSP | `dist/` served with the production headers in headless Chrome | **0 violations**; fonts 8/8 loaded, images 16/16, map + YouTube facade work |
| Live deploy | `HEAD https://abderrahimchouran.ma/` on 2026-11-14 | **200**, all 7 headers, single CSP, HSTS `max-age=31536000`, canonical on the apex |
| Live page | headless Chrome against the apex | title/h1/dir/lang OK, fonts loaded, **7/7 images**, map + 6-section nav OK, WhatsApp prefilled, YouTube facade swaps to `youtube-nocookie`, `year=2026` |
| CSP on the live page | `Log.entryAdded` source `security` | **0 violations from our document**; the only 2 come from `about:srcdoc`, i.e. Netlify's mandatory injected badge iframe (its 35 KB HUD cannot be removed on Free: `422 Removing the Netlify badge is not available on this plan`) |
| Access wall | `sso_login` on the project | was `true` → `401`; cleared by `PATCH /sites/{id} {"sso_login":false,"sso_login_context":"all"}`, account-level toggle returns `422 Account is not eligible to update global access controls` |
| DNS | Cloudflare, Google and the local ISP resolver on 2026-11-14 | `A @ = 75.2.60.5`, `CNAME www = abderrahimchouran.netlify.app`, `NS = ns1..ns4.geniousdns.com` — identical on all three |
| TLS | `tls.connect` on 2026-11-14 | Let's Encrypt `CN=abderrahimchouran.ma`, SAN `+ www`, TLS 1.3, valid 2026-11-13 → 2027-02-11, auto-renew |
| HTTPS enforcement | `curl -I http://…` on both hosts | `301` → `https://…`; `https://www` → `301` → `https://abderrahimchouran.ma/` |
| Header delivery | every response | served from `dist/_headers`; `/_headers` itself answers `404` |
| Category content | live HTML on 2026-11-14 | 4 cards (`#cat-a/b/c/ec`), each with age, hours, theory exam and 6–7 dossier items; ages 18/18/21/21, exams 38/46 and 32/40, sourced to `khadamatnarsa.ma` |
| Category layout | headless Chrome at 390 and 1280 px | 0 px horizontal overflow with all dossiers closed **and** open; cards stack on mobile, 2-up on desktop |
| Page weight | built pages, 2026-11-16 | `/` 87.5 KB raw / **14.7 KB gzip**; `/fr/` 56.0 KB raw / **10.3 KB gzip**; CSS 37.2 KB raw / **6.8 KB gzip**; JS 3.9 KB raw / 1.6 KB gzip |
| Netlify badge — SEO | live DOM probe | the injected iframe adds **no text to the document** (`mentionsNetlify: false`), no heading, no link; the badge cannot influence indexing |
| Category photography | 4 animated WebP from `chouran.ma`, self-hosted | real fleet photos (`motorcycle`, `cars`, `truck`, `semi-trailer`), re-encoded at 480w and 320w with the source frame timing preserved (5–18 frames, 8.1–50.5 s loops). `srcset` + `sizes` pick 320w on phones and 480w on desktop; `<source media="(prefers-reduced-motion: reduce)">` swaps to a still frame. 702 KB desktop / 351 KB mobile of animated data, lazy-loaded. No provenance caption: it was removed on request, so the only NARSA-sourced text is the category grid itself |
| Search Console tag | `meta[name=google-site-verification]` | injected as the last element before `</head>`, value `Wj4FJJFdbfouXnGcGGt3e0oTBSlvm_xb9HAWY_h9UYc`; exactly one occurrence, covered by a test |
| Netlify badge — runtime | 3 alternating runs, cache cleared | +2 requests and **+22 KB** transfer (286 → 308 KB), 110 ms script; LCP/CLS medians overlap run-to-run noise (LCP 400 ms vs 1436 ms across samples), i.e. **no measurable rendering penalty** |
| Netlify badge — interaction | `elementFromPoint` inside the fixed 216×92 box | returns the page element underneath, not the iframe: the badge does not intercept clicks |
| Name coverage | counted in rendered text + JSON-LD (2026-11-15) | `عبد الرحيم شوران` 7 · `شوران عبد الرحيم` 1 · `عبدالرحيم شوران` 1 · `شوران عبدالرحيم` 1 · `Abderrahim Chouran` 2 · `Chouran Abderrahim` 1 — the audit baseline was 7 / 0 / 0 / 0 / 0 / 0 |
| Structured data | both `@graph`s parsed by `npm test` **and** POSTed to `validator.schema.org/validate` (2026-11-16) | **0 problems on `/` and on `/fr/`**. 4 nodes each (`EducationalOrganization`+`LocalBusiness`, `Person`, `WebSite`, `WebPage`) linked by `@id`; 5 `alternateName` on the person, 4 on the school; `sameAs` YouTube + `chouran.auto` + Maps `cid`; 2 `contactPoint`; 4 A/B/C/EC courses; `addressRegion`; `areaServed`; `knowsLanguage`; 5 `openingHoursSpecification` blocks; logo **512×512** (Google needs ≥ 112) |
| `DrivingSchool` type | probe of `https://schema.org/DrivingSchool` + validator samples | **HTTP 404** — the type does not exist in schema.org, so the validator flagged it `INVALID_ITEMTYPE` on every node. Replaced 2026-11-16 by `["EducationalOrganization","LocalBusiness"]`, both valid and both supported by Google; a test now forbids the old string |
| Opening hours | GBP profile read in the browser + schema + visible table + `npm test` | Mon–Thu 09:00–13:00 + 15:00–20:00, Fri 09:00–12:30 + 15:00–20:00, Sat 09:00–15:00, **Sun closed** — identical in the two JSON-LD graphs, the `#branch` table and the `#contact` line |
| Social identity | GBP «Profils liés» → Live DOM + `sameAs` | Facebook is **`facebook.com/chouran.auto`** (4 188 followers), not the old `ChouranAbderrahim`; YouTube `@ChouranAbderrahim` (70.1K subscribers → «أكثر من 70 ألفاً»); no occurrence of the old Facebook slug anywhere |
| Latin identity | visible `<p lang="fr" dir="ltr">` in the hero card, `<span lang="fr" dir="ltr">` in the footer | `Abderrahim Chouran · Chouran Abderrahim` and `Abderrahim Chouran — Auto-école Chouran, Tamesna & Témara`; same strings declared in the schema, no cloaking |
| Snippet budget | `<title>` / description measured on the built pages | `/` title **51** chars, description **146**; `/fr/` title **49**, description **148**; `robots` carries `max-image-preview:large` |
| Self-hosted fonts | build + headless Chrome (`document.fonts`) | 8 woff2, 251 KB; 400 + 700 arabic preloaded with `crossorigin`; `fonts.check()` true for arabic 400 and latin 700; the 875 ms Google Fonts stylesheet is off the critical path |
| Self-hosted posters | headless Chrome, `currentSrc` | 6 × `yt-*.webp` at 480×270, 141 KB total, **0 requests to `i.ytimg.com`** (was 6 requests / 203 KB) |
| Branch gallery | `#branch` at 320/390/768/1024/1440 px | 3 photographs, `srcset` 480/800, descriptive alt, `loading="lazy"`, **0 px** overflow at all five widths |
| Duplicate URL + favicon | live `HEAD /index.html`, `GET /favicon.ico` | `/index.html` → **301 → /**; `/favicon.ico` is now served at the root (was 404) |
| Sitemap freshness | `npm run dist` + `[xml]` parse | 2 URLs (`/`, `/fr/`), `lastmod` stamped from the build date (2026-11-16) on both, 6 `xhtml:link` hreflang alternates, image extension on `/`; XML parses |
| Post-change CSP | local `dist/` with production headers | **0 console errors, 0 failed requests**, 8/8 fonts and 16/16 images loaded |
| Lighthouse after (mobile lab) | 6 runs of the same build, 2026-11-15 | FCP **median 2.0 s** (was 3.8 s), LCP **median 3.58 s** (was 3.90 s), CLS **0** (was 0.015), third-party origins **0** (was 3). The lab score is noisy on this machine (54–82 across runs) because removing the 875 ms render-blocking stylesheet makes the first paint ~1.8 s earlier: the page's own style/layout work now lands **after** FCP and is counted as TBT (445–2 905 ms) instead of being hidden behind the blocked paint. The layout work is unchanged in size, and INP — the interaction metric that replaced FID — is untouched |
| `content-visibility: auto` | tested on every `.section`, then reverted | it cut render work but broke deep links: with only an intrinsic-size estimate, `#formation` and `#contact` landed 600–1 800 px off, and the scrollbar height was wrong until each section had been rendered once. Anchor navigation matters more than the lab score, so it was removed |
| French page — render | `/fr/` at 320/390/768/1024/1440 px, headless Chrome | `lang=fr dir=ltr`, computed direction `ltr`, **0 px** overflow at all five widths, 16/16 images, fonts loaded, 1 `<h1>`, **0 console errors, 0 failed requests** |
| Arabic page — render (v3) | `/` at 320/390/768/1024/1440 px | `lang=ar dir=rtl`, **0 px** overflow, 16/16 images, fonts loaded, 1 `<h1>`, **0 console errors, 0 failed requests** |
| Hours line (RTL) | computed `direction`/`unicode-bidi` + 2× screenshot of the `#contact` paragraph | every time range is a `dir="ltr"` isolate and reads left-to-right; the «reversed» range seen at 1440 px was a wrapped fragment, not a bidi bug |
| Hreflang reciprocity | source + sitemap | `/` and `/fr/` each declare `ar-MA`, `fr-MA`, `x-default`; the sitemap repeats the same three on both URLs; `x-default` → `/` |
| French content | manual read of `fr/index.html` | genuine French written for the page, not a translation of the Arabic; own title, description, `WebPage` (`/fr/#webpage`, `fr-MA`); permit facts corrected (B = 40 questions / 32 to pass; A, C, EC = 46 / 38) |
| Privacy | regex over both documents + `main.js` + every built text file | **0** `mailto:` links and **0** email addresses in source or `dist/`; contact is `tel:` + `wa.me` only |
| Build wiring | `node scripts/make-dist.mjs` | `fr/` ships to `dist/fr/`; `/index.html` and `/fr/index.html` 301 to their directory URL; the built CSS contains the utilities used only by the French page |
| Preview redirect matrix | deployed preview `6afabac6…`, `curl` per path | `/` 200 · `/fr` 301 → `/fr/` · `/fr/` 200 · `/fr/index.html` 301 → `/fr/` · `/index.html` 301 → `/`. A first preview exposed a **301 loop on `/fr/`** caused by a `/fr → /fr/` rule matching the normalised path; the rule was removed and a test now forbids it |
| Artifact integrity | SHA-256 of source vs `dist/` for both pages, CSS, `_headers`, `_redirects`, sitemap | **all MATCH**; no `DrivingSchool`, 0 email hits in `dist/` |
| Brand mark | visual comparison of the supplied red logo against `ref-chouran/Program/assets/chouran-logo-384.png` | **same artwork**: the reference ships the official icon-only mark, the supplied JPEG adds the CHOURAN / AUTO-ÉCOLE wordmark. Integrated as 96/192/384 WebP+PNG, `<picture>` in the header (56 px, 2× picked up automatically) and footer (40 px, white plate); favicon, ICO, Apple icon and `logo-512.png` regenerated from it. The retired amber SVG was removed |
| W3C markup | `validator.w3.org/nu` POST of both built pages | **0 errors** on `/` and `/fr/`. Four `<source srcset>` without `sizes`/width descriptor were fixed (`…still.webp 480w" sizes="…"`); one harmless note remains about a self-closing void element |
| Live deploy | `netlify deploy --prod`, 2026-11-18 | **`6afd59ab9d5a1f65aa6d7a09`** published on `https://abderrahimchouran.ma` (3 files uploaded); previous deploy `6afc2141ec73d53828da6209` |
| Live HTML identity | SHA-256 `dist` vs fetched live bytes | identical on both pages **except the mandatory 209-byte Netlify HUD script** appended before `</html>` |
| Live redirects | `curl` per path on the apex, 2026-11-16 | `/` 200 · `/fr` 301 → `/fr/` · `/fr/` 200 · `/fr/index.html` 301 → `/fr/` · `/index.html` 301 → `/` · `www` → 301 apex · `http` → 301 `https` |
| Live TLS | `tls.connect`, 2026-11-16 | `CN=abderrahimchouran.ma`, SAN `+ www`, Let's Encrypt, **TLS 1.3**, valid 2026-11-13 → 2027-02-11 |
| Live browser run | headless Chrome on the apex, 390 and 1440 px, both pages | 0 px overflow, 16/16 and 6/6 images, fonts loaded, map iframe **HTTP 200**, 0 console errors, 0 exceptions, 0 failed requests |
| Live clean lab | 3 runs per page, cache disabled, 390 px, no interaction | `/` FCP **980 ms**, LCP **980 ms**, CLS **0**, TTFB 339 ms, 284 KB, 15 requests · `/fr/` FCP **920 ms**, LCP **920 ms**, CLS **0.009**, TTFB 173 ms, 239 KB, 14 requests |
| Phase C — cards | built pages at 320/360/375/430/768/1024/1440 px, both languages | address and hours are two `<h3>` with MapPin/Clock icons; **7** day cards, **11** time pills + **1** closed badge per page, each pill computed `direction: ltr` / `unicode-bidi: isolate`; Sunday muted red `rgb(180,52,44)`; **0 px** overflow at every width (FR desktop nav gap lowered to `gap-5` to absorb the new link) |
| Phase C — contact card | rendered rows at 390 and 1440 px, RTL and LTR | **4** SVG brand badges, 36 px, exact brand fills (`#25d366`, `#ff0000`, `#1877f2`, Maps red); badge sits before the title in reading order (right in RTL, left in LTR), chevron on the far end; no emoji, no raster; `واتساب —` / `WhatsApp —` gone; all links `target=_blank rel=noopener` |
| Phase C — French videos | deployed preview, facade clicked at 390 px and grid captured at 390/768/1440 | **6** cards, IDs **identical and in the same order** as the Arabic page (`wTTI2JJ82Ww`, `nr3ORjloQUY`, `vQs1nDiSxnU`, `tQ9YegM73o4`, `S4UI5p6Ot94`, `pL7KdX5yMdE`), same self-hosted posters, French titles; the click builds `youtube-nocookie.com/embed/<id>?autoplay=1&rel=0&modestbranding=1` with a French iframe title and `allow="… autoplay …"`; grid 1/2/3 columns, 0 broken posters |
| Phase C — preview run | `6afc0c35…` in headless Chrome, 320/390/768/1440 px, both pages | **0 px** overflow, 16/12 images all loaded, fonts loaded, 1 `<h1>`, **0 console errors, 0 exceptions, 0 failed requests**; mobile menu label follows the page language (`فتح/إغلاق القائمة` vs `Ouvrir/Fermer le menu`) |
| Phase C — production freeze | `GET` on the apex + `GET /sites/{id}` (2026-11-17, before approval) | published deploy was **`6afabc46ae75cc030062d29c`** (2026-11-16T08:18:15Z); live HTML had **no** `social-badge`, **no** `time-pill`, and `/fr/` had **no** `id="videos"` — production was untouched until approval |
| v3.4 — nomenclature | source + `dist/` scan, then live fetch of both pages | «إقليم تمارة» / "province de Témara" replaced in **7** places (AR JSON-LD, hero, address card, footer; FR JSON-LD, address card, footer); **0** occurrences left in source, `dist/` and production. Service-area mentions of Témara and `addressRegion` untouched; street/building/apartment/landmark data unchanged |
| v3.4 — hours cards | live pages in headless Chrome, 320/360/375/430/640/768/1024/1440 px, both languages | **7** independent cards in day order, **11** shifts, **6** morning + **5** evening icons, Saturday single continuous period, Sunday closed; **0 px** document and card overflow, heights uniform at **128 px** (<1024) and **160 px** (≥1024), grid 1→2 columns at 640 px; contrast 5.45–17.23:1; **0** console errors, exceptions or failed requests once the platform HUD iframe is excluded |
| v3.4 — live integrity | SHA-256 `dist` vs fetched live bytes; 66 asset requests; JSON-LD parse | both pages identical **except the 209-byte Netlify HUD script**; **66/66** referenced assets answer `200`; 1 valid `@graph(4)` block per page; `/`, `/fr` 301 → `/fr/`, `/index.html` 301 → `/`, `www` and `http` → 301 `https`, sitemap 2 `<loc>` with `lastmod 2026-11-17`, video click-to-load builds the `youtube-nocookie` iframe under the production CSP |
| v3.5 — Maps destination | source, `dist/` and live HTML; trusted click in Chrome; `302` chain under desktop/Android/iOS user agents | The owner-supplied link `https://maps.app.goo.gl/bjNWZtAfN96qjHrq6` appears **7×** per page (1 `hasMap`, 2 `sameAs`, 4 links), all hrefs byte-identical; **0** `cid=` and **0** generated map destinations remain. It answers `302` → `google.com/maps/place/Auto Ecole Chouran, Annour 1 RES ANNOUR IMM 14 GH 02 APPT NO 01, Tamesna 12200` (`200`), place id `0xcc1c116e5cae4335` = the previous `cid` value, coordinates `33.8458269, -6.9393279`. A real click on both live pages opens the listing «مؤسسة شوران لتعليم السياقة وقانون السير». The embedded iframe is unchanged. Android/iOS app handoff itself not tested (no devices) |

---

## [ORPHANS & PENDING]

### Closed

| ID | Item | Evidence |
|---|---|---|
| ~~P0-1~~ | Product specification absent | Received 2026-11-13; flow + scope frozen above |
| ~~P0-2~~ | Git identity empty → no initial commit | Set 2026-11-13: `Abderrahim Chouran <chouran.abderrahim@gmail.com>`; initial commit created |
| ~~C-3a~~ | Address detail | Official branch address + coordinates taken from `chouran.ma`: إقامة النور 1، المجموعة 02، العمارة 14، أمام محطة الحافلات، تامسنا 12200 · `33.8458269, -6.9393279` · owner-supplied place link `maps.app.goo.gl/bjNWZtAfN96qjHrq6` (superseded the earlier `maps.app.goo.gl/d8rHAcD6EXzsVrkW8` and the raw `cid=` URL) |
| ~~C-2~~ | Deployment target | Superseded 2026-11-13 by the owner's own domain, `https://abderrahimchouran.ma/`. All absolute metadata moved there; page verified at a domain root |
| ~~C-1~~ | Real photograph of the instructor | Supplied by the owner 2026-11-13. Converted to `assets/img/portrait.webp` (256×256, **7.7 KB**) and used as the hero avatar at 96 px; `og-cover.png` regenerated from the live hero so the social card shows the same photo |
| ~~C-3~~ | Optional group claims | Closed by the branch page itself: **85.78 %** theory and **82.38 %** practical success on the first attempt, 2022–2025. Shown in `#inscription` with the period, the NARSA-matched source and the 2026-10-25 update date. «منذ 1997» and «جهاز محاكاة» were not reused: published for the group, not verified for Nour 1 |
| ~~C-4~~ | Exact registration documents | Closed 2026-11-14 from the official NARSA services: 6 dossier items for A/B, 7 for C/EC (the 7th is the current licence copy), plus the two special cases. Ages, hours and exam thresholds are NARSA's; each card carries a prefilled WhatsApp message. The page cites `khadamatnarsa.ma` instead of paraphrasing |
| ~~P1-3~~* | Git `2.56.0.4` vs upstream `2.56.1` | Deferred by design (patch-only, winget manifest lag), not blocking |
| ~~P2-5~~ | Stale `PATH` in the agent shell | Resolved by refreshing from the machine hive per call |
| ~~D-3~~ | DNS at Genious.ma | Zone delegated to `ns1..ns4.geniousdns.com`; `A @ → 75.2.60.5`, `CNAME www → abderrahimchouran.netlify.app`; same answer from Cloudflare, Google and the ISP resolver (2026-11-14) |
| ~~D-4~~ | Deploy `dist/` to Netlify + attach the apex + TLS | Project `abderrahimchouran` (ID `43a9606a-eb55-4204-b0d6-8db47c81c2ff`), latest deploy `6af7a5d3…`, apex live over HTTPS, `force_ssl: true` (2026-11-14) |
| ~~D-7~~ | Deploy v3 (`/fr/` + Schema.org fix) | **Done 2026-11-16**: preview `6afabac6…` verified (caught and fixed a `/fr/` 301 loop), production `6afabb1d…` then `6afabc46…` after the W3C fix; apex 200, `/fr/` 200, redirects and TLS re-verified live |
| ~~D-8~~ | Phase C refinements (address/hours split, brand contact card, French video lessons) | **Shipped 2026-11-17 in deploy `6afc2141ec73d53828da6209`** together with the v3.4 nomenclature and seven-card hours work. Preview `6afc0c351adf879f775ae07d` had verified the Phase C content; production then shipped the combined v3.4 artifact (53 files / 2,654.5 KB, 29/29 tests, W3C 0 errors, 0 px overflow 320–1440, live playback and redirects re-verified) |

\* kept visible until a `winget upgrade` run can pick the patch up.

### Open — none of these blocks the product

| ID | Owner | Item | Close condition |
|---|---|---|---|
| D-5 | **user** | Google Search Console: the **meta-tag verification is live** (`Wj4FJJF…9UYc`, the last element in `<head>`), so the property only needs to be confirmed in GSC and the sitemap submitted. DNS TXT and the `google….html` file remain supported if the meta tag is ever rejected | GSC shows «Ownership verified» and the sitemap is submitted |
| D-6 | **user** | Google Business Profile fixes: the website field still says `chouran.ma`, and the YouTube/Facebook links are not listed yet. Exact values are in `PROJECT_MAP.md` §Brand and in the report; changing GBP requires the owner's account | GBP website = `https://abderrahimchouran.ma/`, YouTube and `facebook.com/chouran.auto` added |
| D-1 | — | npm `12.2.2` available, pinned to `11.20.0` | re-evaluate when a real dependency is added |

Content decisions made without asking (all reversible, one edit each):
no testimonials, no pricing, no fake photo; Arabic is the primary document, French is a real
second document (never a machine translation); success rates only where the branch publishes
them (2022–2025, NARSA-matched records), never invented.
WhatsApp number `0661539712` → `+212661539712`, landline `0537480404` → `+212537480404`.
