# Deploy runbook — abderrahimchouran.ma

Static page, no server runtime. Netlify hosts the files and issues the TLS certificate;
DNS stays at Genious.ma (nameservers do not change, so nothing else on the domain is
disturbed).

## 1. Build the artifact

```bash
npm run dist      # build CSS → assemble ./dist
npm test          # 29 contract tests, must stay green
```

`dist/` contains exactly: `index.html`, `fr/index.html`, `assets/` (CSS, JS, fonts, images),
`robots.txt`, `sitemap.xml`, `_headers`, `_redirects`, and a root `favicon.ico` copied from
`assets/img/`. The sitemap's `lastmod` is stamped with the build date by
`scripts/make-dist.mjs`, so it can never go stale. Both pages are checked by
`validator.schema.org` before shipping (v3: **0 problems** on each).

## 2. Publish

Either:

- **Git**: push the repo, then in Netlify «Add new site → Import an existing project».
  `netlify.toml` already sets `publish = "dist"` and `command = "npm run dist"`.
- **Drag & drop**: <https://app.netlify.com/drop> → drop the `dist/` folder.
- **CLI**: `npx netlify-cli deploy --prod --dir dist` (needs a personal access token).

The site answers immediately on `https://<site-name>.netlify.app`.

### This project (deployed 2026-11-14, technical-SEO pass 2026-11-15, v3 bilingual 2026-11-16)

| Field | Value |
|---|---|
| Netlify account | Abderrahim Chouran `<chouran.abderrahim@gmail.com>`, team `abderrahim-chouran` |
| Project | `abderrahimchouran` |
| Project ID | `43a9606a-eb55-4204-b0d6-8db47c81c2ff` |
| Live URL | <https://abderrahimchouran.ma/> (apex, primary) |
| Fallback URL | <https://abderrahimchouran.netlify.app/> (same deploy, stays reachable) |
| Custom domain | `abderrahimchouran.ma` (primary) + alias `www.abderrahimchouran.ma` → 301 to the apex |
| First deploy | `6af79c3a5ff7e74ce880f00c` |
| Latest deploy | `6b1ef742f6585db270b4dfbf` (v3.6.1, 2026-12-13: the Arabic vehicle-transfer resource now points at the same verified NARSA service page as the French one, and the Google Search Console verification file is tracked and live at `/googlec640698a49d5fc1d.html`) |
| Previous deploy | `6b1eee334fbd9a2ed414d20b` (v3.6 favicon with `sizes="512x512"` on both pages) · `6afd59ab9d5a1f65aa6d7a09` (v3.5, 2026-11-18: every Google Maps destination now uses the owner-supplied share link `maps.app.goo.gl/bjNWZtAfN96qjHrq6`) · `6afc2141ec73d53828da6209` (v3.4: prefecture nomenclature + seven hours cards) · `6afabc46ae75cc030062d29c` (v3.3 Phase C content) · `6afabb1d4eaa32cc54ef8d37` (v3, before the `srcset` fix) · v2 was `6af96853ec70ff5fd7b07e02` |
| Superseded preview | `6afc0c351adf879f775ae07d` (v3.3 Phase C: address/hours split, brand contact card, French video lessons) — its content shipped to production inside v3.4 |
| Earlier preview | `6afac5df64f31efd5c4f6080` (v3.2: official CHOURAN mark, regenerated favicons). Superseded by the v3.3 preview above |
| Live state | apex `200`, `/fr/` `200`, redirects one hop, TLS 1.3, 37/37 tests, W3C 0 errors |
| TLS | Let's Encrypt, `CN=abderrahimchouran.ma`, SAN `+ www`, valid 2026-11-13 → **2027-02-11**, TLS 1.3, auto-renewed by Netlify |
| HTTPS | **Force HTTPS on** (`force_ssl: true`): `http://` answers `301` to `https://` on both hosts |

Redeploy with:

```bash
npm run dist
npx netlify-cli deploy --prod --no-build --dir=dist --site=43a9606a-eb55-4204-b0d6-8db47c81c2ff
```

`--no-build` ships the `dist/` you just built, byte for byte. Without it the CLI can re-run the
`netlify.toml` build command and upload a second, differently-timestamped artifact.

**Access wall.** A newly created Credit-based Free project ships with team SSO on
(`sso_login: true`), so the public URL answers `401` + a redirect to `app.netlify.com/edge-access`.
Clear it with a site patch — the account-level toggle is not writable on this plan:

```bash
npx netlify-cli api updateSite \
  --data '{"site_id":"<id>","sso_login":false,"sso_login_context":"all"}'
```

`GET https://<site>.netlify.app/` must then answer `200`. Equivalent UI path:
*Project configuration → General → Visitor access → Project visibility → Public*.

## 3. Attach the domain

Netlify → Site configuration → Domain management → **Add a domain** →
`abderrahimchouran.ma`. Netlify also adds `www.abderrahimchouran.ma` and later asks which
one is primary: choose the **apex** (canonical is `https://abderrahimchouran.ma/`).

## 4. DNS records at Genious.ma

Configured and verified on 2026-11-14. The zone stays at Genious
(`ns1..ns4.geniousdns.com`), nameservers were never moved.

| Type | Name | Value | TTL | State |
|---|---|---|---|---|
| `A` | `@` | `75.2.60.5` | 3600 | live |
| `CNAME` | `www` | `abderrahimchouran.netlify.app` | 3600 | live |

Netlify also publishes an IPv6 `AAAA` for the apex on its own side; nothing to add at Genious.

- If Genious offers `ALIAS` / `ANAME` / flattened `CNAME` at the apex, it is slightly more
  resilient than the `A` record: `@ → apex-loadbalancer.netlify.com`. Not required here.
- Delete any pre-existing `A`/`CNAME` on `@` or `www` (parking pages), keep `MX` and `TXT`
  (email/verification) untouched.
- Propagation observed: under an hour. Confirmed identical answers from Cloudflare,
  Google and the local ISP resolver.

## 5. Verify

```bash
nslookup -type=A     abderrahimchouran.ma        # 75.2.60.5
nslookup -type=CNAME www.abderrahimchouran.ma    # abderrahimchouran.netlify.app
curl -sI https://abderrahimchouran.ma/ | grep -Ei 'HTTP/|content-security|x-content-type|strict-transport|referrer|permissions'
curl -sI https://www.abderrahimchouran.ma/       # 301 → https://abderrahimchouran.ma/
curl -sI https://abderrahimchouran.ma/index.html # 301 → / (from _redirects)
curl -sI https://abderrahimchouran.ma/fr           # 301 → /fr/ (from _redirects)
curl -sI https://abderrahimchouran.ma/fr/index.html # 301 → /fr/
curl -s  https://abderrahimchouran.ma/fr/ | grep -o '<html lang="fr" dir="ltr">'
curl -s  https://abderrahimchouran.ma/fr/ | grep -c 'hreflang="ar-MA"'
curl -s  https://abderrahimchouran.ma/sitemap.xml | grep -c '<loc>'
curl -sI https://abderrahimchouran.ma/favicon.ico # 200 image/x-icon
curl -s  https://abderrahimchouran.ma/ | grep -c 'id="inscription"'
```

Expected after v3: `/fr` answers `301` to `/fr/` (Netlify pretty URLs, not a rule in
`_redirects`), `/fr/index.html` answers `301` to `/fr/`, `/fr/` answers `200` with
`lang="fr" dir="ltr"`, three `hreflang` alternates, and the sitemap lists **2** `<loc>` entries.

Markup is validated before every deploy with the W3C checker (0 errors on both pages):

```bash
node -e "const fs=require('fs');fetch('https://validator.w3.org/nu/?out=json',{method:'POST',headers:{'content-type':'text/html; charset=utf-8'},body:fs.readFileSync('dist/index.html')}).then(r=>r.json()).then(j=>console.log('errors',(j.messages||[]).filter(m=>m.type==='error').length))"
```

Do **not** add `/fr → /fr/ 301!`: Netlify normalises the trailing slash before matching, so that
rule also matches `/fr/` and returns a 301 to itself. This was measured on preview deploy
`6afaba7e…` on 2026-11-16 and is now guarded by a test.

Netlify issued the Let's Encrypt certificate as soon as DNS verified and **Force HTTPS** is on.
The `CSP`, `X-Content-Type-Options`, `X-Frame-Options`, `Referrer-Policy`,
`Permissions-Policy` and the font/image `Cache-Control` come from the **`_headers`** file at the
repo root, which `npm run dist` copies into `dist/`:

```
_headers  →  dist/_headers  →  response headers
```

Keeping the policy in the artifact (instead of `netlify.toml`) means a drag-and-drop deploy
or a move to Cloudflare Pages keeps the same headers. `/_headers` itself is not served
(Netlify answers `404`), and never duplicate the rules in `netlify.toml`: the header would
be sent twice.

## 6. Google Search Console

Verification needs the owner's Google account; the deploy-side piece is already shipped.

**Already live — meta tag (URL-prefix property).** `<meta name="google-site-verification"
content="Wj4FJJFdbfouXnGcGGt3e0oTBSlvm_xb9HAWY_h9UYc" />` is the last element before `</head>`,
so: GSC → *Add property* → **URL prefix** → `https://abderrahimchouran.ma/` → **Verify**.
Nothing else to build. The token is asserted by `tests/site.test.mjs`, which also fails if the
tag is duplicated or moved out of the head.

Fallbacks if the meta tag is rejected:

**Option A — Domain property, DNS TXT (no redeploy).**
GSC → *Add property* → **Domain** → `abderrahimchouran.ma` → copy the `google-site-verification=…`
value → Genious → *Mes domaines → Gérer le domaine → GESTION DNS* → add:

| Type | Nom | Valeur | TTL |
|---|---|---|---|
| `TXT` | `@` | `google-site-verification=…` (exactly what GSC shows) | 3600 |

Save, wait a few minutes, press **Verify**. Check propagation first with any DoH resolver:
`https://cloudflare-dns.com/dns-query?name=abderrahimchouran.ma&type=TXT`.

**Option B — URL-prefix property, HTML file.**
GSC → **URL prefix** → `https://abderrahimchouran.ma/` → download `google….html` → drop it at the
repo root → `npm run dist` copies any `google*.html` into `dist/` → redeploy. The file must answer
`200` at `https://abderrahimchouran.ma/google….html`.

Then submit `https://abderrahimchouran.ma/sitemap.xml` under *Indexing → Sitemaps*.

## 7. Category media pipeline

The four card photos come from the group site (`chouran.ma/assets/...`), are **downloaded once and
committed** — no hotlinking, so the page never depends on another origin or a CSP exception. They are
animated WebP (5–18 frames, 8–50 s loops). Each was re-encoded with `sharp` into three files:

| File | Purpose |
|---|---|
| `cat-x.webp` (480×270) | desktop source, `srcset` 480w |
| `cat-x-320.webp` (320×180) | phone source, `srcset` 320w |
| `cat-x-still.webp` (480×270) | first frame, served via `<source media="(prefers-reduced-motion: reduce)">` |

Reproduce with `sharp` (dev-only, not a project dependency): open the source with
`{ animated: true }`, resize to the target width, then write with
`webp({ quality: 42, effort: 6, loop: 0, delay })`. Frames are decimated on the two long clips
(every 2nd or 3rd) and their delays summed, so the loop duration matches the original. Result:
702 KB of animated data on desktop, 351 KB on mobile, both lazy-loaded.

### Fonts, video posters and branch photos

Added 2026-11-15; nothing here needs a third-party origin at runtime.

| Asset | Source | Output |
|---|---|---|
| `assets/fonts/ibm-plex-sans-arabic-{400,500,600,700}-{arabic,latin}.woff2` | Google Fonts CSS (Chrome UA, `display=swap`) | 8 files, **251 KB**; `@font-face` lives in `src/input.css`, 400 + 700 arabic are preloaded with `crossorigin`; `_headers` gives `/assets/fonts/*` one year `immutable` |
| `assets/img/yt-<videoId>.webp` | `i.ytimg.com/vi/<id>/hqdefault.jpg` | 6 posters, centre-cropped 4:3 → **480×270**, 141 KB total (was 6 requests / 203 KB across a third-party origin) |
| `assets/img/branch-{facade,theory,computer}-{800,480}.webp` | `chouran.ma/assets/annour-photo-5`, `annour-photo-4`, `annour-edited-6` | 3 photographs, uniform 3:2 crop, 800 + 480 widths, 177 KB total, `loading="lazy"` in `#branch` |

The CSS therefore needs no browser-visible host: `style-src 'self'`, `font-src 'self'` and
`img-src 'self' data:` in `_headers`. Only `frame-src` keeps a remote origin (the map and the
click-to-load YouTube embed).

## 8. After the first deploy

- Canonical URL is already on the apex everywhere (`index.html`, JSON-LD, OG).
- www → apex redirect is configured by Netlify because the apex is primary.
- The **Netlify badge** cannot be removed on the Free plan (`422`). It is a paid feature, so do not
  hide it with CSS/JS: that is a plan circumvention. Measurements on 2026-11-14: +2 requests,
  +22 KB transfer, 110 ms script, **no indexable text, no click interception, no layout shift** —
  no SEO or rendering cost worth breaking a policy for. The CSP already prevents its inline
  style/script from running, which is a side effect of the security policy, not a hiding hack.

## Alternatives (if Netlify is not kept)

| Host | Apex record | www record | Note |
|---|---|---|---|
| Vercel | `A` value shown in Settings → Domains | `CNAME cname.vercel-dns.com` | free TLS, same idea |
| Cloudflare Pages | `CNAME @ → <project>.pages.dev` **only inside Cloudflare DNS** | same | requires moving nameservers to Cloudflare |

With external DNS, Cloudflare Pages cannot serve the apex without a nameserver change;
that is why Netlify is the default here.
