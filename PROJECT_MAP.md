# PROJECT_MAP

Product: **landing page** — Abderrahim Chouran, driving instructor & director,
مؤسسة تعليم السياقة عبد الرحيم شوران, النور 1, تامسنا, Morocco.
Repo: `C:\Users\HP\Documents\Projet par défaut` · branch `main`
Spec received: 2026-11-13 · Build completed: 2026-11-13 · Status: **`SHIPPED (local commit)`**

One page. One goal: a WhatsApp message or a phone call. Every section below serves that goal.

---

## [TECH_STACK]

Versions verified against the registry/distribution on 2026-11-13, not from memory.

| Layer | Choice | Version | Why |
|---|---|---|---|
| Markup | HTML5, single document, `lang="ar"` `dir="rtl"` | — | One page, no routing, no template engine |
| Styling | Tailwind CSS (**compiled**, not the CDN) | `4.3.5` (`latest`, not deprecated) | CDN build is dev-only; compiled output is 30.7 KB raw / **5.99 KB gzip** |
| Behaviour | Vanilla JS, IIFE, no globals | ES2020 | 4 KB raw / **1.69 KB gzip**; no framework, no hydration |
| Build | `@tailwindcss/cli` via `npm run build` | `4.3.5` | Two scripts only: `dev` (watch), `build` (minify) |
| Runtime | Node.js | `26.13.1` LTS "Lithium" | Build-time only; the page needs no Node at runtime |
| npm | — | `11.20.0` | Bundled with Node 26; npm 12.x deliberately deferred |
| Type | IBM Plex Sans Arabic 400/500/600/700 | Google Fonts, `display=swap` | Professional Arabic face, `preconnect` + system fallback |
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
  ├─ 1. Hero ─────── who? → H1 + role + location badge + one primary CTA (WhatsApp)
  │                  trust: "أكثر من 70 ألفاً" (real subscriber count), notary-free claims
  ├─ 2. About ────── can I trust him? → background + 3-step method + 4 traits
  ├─ 3. Videos ───── do I understand his teaching? → 6 real lessons, played in place
  ├─ 4. Formation ── what exactly will I learn? → theory → practice → parking → defensive
  └─ 5. Contact ──── act now → WhatsApp, mobile tel, landline tel, address, map
       │
       └─► OUTCOME: wa.me opened with a prefilled Arabic message, or a phone call.

Exit paths kept alive at every scroll depth: sticky header CTA, hero CTA,
contact CTAs. No form: a form needs a backend, a backend is out of scope.
```

Order is the visitor's question order, not the school's service order.
Deliberately **absent** (scope guard): pricing, testimonials, success-rate claims,
blog, language switcher, dark mode, newsletter, booking calendar.

---

## [ARCHITECTURE]

```
index.html                 ← the whole page: 5 sections, semantic landmarks (42.6 KB raw / 8.1 KB gzip)
src/input.css              ← @theme tokens + 3 component classes; the only file you design in
assets/css/site.css        ← build output (minified). Never edited by hand.
                             `npm run dev` and `npm run build` both pass `--minify`, so the
                             watcher can never overwrite the tracked file with a bigger,
                             unminified build (this actually happened once and was fixed).
assets/js/main.js          ← 5 behaviours, 4 KB, no dependencies
assets/img/favicon.svg     ← steering-wheel mark on navy
assets/img/og-cover.png    ← 1200×630 social card, captured from the live hero (136 KB)
package.json               ← 2 scripts, 2 devDependencies
PROJECT_MAP.md             ← this file
```

Rules actually applied:

1. **No micro-files.** One HTML, one CSS source, one JS file. No `components/`, `utils/`, `sections/`.
2. **No premature abstraction.** There is no `core/` layer: no logic repeats twice yet.
   `.container-page`, `.section`, `.btn`, `.card`, `.eyebrow`, `.h2` exist because each is used 4+ times.
3. **RTL is native.** Logical utilities (`ms-*`, `ps-*`, `text-start`) and `dir="rtl"` on `<html>`.
   No `left/right` overrides, no `rtl:` patch classes.
4. **Progressive enhancement.** Every WhatsApp link works without JS (`wa.me/<number>`);
   JS only appends the prefilled message. The page renders fully with JS disabled.
5. **Performance is structural, not a plugin.** Zero JS libraries; CSS 6 KB gzip;
   below-the-fold images `loading="lazy"`; YouTube is a **facade** — 0 iframes until click.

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
| CTA above the fold | 360×740, hero CTA `getBoundingClientRect().bottom` | **533 px** (viewport 740) |
| CTA tap target | same | **48 px** ≥ 44 |
| Small targets | every `a`/`button` at 390 px | **0** below 26 px |
| YouTube facade | count before/after click | **0 → 1** iframe, `youtube-nocookie`, correct `src`, title, caption |
| Video ids | 8 candidates via `youtube.com/oembed` | **HTTP 200**, author = `Chouran Abderrahim` |
| Filters | `grep lorem\|TODO\|FIXME\|placeholder` | **0 hits** |
| Contrast | computed styles, WCAG AA on every text node | **0 failures** (300 nodes scanned) |
| Headings | DOM order | 1 × H1, 4 × H2, 4 × H3 |
| Links | `tel:` ×2, `wa.me` ×4 (prefilled), maps ×1, channel ×1 | all correct; 6 × `target=_blank` all `rel="noopener"` |
| A11y basics | skip link, 3 nav landmarks, iframe titles, `aria-expanded`, alt coverage | pass |
| CSS budget | gzip | **5.99 KB** (target < 10 KB) |

---

## [ORPHANS & PENDING]

### Closed

| ID | Item | Evidence |
|---|---|---|
| ~~P0-1~~ | Product specification absent | Received 2026-11-13; flow + scope frozen above |
| ~~P0-2~~ | Git identity empty → no initial commit | Set 2026-11-13: `Abderrahim Chouran <chouran.abderrahim@gmail.com>`; initial commit created |
| ~~C-3a~~ | Address detail | Official branch address + coordinates taken from `chouran.ma`: إقامة النور 1، المجموعة 02، العمارة 14، أمام محطة الحافلات، تامسنا 12200 · `33.8458269, -6.9393279` · place link `maps.app.goo.gl/d8rHAcD6EXzsVrkW8` |
| ~~C-2~~ | Deployment target | Fixed by the owner: `https://chouran.ma/abderrahim/`. `canonical`, `og:url`, `og:image`, `twitter:image` and JSON-LD `url`/`image` are absolute and point there. Verified working when served from a subfolder |
| ~~C-1~~ | Real photograph of the instructor | Supplied by the owner 2026-11-13. Converted to `assets/img/portrait.webp` (256×256, **7.7 KB**) and used as the hero avatar at 96 px; `og-cover.png` regenerated from the live hero so the social card shows the same photo |
| ~~P1-3~~* | Git `2.56.0.4` vs upstream `2.56.1` | Deferred by design (patch-only, winget manifest lag), not blocking |
| ~~P2-5~~ | Stale `PATH` in the agent shell | Resolved by refreshing from the machine hive per call |

\* kept visible until a `winget upgrade` run can pick the patch up.

### Open — none of these blocks the product

| ID | Owner | Item | Close condition |
|---|---|---|---|
| D-2 | **user** | Upload to `chouran.ma/abderrahim/`: only `index.html` + `assets/` are needed (the WordPress root stays untouched). `package.json`, `src/`, `PROJECT_MAP.md` stay in the repo | files uploaded and the URL answers 200 |
| C-3 | **user** | Optional: surface the group-level claims published on `chouran.ma` («95 % نسبة النجاح»، «منذ 1997»، جهاز محاكاة السياقة) | user confirms which apply to this branch |
| D-1 | — | npm `12.2.2` available, pinned to `11.20.0` | re-evaluate when a real dependency is added |

Content decisions made without asking (all reversible, one edit each):
no success-rate figures, no testimonials, no pricing, no fake photo, Arabic only,
WhatsApp number `0661539712` → `+212661539712`, landline `0537480404` → `+212537480404`.
