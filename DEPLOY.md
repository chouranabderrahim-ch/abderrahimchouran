# Deploy runbook — abderrahimchouran.ma

Static page, no server runtime. Netlify hosts the files and issues the TLS certificate;
DNS stays at Genious.ma (nameservers do not change, so nothing else on the domain is
disturbed).

## 1. Build the artifact

```bash
npm run dist      # build CSS → assemble ./dist
npm test          # 13 contract tests, must stay green
```

`dist/` contains exactly: `index.html`, `assets/`, `robots.txt`, `sitemap.xml`.

## 2. Publish

Either:

- **Git**: push the repo, then in Netlify «Add new site → Import an existing project».
  `netlify.toml` already sets `publish = "dist"` and `command = "npm run dist"`.
- **Drag & drop**: <https://app.netlify.com/drop> → drop the `dist/` folder.
- **CLI**: `npx netlify-cli deploy --prod --dir dist` (needs a personal access token).

The site answers immediately on `https://<site-name>.netlify.app`.

## 3. Attach the domain

Netlify → Site configuration → Domain management → **Add a domain** →
`abderrahimchouran.ma`. Netlify also adds `www.abderrahimchouran.ma` and later asks which
one is primary: choose the **apex** (canonical is `https://abderrahimchouran.ma/`).

## 4. DNS records at Genious.ma

| Type | Name | Value | TTL |
|---|---|---|---|
| `A` | `@` | `75.2.60.5` | 3600 |
| `CNAME` | `www` | `<site-name>.netlify.app` | 3600 |

- If Genious offers `ALIAS` / `ANAME` / flattened `CNAME` at the apex, prefer it:
  `@ → apex-loadbalancer.netlify.com`.
- Delete any pre-existing `A`/`CNAME` on `@` or `www` (parking pages), keep `MX` and `TXT`
  (email/verification) untouched.
- Propagation: usually minutes, up to 24 h.

## 5. Verify

```bash
nslookup -type=A  abderrahimchouran.ma
nslookup -type=CNAME www.abderrahimchouran.ma
curl -sI https://abderrahimchouran.ma/ | grep -Ei 'HTTP/|content-security|x-content-type|strict-transport'
curl -s  https://abderrahimchouran.ma/ | grep -c 'id="inscription"'
```

Netlify issues the Let's Encrypt certificate as soon as DNS verifies, then enable
**Force HTTPS**. The `CSP`, `X-Content-Type-Options`, `Referrer-Policy` and
`Permissions-Policy` headers come from `netlify.toml` — no manual step.

## 6. After the first deploy

- Submit `https://abderrahimchouran.ma/sitemap.xml` in Google Search Console.
- Add the domain as the canonical URL everywhere (already in `index.html`, JSON-LD, OG).
- www → apex redirect is configured by Netlify when the apex is primary.

## Alternatives (if Netlify is not kept)

| Host | Apex record | www record | Note |
|---|---|---|---|
| Vercel | `A` value shown in Settings → Domains | `CNAME cname.vercel-dns.com` | free TLS, same idea |
| Cloudflare Pages | `CNAME @ → <project>.pages.dev` **only inside Cloudflare DNS** | same | requires moving nameservers to Cloudflare |

With external DNS, Cloudflare Pages cannot serve the apex without a nameserver change;
that is why Netlify is the default here.
