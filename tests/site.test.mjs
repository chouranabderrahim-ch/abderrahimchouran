/* Contract tests for the single-page site. No dependencies: node --test. */
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync, existsSync, statSync } from "node:fs";
import { gzipSync } from "node:zlib";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const read = (p) => readFileSync(join(root, p), "utf8");

const html = read("index.html");
const fr = read("fr/index.html");
const js = read("assets/js/main.js");
const css = read("assets/css/site.css");

const DOMAIN = "https://abderrahimchouran.ma/";
/* Owner-supplied, authoritative Google Maps destinations (Annour 1 branch).
   Both short links resolve to the same place (CID 0xda71155cd48ed9f:0xcc1c116e5cae4335).
   The share links must be used verbatim: no coordinates, no guessed Place ID. */
const MAPS_URL = "https://maps.app.goo.gl/bjNWZtAfN96qjHrq6";
/* Latest owner-supplied share link, used by the "open in Maps" button. */
const BUTTON_MAPS_URL = "https://maps.app.goo.gl/4VzARW35J95FRGcX8";
/* Owner-supplied official NARSA learning platform. Exact URL, no variant. */
const PERMINOU_URL = "https://perminou.narsa.gov.ma/accounts/signin/";
const ld = JSON.parse(
  html.match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/)[1],
);
/* The schema ships as a single `@graph`: resolve a node by its @type. */
const graph = ld["@graph"];
assert.ok(Array.isArray(graph), "JSON-LD must be an @graph");
const hasType = (entry, type) =>
  Array.isArray(entry["@type"]) ? entry["@type"].includes(type) : entry["@type"] === type;
const node = (type) => {
  const found = graph.find((entry) => hasType(entry, type));
  assert.ok(found, `JSON-LD node ${type} is missing`);
  return found;
};
const school = node("EducationalOrganization");
const person = node("Person");
const website = node("WebSite");
const webpage = node("WebPage");
const meta = (key) => {
  const m = html.match(new RegExp(`<meta (?:property|name)="${key}" content="([^"]*)"`));
  return m ? m[1] : null;
};

/* The French page is a second real document, parsed with the same rules. */
const frLd = JSON.parse(
  fr.match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/)[1],
);
const frGraph = frLd["@graph"];
const frNode = (type) => {
  const found = frGraph.find((entry) => hasType(entry, type));
  assert.ok(found, `FR JSON-LD node ${type} is missing`);
  return found;
};
const frMeta = (key) => {
  const m = fr.match(new RegExp(`<meta (?:property|name)="${key}" content="([^"]*)"`));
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
  assert.equal(school.url, DOMAIN);
  assert.deepEqual(school["@type"], ["EducationalOrganization", "LocalBusiness"]);
  assert.ok(!html.includes("DrivingSchool"), "DrivingSchool is not a schema.org type");
  assert.equal(website.url, DOMAIN);
  assert.deepEqual(
    graph.map((entry) => [].concat(entry["@type"])).flat().sort(),
    ["EducationalOrganization", "LocalBusiness", "Person", "WebPage", "WebSite"],
    "the school, the person, the site and the rendered page",
  );
  assert.equal(webpage.url, DOMAIN);
  assert.equal(webpage.inLanguage, "ar-MA");
  assert.equal(webpage.isPartOf["@id"], website["@id"]);
});

test("domain: social images are absolute and live on the same domain", () => {
  for (const key of ["og:image", "twitter:image"]) {
    const value = meta(key);
    assert.ok(value.startsWith(DOMAIN), `${key} must be absolute on ${DOMAIN}`);
    assert.match(value, /og-cover\.png$/);
  }
  assert.equal(school.image[0], meta("og:image"));
});

test("no leftovers from the old hosting path or the group branches", () => {
  assert.ok(!html.includes("chouran.ma/abderrahim"), "old canonical path still present");
  for (const branch of ["شوران النجاح", "النجاح — تامسنا", "الأطلس", "المغرب العربي", "الشيخ الظاوي"]) {
    assert.ok(!html.includes(branch), `other branch leaked: ${branch}`);
  }
  /* Témara is intentional now: the page states its real service area. */
  assert.ok(html.includes("تمارة"), "the Témara service area must be stated");
  assert.ok(html.includes("عمالة الصخيرات تمارة"), "the prefecture must be named");
  assert.ok(!html.includes("إقليم تمارة"), "the old province wording must be gone");
  assert.ok(!html.includes("province de Témara"), "the old French province wording must be gone");
  assert.ok(fr.includes("préfecture de Skhirat-Témara"), "the French prefecture must be named");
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
  assert.equal(school.address.streetAddress.includes("الشقة رقم 01"), true);
  assert.equal(school.address.addressRegion, "الرباط-سلا-القنيطرة");
  assert.equal(school.address.postalCode, "12200");
  assert.equal(school.telephone, "+212661539712");
  assert.equal(school.geo.latitude, 33.8458269);
  assert.equal(school.geo.longitude, -6.9393279);
  assert.ok(school.areaServed.some((area) => area.name === "تامسنا"));
  assert.deepEqual(
    school.contactPoint.map((point) => point.telephone).sort(),
    ["+212537480404", "+212661539712"],
    "both branch lines must be declared",
  );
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

test("PERMINOU–NARSA: the exact official login is integrated, labelled and safe", () => {
  const block = section("perminou");
  assert.ok(block.includes("منصة بيرمينو — NARSA"), "the resources heading is missing");
  assert.ok(block.includes("منصة رسمية خارجية"), "the external-platform notice is missing");
  assert.ok(!/<form|<input/i.test(block), "the school must not imitate the platform login or collect credentials");
  assert.ok(!/<input[^>]+type="password"/i.test(html), "no password field may ship on the site");

  const anchors = [
    ...html.matchAll(
      /<a href="https:\/\/perminou\.narsa\.gov\.ma\/accounts\/signin\/"[^>]*>([\s\S]*?)<\/a>/g,
    ),
  ];
  assert.equal(anchors.length, 1, "one direct external login link, used verbatim");
  const [full, inner] = anchors[0];
  assert.match(full, /target="_blank"/, "the platform opens in a new tab");
  assert.match(full, /rel="noopener noreferrer"/, "the external link must be hardened");
  assert.ok(inner.includes("الدخول إلى منصة بيرمينو – NARSA"), "the Arabic label is missing");
  assert.ok(inner.includes("يفتح في تبويب جديد"), "the new-tab indication is not announced");

  assert.equal(webpage.relatedLink, PERMINOU_URL, "WebPage.relatedLink must carry the same URL");
  assert.equal((html.match(/href="#perminou"/g) || []).length, 3, "desktop nav, mobile menu and footer");
  assert.ok(!read("sitemap.xml").toLowerCase().includes("perminou"), "an external login must not be submitted as a page");
});

test("French page: PERMINOU–NARSA keeps the exact URL and the French label", () => {
  const anchor = fr.match(
    /<a href="https:\/\/perminou\.narsa\.gov\.ma\/accounts\/signin\/"[^>]*>([\s\S]*?)<\/a>/,
  );
  assert.ok(anchor, "the PERMINOU link is missing from the French page");
  assert.match(anchor[0], /target="_blank"/);
  assert.match(anchor[0], /rel="noopener noreferrer"/);
  assert.ok(anchor[1].includes("Accès à la plateforme PERMINOU – NARSA"), "the French label is missing");
  assert.ok(anchor[1].includes("s'ouvre dans un nouvel onglet"), "the new-tab indication is not announced");
  assert.equal(frNode("WebPage").relatedLink, PERMINOU_URL);

  const start = fr.indexOf('id="perminou"');
  const block = fr.slice(start, fr.indexOf("</section>", start));
  assert.ok(block.includes("Plateforme officielle externe"), "the external-platform notice is missing");
  assert.ok(!/<form|<input/i.test(block), "no credential form may be imitated");
  assert.equal((fr.match(/href="#perminou"/g) || []).length, 3, "desktop nav, mobile menu and footer");
});

test("official resources: only verified NARSA destinations are published", () => {
  /* Verified during this task: each URL answered 200 and served matching content.
     narsa.gov.ma (apex) and khadamat.narsa.gov.ma did not resolve, so they stay out. */
  const official = [
    ["index.html", "https://www.narsa.ma/ar"],
    ["index.html", "https://www.narsa-securiteroutiere.ma/ar/"],
    ["index.html", "https://khadamatnarsa.ma/ar/services/mutation-de-vehicules"],
    ["fr/index.html", "https://www.narsa.ma/fr"],
    ["fr/index.html", "https://www.narsa-securiteroutiere.ma/fr/"],
    ["fr/index.html", "https://www.narsa-securiteroutiere.ma/fr/mutation-de-vehicules/"],
  ];
  const docs = { "index.html": html, "fr/index.html": fr };

  for (const [file, url] of official) {
    const doc = docs[file];
    assert.ok(doc.includes(`<a href="${url}" target="_blank" rel="noopener noreferrer"`), `${file}: ${url} is not published safely`);
  }

  for (const [file, doc] of Object.entries(docs)) {
    const sectionStart = doc.indexOf('id="perminou"');
    assert.notEqual(sectionStart, -1, `${file}: the resources section is missing`);
    const sectionBlock = doc.slice(sectionStart, doc.indexOf("</section>", sectionStart));
    const listStart = sectionBlock.indexOf("<ul");
    assert.notEqual(listStart, -1, `${file}: the verified-resources list is missing`);
    const list = sectionBlock.slice(listStart, sectionBlock.indexOf("</ul>", listStart));
    assert.ok(/روابط رسمية|Ressources officielles/.test(sectionBlock), `${file}: the list heading is missing`);

    const hrefs = [...list.matchAll(/href="(https:\/\/[^"]+)"/g)].map((m) => m[1]);
    assert.equal(hrefs.length, 3, `${file}: exactly three verified resources`);
    for (const href of hrefs) {
      const host = new URL(href).hostname;
      assert.ok(
        ["www.narsa.ma", "www.narsa-securiteroutiere.ma", "khadamatnarsa.ma"].includes(host),
        `${file}: ${host} is not a verified official host`,
      );
      assert.ok(href.startsWith("https://"), `${file}: ${href} must not downgrade to http`);
    }
    assert.ok(!list.includes("narsa.gov.ma"), `${file}: the unresolved NARSA apex must not be linked`);
    assert.ok(
      /لا تديرها ولا تمثلها|ne les gère pas/.test(sectionBlock),
      `${file}: the non-affiliation notice is missing`,
    );
  }

  assert.ok(html.includes("نقل ملكية المركبة (البطاقة الرمادية)"), "the Arabic transfer title is missing");
  assert.ok(!html.includes("(البطاقة الرمادية) — بالفرنسية"), "the Arabic page must no longer claim a French-only guide");
  assert.ok(!/https?:\/\/(?:www\.)?chouran\.ma\//.test(html), "no link may point at the unrelated chouran.ma domain");
});

test("navigation: every section is reachable on desktop, mobile and footer", () => {
  for (const id of ["about", "videos", "perminou", "formation", "inscription", "contact"]) {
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

test("video facade: every poster is a self-hosted WebP, no third-party image origin", () => {
  const posters = ["wTTI2JJ82Ww", "nr3ORjloQUY", "vQs1nDiSxnU", "tQ9YegM73o4", "S4UI5p6Ot94", "pL7KdX5yMdE"];
  for (const id of posters) {
    const img = html.match(new RegExp(`<img src="assets/img/yt-${id}\\.webp"[^>]*>`));
    assert.ok(img, `poster ${id} is not self-hosted`);
    assert.match(img[0], /width="480" height="270"/, `poster ${id} needs a 16:9 intrinsic size`);
    assert.match(img[0], /loading="lazy"/, `poster ${id} must stay lazy`);
    assert.match(img[0], /alt=""/, `poster ${id} is decorative: the button label names the lesson`);
  }
  assert.ok(!html.includes("i.ytimg.com"), "remote thumbnail origin still referenced");
});

test("branch gallery: three self-hosted photos with descriptive alt text", () => {
  const gallery = section("branch");
  assert.equal((gallery.match(/<img /g) || []).length, 3);
  for (const name of ["facade", "theory", "computer"]) {
    assert.match(gallery, new RegExp(`src="assets/img/branch-${name}-800\\.webp"`));
    assert.match(
      gallery,
      new RegExp(`srcset="assets/img/branch-${name}-480\\.webp 480w, assets/img/branch-${name}-800\\.webp 800w"`),
    );
  }
  const alts = [...gallery.matchAll(/alt="([^"]*)"/g)].map((m) => m[1]);
  assert.equal(alts.length, 3);
  for (const alt of alts) assert.ok(alt.length > 20, `alt text too thin: ${alt}`);
  assert.match(gallery, /https:\/\/maps\.app\.goo\.gl\/bjNWZtAfN96qjHrq6/);
  assert.ok(gallery.includes("العنوان"), "the address heading is missing");
  assert.ok(gallery.includes("أوقات العمل"), "the hours heading is missing");
  assert.ok(!gallery.includes("العنوان وأوقات العمل"), "the old combined heading must be gone");
  assert.equal((gallery.match(/class="hours-row"/g) || []).length, 4, "four grouped schedule rows");
  assert.equal((gallery.match(/class="hours-time"/g) || []).length, 5, "five time values: two shifts Mon–Thu, two shifts Fri, one continuous Saturday");
  assert.equal((gallery.match(/class="time-closed"/g) || []).length, 1, "Sunday must be flagged closed");
  assert.ok(gallery.includes("مغلق"), "the closed label is missing");
  assert.match(gallery, /<span dir="ltr" class="hours-time">09:00–13:00<\/span>/);
  assert.equal((gallery.match(/class="social-badge/g) || []).length, 4, "four brand icons");
  assert.ok(!gallery.includes("واتساب —"), "the stray dash after WhatsApp must be gone");
  assert.match(gallery, /<bdi dir="ltr">0661 53 97 12<\/bdi>/);
  assert.ok(gallery.includes("09:00–13:00"), "the branch card must state the verified hours");
});

test("Google Maps: every external destination is the owner-supplied share URL, verbatim", () => {
  const bad = "cid=14707649648784196405";
  for (const [doc, label, hl] of [[html, "AR", "ar"], [fr, "FR", "fr"]]) {
    const hrefs = [...doc.matchAll(/href="(https:\/\/maps[^"]*)"/g)].map((m) => m[1]);
    assert.equal(hrefs.length, 4, `${label}: four navigational map links`);
    for (const href of hrefs) {
      assert.ok(
        href === MAPS_URL || href === BUTTON_MAPS_URL,
        `${label}: unexpected destination ${href}`,
      );
    }
    /* The CTA is the only anchor that moved to the new owner-supplied link. */
    const cta = doc.match(/<a href="(https:\/\/maps[^"]*)"[^>]*class="btn btn-solid">/);
    assert.ok(cta, `${label}: the map CTA must stay a map link`);
    assert.equal(cta[1], BUTTON_MAPS_URL, `${label}: the button must open the new listing link`);
    assert.equal(
      hrefs.filter((href) => href === BUTTON_MAPS_URL).length,
      1,
      `${label}: exactly one map link uses the new share URL`,
    );

    /* The listing CID is allowed in the embed only: no navigational href may use it. */
    const linkTargets = [...doc.matchAll(/href="([^"]*)"/g)].map((m) => m[1]);
    assert.ok(!linkTargets.some((href) => href.includes(bad)), `${label}: no href may use the embed cid`);
    assert.ok(!/href="https:\/\/maps[^"]*(?:[?&]q=|dir\/|place\/)/.test(doc), `${label}: no generated destination`);

    /* The embed now targets the verified listing (so its own "open in Maps" control
       reaches the business profile) while zoom and locale stay unchanged. */
    const iframe = doc.match(/<iframe\s+src="([^"]*google\.com\/maps[^"]*)"/);
    assert.ok(iframe, `${label}: the map embed must stay`);
    assert.equal(
      iframe[1],
      `https://www.google.com/maps?cid=14707649648784196405&amp;z=17&amp;hl=${hl}&amp;output=embed`,
      `${label}: the embed must target the listing`,
    );

    /* Structured data points at the same destination: hasMap + two sameAs entries.
       Those stay on the previously verified share link (frozen, same place). */
    assert.equal(
      doc.split(MAPS_URL).length - 1,
      6,
      `${label}: hasMap, two sameAs and three links`,
    );
    assert.equal(
      doc.split(BUTTON_MAPS_URL).length - 1,
      1,
      `${label}: the new share link is used by the button only`,
    );
  }
  assert.equal(school.hasMap, MAPS_URL);
  assert.equal(school.sameAs.filter((u) => u === MAPS_URL).length, 1);
  assert.equal(person.sameAs.filter((u) => u === MAPS_URL).length, 1);
});

test("working hours: four grouped rows with the exact verified shifts", () => {
  const list = html.slice(
    html.indexOf('<dl class="hours-list">'),
    html.indexOf("</dl>", html.indexOf('<dl class="hours-list">')),
  );
  assert.ok(list, "the grouped hours list is missing");
  assert.ok(!html.includes("hours-grid"), "the old seven-card grid must be gone");

  const rows = list.split('<div class="hours-row">').slice(1);
  assert.equal(rows.length, 4, "four grouped sections, not one card per day");

  const days = [...list.matchAll(/<dt class="hours-day-name[^"]*">([^<]+)</g)].map((m) => m[1].trim());
  assert.deepEqual(days, ["الاثنين – الخميس", "الجمعة", "السبت", "الأحد"]);

  const times = rows.map((row) => [...row.matchAll(/class="hours-time">([^<]+)</g)].map((m) => m[1]));
  assert.deepEqual(times, [
    ["09:00–13:00", "15:00–20:00"],
    ["09:00–12:30", "15:00–20:00"],
    ["09:00–15:00"],
    [],
  ]);

  /* Monday–Thursday share one section with both shifts. */
  assert.equal((rows[0].match(/hours-slot-evening/g) || []).length, 1);
  /* Friday keeps its own section with the shorter morning. */
  assert.ok(rows[1].includes("09:00–12:30"));
  /* Saturday: a single continuous period, never a made-up evening shift. */
  assert.equal((rows[2].match(/hours-slot-evening/g) || []).length, 0);
  assert.ok(rows[2].includes("دوام متواصل"));
  assert.ok(!rows[2].includes("15:00–20:00"), "Saturday must not show an afternoon shift");

  /* Sunday: closed, muted, no working period. */
  assert.ok(rows[3].includes("hours-day-name-closed"));
  assert.equal((rows[3].match(/class="time-closed"/g) || []).length, 1);
  assert.ok(rows[3].includes("مغلق"));
  assert.equal((rows[3].match(/class="hours-time"/g) || []).length, 0);

  /* Each shift is labelled and the periods are visually distinguished. */
  assert.equal((list.match(/class="hours-slot-label"/g) || []).length, 5);
  assert.equal((list.match(/class="hours-slot hours-slot-evening"/g) || []).length, 2);
  assert.ok(list.includes("الفترة الصباحية") && list.includes("الفترة المسائية"));
});

test("bottom map: the embed's own control opens the listing, and no anchor fakes it", () => {
  for (const [doc, label, hl] of [[html, "AR", "ar"], [fr, "FR", "fr"]]) {
    const section = doc.match(/<section id="contact"[\s\S]*?<\/section>/)[0];
    assert.equal((section.match(/<iframe/g) || []).length, 1, `${label}: one map embed in the bottom section`);
    const src = section.match(/<iframe\s+src="([^"]+)"/)[1];
    assert.equal(
      src,
      `https://www.google.com/maps?cid=14707649648784196405&amp;z=17&amp;hl=${hl}&amp;output=embed`,
      `${label}: the embed must target the listing so Google's own button opens the profile`,
    );
    /* Google renders the visible "open in Maps" control from this src; the page
       must not add a competing anchor with a coordinate destination. */
    const anchors = [...section.matchAll(/href="(https:\/\/maps[^"]*)"/g)].map((m) => m[1]);
    assert.deepEqual(
      anchors.sort(),
      ["https://maps.app.goo.gl/4VzARW35J95FRGcX8", "https://maps.app.goo.gl/bjNWZtAfN96qjHrq6"].sort(),
      `${label}: only the two owner share links stay in the section`,
    );
    assert.ok(
      !/href="[^"]*(?:[?&](?:amp;)?(?:q=|cid=|ll=)|dir\/|place\/)/.test(section),
      `${label}: no anchor may point at a raw coordinate, pin or place path`,
    );
  }
});

test("contact hours: four grouped Arabic rows, no running sentence", () => {
  const section = html.match(/<section id="contact"[\s\S]*?<\/section>/)[0];
  const block = section.slice(section.indexOf("أوقات العمل"), section.indexOf("</dl>"));
  const rows = [...block.matchAll(/<dt class="font-semibold[^"]*">([^<]+)<\/dt>/g)].map((m) => m[1].trim());
  assert.deepEqual(rows, ["الاثنين – الخميس", "الجمعة", "السبت", "الأحد"]);
  assert.equal((block.match(/الفترة الصباحية/g) || []).length, 2, "two morning sessions");
  assert.equal((block.match(/الفترة المسائية/g) || []).length, 2, "two afternoon sessions");
  const times = [...block.matchAll(/<span dir="ltr"[^>]*>([^<]+)<\/span>/g)].map((m) => m[1]);
  assert.deepEqual(times, [
    "09:00–13:00",
    "15:00–20:00",
    "09:00–12:30",
    "15:00–20:00",
    "09:00–15:00",
  ]);
  assert.ok(block.includes("مغلق"), "Sunday stays flagged closed");
  assert.ok(!block.includes("·"), "the hours must not be a single dense line");
  const visible = block.replace(/<[^>]+>/g, " ");
  assert.ok(!/[A-Za-z]/.test(visible), "the hours block must be Arabic-only");
});

test("French contact hours mirror the grouped schedule", () => {
  const section = fr.match(/<section id="contact"[\s\S]*?<\/section>/)[0];
  const block = section.slice(section.indexOf("Horaires d'ouverture"), section.indexOf("</dl>"));
  const rows = [...block.matchAll(/<dt class="font-semibold[^"]*">([^<]+)<\/dt>/g)].map((m) => m[1].trim());
  assert.deepEqual(rows, ["Du lundi au jeudi", "Vendredi", "Samedi", "Dimanche"]);
  assert.equal((block.match(/Matinée/g) || []).length, 2);
  assert.equal((block.match(/Après-midi/g) || []).length, 2);
  const times = [...block.matchAll(/<span dir="ltr"[^>]*>([^<]+)<\/span>/g)].map((m) => m[1]);
  assert.deepEqual(times, [
    "09:00–13:00",
    "15:00–20:00",
    "09:00–12:30",
    "15:00–20:00",
    "09:00–15:00",
  ]);
  assert.ok(block.includes("Fermé"));
});

test("fonts: self-hosted and preloaded, Google Fonts off the critical path", () => {
  assert.ok(!html.includes("fonts.googleapis.com"), "render-blocking Google Fonts stylesheet still linked");
  assert.ok(!html.includes("fonts.gstatic.com"));
  assert.equal((html.match(/rel="preload" href="assets\/fonts\//g) || []).length, 2);
  for (const weight of ["400", "500", "600", "700"]) {
    for (const subset of ["arabic", "latin"]) {
      const name = `ibm-plex-sans-arabic-${weight}-${subset}.woff2`;
      const file = `assets/fonts/${name}`;
      assert.ok(existsSync(join(root, file)), `missing font file ${file}`);
      /* the minifier drops the optional quotes around the url() */
      assert.match(css, new RegExp(`url\\(["']?\\.\\./fonts/${name.replace(/\./g, "\\.")}["']?\\)`), `no @font-face rule for ${file}`);
    }
  }
});

test("SEO/schema: founder, map, channel and Arabic name are declared", () => {
  assert.equal(school.founder["@id"], person["@id"], "founder must link to the person node");
  assert.equal(person.worksFor["@id"], school["@id"]);
  assert.equal(person.name, "عبد الرحيم شوران");
  assert.match(person.jobTitle, /مدير/);
  assert.ok(school.sameAs.some((url) => url.includes("youtube.com/@ChouranAbderrahim")));
  assert.ok(school.sameAs.some((url) => url.includes("facebook.com/chouran.auto")));
  assert.ok(person.sameAs.some((url) => url.includes("youtube.com/@ChouranAbderrahim")));
  assert.ok(!html.includes("facebook.com/ChouranAbderrahim"), "old Facebook page must be gone");
  assert.equal(school.hasMap, MAPS_URL, "the structured map URL must be the owner-supplied share link");
  assert.ok(school.address.addressCountry === "MA");
  assert.deepEqual(school.knowsLanguage, ["ar", "fr"]);
  assert.equal(website.publisher["@id"], person["@id"]);
  assert.equal(website.inLanguage, "ar");
  assert.equal(school.hasOfferCatalog.itemListElement.length, 4, "A/B/C/EC must be listed");
});

test("SEO/schema: opening hours match the verified Google Business Profile", () => {
  const hours = school.openingHoursSpecification;
  assert.equal(hours.length, 5, "weekdays split in two blocks, Friday split in two, Saturday");
  const block = (days, opens, closes) =>
    hours.some(
      (entry) =>
        entry.opens === opens &&
        entry.closes === closes &&
        [].concat(entry.dayOfWeek).join() === days.join(),
    );
  assert.ok(block(["Monday", "Tuesday", "Wednesday", "Thursday"], "09:00", "13:00"));
  assert.ok(block(["Monday", "Tuesday", "Wednesday", "Thursday"], "15:00", "20:00"));
  assert.ok(block(["Friday"], "09:00", "12:30"));
  assert.ok(block(["Friday"], "15:00", "20:00"));
  assert.ok(block(["Saturday"], "09:00", "15:00"));
  assert.ok(
    !hours.some((entry) => [].concat(entry.dayOfWeek).includes("Sunday")),
    "Sunday is closed and must not be declared open",
  );
  assert.ok(html.includes("09:00–13:00"));
  assert.ok(html.includes("09:00–15:00"));
});

test("names: the visible spellings stay, and every variant Google must match is still declared", () => {
  /* Real text, not only schema: Google matches queries against visible content. */
  const text = html
    .replace(/<script[\s\S]*?<\/script>/g, " ")
    .replace(/<[^>]+>/g, " ")
    .replace(/\s+/g, " ");

  /* The sentence that listed every graphie in the body was removed on request;
     the spellings that are actually used elsewhere must still be visible. */
  const visible = [
    "عبد الرحيم شوران",
    "شوران عبدالرحيم",
    "Abderrahim Chouran",
    "Chouran Abderrahim",
  ];
  for (const variant of visible) assert.ok(text.includes(variant), `missing visible name: ${variant}`);
  assert.ok(!text.includes("يُكتب الاسم"), "the removed name-variants sentence must stay gone");
  assert.ok(!text.includes("أوطو إيكول شوران"), "the removed transliteration must stay gone");
  assert.ok(!text.includes("الاسم الرسمي للمؤسسة هو"), "the removed official-name sentence must stay gone");

  /* Alternative spellings remain in the structured data for search engines. */
  const schemaNames = [
    "عبد الرحيم شوران",
    "شوران عبد الرحيم",
    "عبدالرحيم شوران",
    "شوران عبدالرحيم",
    "Abderrahim Chouran",
    "Chouran Abderrahim",
  ];
  const declared = [person.name, ...person.alternateName, ...school.alternateName];
  for (const variant of schemaNames) assert.ok(declared.includes(variant), `missing schema name: ${variant}`);

  /* Google Business Profile spells the school in Latin; keep it aligned. */
  assert.ok(school.alternateName.includes("Auto Ecole Chouran"));
  assert.match(html, /<p lang="fr" dir="ltr"[^>]*>Abderrahim Chouran · Chouran Abderrahim<\/p>/);
  assert.match(
    html,
    /<span lang="fr" dir="ltr"[^>]*>Abderrahim Chouran — Auto-école Chouran, Tamesna &amp; Témara<\/span>/,
  );
});

test("French page: the alternative-spellings sentence is gone, the declared names stay", () => {
  const text = fr
    .replace(/<script[\s\S]*?<\/script>/g, " ")
    .replace(/<[^>]+>/g, " ")
    .replace(/\s+/g, " ");
  assert.ok(!text.includes("Autres graphies du nom"), "the removed French sentence must stay gone");
  assert.ok(!text.includes("nom utilisé sur Google Maps"), "the removed French sentence must stay gone");
  assert.ok(text.includes("Abderrahim Chouran"), "the director's name must stay visible");
  assert.ok(text.includes("Auto-école Chouran"), "the school name must stay visible");
  /* The spellings themselves remain declared for search engines. */
  assert.ok(frNode("Person").alternateName.includes("Chouran Abderrahim"));
  assert.ok(frNode("EducationalOrganization").alternateName.includes("Auto Ecole Chouran"));
});

test("snippet: title within 60 characters, description within 155, big image previews", () => {
  const title = html.match(/<title>([^<]+)<\/title>/)[1];
  const description = meta("description");
  assert.ok(title.length <= 60, `title is ${title.length} characters`);
  assert.ok(description.length <= 155, `description is ${description.length} characters`);
  assert.match(title, /عبد الرحيم شوران/);
  assert.match(description, /شوران/);
  assert.match(meta("robots"), /max-image-preview:large/);
  assert.equal(meta("og:image:type"), "image/png");
  assert.ok(meta("twitter:title").includes("عبد الرحيم شوران"));
});

test("accessibility and hygiene: RTL, one H1, skip link, no placeholders", () => {
  assert.ok(html.includes('<html lang="ar" dir="rtl">'));
  assert.equal((html.match(/<h1/g) || []).length, 1);
  assert.ok(html.includes("تجاوز إلى المحتوى"));
  assert.match(html, /<iframe[^>]+title="/);
  assert.ok(!/lorem ipsum|TODO|FIXME|placeholder/i.test(html), "placeholder token found");
  for (const tag of html.match(/<a [^>]*target="_blank"[^>]*>/g) || []) {
    assert.match(tag, /rel="noopener(?:\s+noreferrer)?"/);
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
  assert.match(enrolment, /NARSA/);
});

test("search console: the Google verification meta is the last element in <head>", () => {
  const head = html.slice(0, html.indexOf("</head>"));
  const marker =
    '<meta name="google-site-verification" content="Wj4FJJFdbfouXnGcGGt3e0oTBSlvm_xb9HAWY_h9UYc" />';
  assert.ok(head.includes(marker), "verification meta missing");
  assert.match(head.slice(head.lastIndexOf(marker) + marker.length), /^\s*$/);
  assert.equal((html.match(/google-site-verification/g) || []).length, 1, "tag duplicated");
});

test("branding: official CHOURAN mark and real category photos are wired as files", () => {
  /* The official mark ships as 96/192/384 in WebP and PNG; the header and the
     footer each render it through <picture>, never the retired amber SVG. */
  const headerLogo = html.match(/<picture class="shrink-0">[\s\S]*?<\/picture>/);
  assert.ok(headerLogo, "the header must render the official logo through <picture>");
  assert.match(headerLogo[0], /chouran-logo-96\.webp 96w, assets\/img\/chouran-logo-192\.webp 192w, assets\/img\/chouran-logo-384\.webp 384w/);
  assert.match(headerLogo[0], /srcset="assets\/img\/chouran-logo-96\.png 96w, assets\/img\/chouran-logo-192\.png 192w, assets\/img\/chouran-logo-384\.png 384w"/);
  assert.match(headerLogo[0], /sizes="56px"/);
  assert.equal((html.match(/src="assets\/img\/chouran-logo-192\.png"/g) || []).length, 2, "logo must render in header and footer");
  assert.ok(!html.includes("logo-chouran.svg"), "the retired amber SVG must not be referenced");
  for (const f of ["chouran-logo-96.webp", "chouran-logo-192.webp", "chouran-logo-384.webp", "chouran-logo-96.png", "chouran-logo-192.png", "chouran-logo-384.png"]) {
    assert.ok(statSync(join(root, "assets/img", f)).size > 1000, `missing official logo variant: ${f}`);
  }
  assert.equal(school.logo.url, `${DOMAIN}assets/img/logo-512.png`);
  assert.ok(school.logo.width >= 112 && school.logo.height >= 112, "Google needs a logo of at least 112px");
  assert.match(html, /<link rel="apple-touch-icon" href="assets\/img\/apple-touch-icon\.png">/);
  assert.match(html, /<link rel="icon" href="assets\/img\/favicon-32\.png" type="image\/png" sizes="32x32">/);
  assert.match(html, /<link rel="icon" href="assets\/img\/favicon\.ico" sizes="any">/);

  for (const cat of ["a", "b", "c", "ec"]) {
    const img = html.match(new RegExp(`<img src="assets/img/cat-${cat}\\.webp"[^>]*>`));
    assert.ok(img, `category photo ${cat} not mapped`);
    assert.match(img[0], /alt="[^"]*شوران[^"]*"/, `category photo ${cat} needs a descriptive alt`);
    assert.match(img[0], /width="480" height="270"/, `category photo ${cat} needs intrinsic size`);
    assert.match(img[0], /srcset="assets\/img\/cat-\w+-320\.webp 320w, assets\/img\/cat-\w+\.webp 480w"/);
    assert.match(img[0], /sizes="\(min-width: 640px\) 476px, 300px"/);
    assert.match(img[0], /loading="lazy"/);

    // reduced-motion users get the still frame instead of the animation.
    // The descriptor is required once `sizes` is present (W3C: "No width specified").
    assert.match(
      html,
      new RegExp(
        `<source media="\\(prefers-reduced-motion: reduce\\)" srcset="assets/img/cat-${cat}-still\\.webp 480w" sizes="\\(min-width: 640px\\) 476px, 300px">`,
      ),
      "a picture source needs a width descriptor and sizes (W3C)",
    );
    assert.ok(!html.includes(`assets/img/cat-${cat}.svg`), `cartoon asset cat-${cat}.svg still referenced`);
  }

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
  assert.match(headers, /style-src 'self';/);
  assert.match(headers, /font-src 'self';/);
  assert.match(headers, /img-src 'self' data:;/);
  assert.ok(!headers.includes("fonts.googleapis.com"), "Google Fonts no longer needs a CSP origin");
  assert.ok(!headers.includes("i.ytimg.com"), "posters are self-hosted now");
  assert.match(headers, /frame-src https:\/\/www\.google\.com https:\/\/www\.youtube-nocookie\.com/);
  assert.match(headers, /upgrade-insecure-requests/);
  assert.match(headers, /\/assets\/img\/\*[\s\S]*Cache-Control: public, max-age=604800/);
  assert.match(headers, /\/assets\/fonts\/\*[\s\S]*Cache-Control: public, max-age=31536000, immutable/);
  assert.match(read("scripts/make-dist.mjs"), /"_headers"/);
  assert.match(read("scripts/make-dist.mjs"), /google\[a-z0-9\]\+\\\.html/, "verification files must ship");
  assert.match(read("scripts/make-dist.mjs"), /lastmod/, "the sitemap lastmod must be stamped at build time");
  assert.match(read("scripts/make-dist.mjs"), /"_redirects"/);
  assert.match(read("scripts/make-dist.mjs"), /favicon\.ico/, "the root /favicon.ico must ship");
  assert.match(read("_redirects"), /^\/index\.html\s+\/\s+301!$/m, "duplicate /index.html must 301 to /");

  assert.match(read("robots.txt"), /Sitemap: https:\/\/abderrahimchouran\.ma\/sitemap\.xml/);

  const sitemap = read("sitemap.xml");
  assert.equal((sitemap.match(/<url>/g) || []).length, 2, "Arabic and French URLs");
  assert.match(sitemap, /<loc>https:\/\/abderrahimchouran\.ma\/<\/loc>/);
  assert.match(sitemap, /<loc>https:\/\/abderrahimchouran\.ma\/fr\/<\/loc>/);
  assert.equal((sitemap.match(/<lastmod>\d{4}-\d{2}-\d{2}<\/lastmod>/g) || []).length, 2);
  assert.match(sitemap, /xmlns:image="http:\/\/www\.google\.com\/schemas\/sitemap-image\/1\.1"/);
  assert.match(sitemap, /xmlns:xhtml="http:\/\/www\.w3\.org\/1999\/xhtml"/);
  assert.equal((sitemap.match(/hreflang="fr-MA"/g) || []).length, 2);
  assert.equal((sitemap.match(/hreflang="x-default"/g) || []).length, 2);
  assert.match(read("scripts/make-dist.mjs"), /cpSync\(join\(root, "fr"\)/, "the French directory must ship");
  assert.match(read("_redirects"), /^\/fr\/index\.html\s+\/fr\/\s+301!$/m);
  /* Netlify's pretty URLs already turn /fr into /fr/. A rule rewriting /fr -> /fr/
     matched the normalised path and produced a 301 loop on the preview deploy
     (verified 2026-11-16), so the rule must stay absent. */
  assert.ok(
    !/^\/fr\s+\/fr\/?\s+301!?$/m.test(read("_redirects")),
    "a /fr -> /fr/ rule loops: Netlify normalises the trailing slash before matching",
  );

  const pkg = JSON.parse(read("package.json"));
  assert.match(pkg.scripts.dist, /make-dist\.mjs/);
});

test("French page: real French document, reciprocal hreflang, one H1", () => {
  assert.ok(fr.includes('<html lang="fr" dir="ltr">'));
  assert.match(fr, /<link rel="canonical" href="https:\/\/abderrahimchouran\.ma\/fr\/">/);
  const title = fr.match(/<title>([^<]+)<\/title>/)[1];
  const description = frMeta("description");
  assert.ok([...title].length <= 60, `FR title is ${[...title].length} characters`);
  assert.ok([...description].length <= 155, `FR description is ${[...description].length} characters`);
  assert.equal((fr.match(/<h1/g) || []).length, 1);
  for (const [lang, href] of [
    ["ar-MA", "https://abderrahimchouran.ma/"],
    ["fr-MA", "https://abderrahimchouran.ma/fr/"],
    ["x-default", "https://abderrahimchouran.ma/"],
  ]) {
    assert.ok(
      fr.includes(`<link rel="alternate" hreflang="${lang}" href="${href}">`),
      `FR hreflang ${lang} missing`,
    );
  }
  assert.equal(frMeta("og:locale"), "fr_MA");
  assert.ok(fr.includes('href="../"'), "the French page must link back to the Arabic home");
  assert.ok(fr.includes("عبد الرحيم شوران"), "the Arabic name stays visible");
});

test("French page: same verified business identity, no invented NAP", () => {
  const frSchool = frNode("EducationalOrganization");
  const frPage = frNode("WebPage");
  assert.equal(frSchool["@id"], school["@id"]);
  assert.equal(frSchool.telephone, school.telephone);
  /* Same address, transliterated for French readers: the same building parts must appear. */
  assert.match(frSchool.address.streetAddress, /Annour 1/);
  assert.match(frSchool.address.streetAddress, /Imm\. 14/);
  assert.match(frSchool.address.streetAddress, /Appt 01/);
  assert.equal(frSchool.address.addressLocality, "Tamesna");
  assert.equal(frSchool.address.addressRegion, "Rabat-Salé-Kénitra");
  assert.equal(frSchool.address.addressCountry, school.address.addressCountry);
  assert.equal(frSchool.address.postalCode, school.address.postalCode);
  assert.equal(frSchool.geo.latitude, school.geo.latitude);
  assert.equal(frSchool.geo.longitude, school.geo.longitude);
  assert.equal(frSchool.hasMap, school.hasMap);
  assert.equal(frSchool.logo.url, school.logo.url);
  assert.deepEqual(frSchool.openingHoursSpecification, school.openingHoursSpecification);
  assert.deepEqual(frSchool.sameAs, school.sameAs);
  assert.equal(frPage.url, "https://abderrahimchouran.ma/fr/");
  assert.equal(frPage.inLanguage, "fr-MA");
  assert.equal(frPage.isPartOf["@id"], website["@id"]);
  assert.ok(fr.includes("0661 53 97 12"));
  assert.ok(fr.includes("0537 48 04 04"));
});

test("French page: every ../assets path resolves from /fr/", () => {
  const local = new Set([
    ...[...fr.matchAll(/(?:src|href)="(\.\.\/assets\/[^"]+)"/g)].map((m) => m[1]),
    ...[...fr.matchAll(/srcset="([^"]+)"/g)].flatMap((m) =>
      m[1]
        .split(",")
        .map((s) => s.trim().split(" ")[0])
        .filter((s) => s.startsWith("../assets/")),
    ),
  ]);
  assert.ok(local.size >= 10, `expected the French asset set, found ${local.size}`);
  for (const src of local) assert.ok(existsSync(join(root, "fr", src)), `missing FR asset: ${src}`);
  assert.equal((fr.match(/src="\.\.\/assets\/img\/chouran-logo-192\.png"/g) || []).length, 2);
  assert.ok(!fr.includes("logo-chouran.svg"), "the French page must ship the official mark too");
});

test("French page: address, hours and contact cards mirror the Arabic design", () => {
  assert.ok(fr.includes("Adresse"));
  assert.ok(fr.includes("Horaires d'ouverture"));
  assert.ok(!fr.includes("Adresse et horaires"), "the old combined heading must be gone");
  assert.equal((fr.match(/class="hours-row"/g) || []).length, 4, "four grouped schedule rows in French too");
  assert.equal((fr.match(/class="hours-time"/g) || []).length, 5, "five time values in French too");
  assert.equal((fr.match(/class="time-closed"/g) || []).length, 1, "Sunday must be flagged closed");
  assert.ok(fr.includes("Fermé"));
  assert.ok(!fr.includes("province de Témara"), "the old French province wording must be gone");
  assert.ok(fr.includes("préfecture de Skhirat-Témara"));

  const frList = fr.slice(
    fr.indexOf('<dl class="hours-list">'),
    fr.indexOf("</dl>", fr.indexOf('<dl class="hours-list">')),
  );
  const frRows = frList.split('<div class="hours-row">').slice(1);
  assert.equal(frRows.length, 4, "four grouped sections in French");
  const frDays = [...frList.matchAll(/<dt class="hours-day-name[^"]*">([^<]+)</g)].map((m) => m[1].trim());
  assert.deepEqual(frDays, ["Du lundi au jeudi", "Vendredi", "Samedi", "Dimanche"]);
  assert.equal(
    (frRows[2].match(/class="hours-time"/g) || []).length,
    1,
    "Saturday keeps a single continuous period",
  );
  assert.equal((frRows[2].match(/hours-slot-evening/g) || []).length, 0);
  assert.ok(frRows[2].includes("Journée continue"));
  assert.ok(frRows[3].includes("hours-day-name-closed"));
  assert.equal((fr.match(/class="hours-slot-label"/g) || []).length, 5);
  assert.ok(fr.includes("Matinée") && fr.includes("Après-midi"));
  assert.equal((fr.match(/class="social-badge/g) || []).length, 4, "four brand icons");
  assert.ok(!fr.includes("WhatsApp —"), "the stray dash after WhatsApp must be gone");
  assert.match(fr, /<bdi dir="ltr">0661 53 97 12<\/bdi>/);
});

test("French page: the six video lessons mirror the Arabic selection exactly", () => {
  const ids = (doc) => [...doc.matchAll(/data-video="([^"]+)"/g)].map((m) => m[1]);
  assert.equal(ids(html).length, 6);
  assert.deepEqual(ids(fr), ids(html), "FR must reuse the exact Arabic video IDs in the same order");
  assert.equal((fr.match(/data-video-title="/g) || []).length, 6);
  assert.ok(fr.includes('id="videos"'));
  assert.ok(fr.includes('href="#videos"'), "the French navigation must reach the video section");
  assert.ok(fr.includes("Leçons en vidéo"));
  const posters = [...fr.matchAll(/src="(\.\.\/assets\/img\/yt-[^"]+\.webp)"/g)].map((m) => m[1]);
  assert.equal(posters.length, 6);
  for (const src of posters) assert.ok(existsSync(join(root, "fr", src)), `missing FR poster: ${src}`);
});

test("privacy: no email address or mailto link in any published document", () => {
  for (const [name, doc] of [
    ["index.html", html],
    ["fr/index.html", fr],
    ["assets/js/main.js", js],
  ]) {
    assert.ok(!/mailto:/i.test(doc), `${name} contains a mailto: link`);
    assert.ok(
      !/[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/.test(doc),
      `${name} exposes an email address`,
    );
  }
});

