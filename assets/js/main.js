/* Landing page — Abderrahim Chouran. No dependencies, no globals leaked. */
(() => {
  "use strict";

  const DEBUG = new URLSearchParams(location.search).has("debug");
  const log = (...args) => {
    if (DEBUG) console.debug("[chouran]", ...args);
  };

  /* The two documents share one script: keep its labels in the page language. */
  const isFrench = document.documentElement.lang.toLowerCase().startsWith("fr");
  const menuLabel = isFrench
    ? { open: "Ouvrir le menu", close: "Fermer le menu" }
    : { open: "فتح القائمة", close: "إغلاق القائمة" };

  /* ── 1. Sticky header: subtle separation once the page scrolls ───────── */
  const header = document.getElementById("site-header");
  if (header) {
    const sync = () => {
      const scrolled = window.scrollY > 8;
      header.classList.toggle("border-mist-200", scrolled);
      header.classList.toggle("bg-white/90", scrolled);
      header.classList.toggle("border-transparent", !scrolled);
    };
    sync();
    window.addEventListener("scroll", sync, { passive: true });
  }

  /* ── 2. Mobile menu ─────────────────────────────────────────────────── */
  const toggle = document.getElementById("menu-toggle");
  const menu = document.getElementById("mobile-menu");

  if (toggle && menu) {
    const setOpen = (open) => {
      toggle.setAttribute("aria-expanded", String(open));
      toggle.setAttribute("aria-label", open ? menuLabel.close : menuLabel.open);
      menu.hidden = !open;
    };

    toggle.addEventListener("click", () => setOpen(menu.hidden));
    menu.addEventListener("click", (event) => {
      if (event.target.closest("a")) setOpen(false);
    });
    document.addEventListener("keydown", (event) => {
      if (event.key === "Escape" && !menu.hidden) {
        setOpen(false);
        toggle.focus();
      }
    });
    window.matchMedia("(min-width: 768px)").addEventListener("change", (event) => {
      if (event.matches) setOpen(false);
    });
  }

  /* ── 3. WhatsApp links: attach the prefilled message without JS-only links ── */
  for (const link of document.querySelectorAll("[data-wa-text]")) {
    const text = link.dataset.waText;
    if (!text) continue;
    try {
      const url = new URL(link.href);
      url.searchParams.set("text", text);
      link.href = url.toString();
    } catch (error) {
      log("wa link skipped", error);
    }
  }

  /* ── 4. YouTube facade: no iframe until the visitor asks for the lesson ── */
  const VIDEO_HOST = "https://www.youtube-nocookie.com/embed/";

  const playVideo = (button) => {
    const id = button.dataset.video;
    const title = button.dataset.videoTitle || (isFrench ? "Leçon en vidéo" : "درس بالفيديو");
    const item = button.closest(".video-item");
    if (!id || !item) return;

    const iframe = document.createElement("iframe");
    iframe.src = `${VIDEO_HOST}${encodeURIComponent(id)}?autoplay=1&rel=0&modestbranding=1`;
    iframe.title = title;
    iframe.loading = "eager";
    iframe.allow = "accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share";
    iframe.allowFullscreen = true;
    iframe.referrerPolicy = "strict-origin-when-cross-origin";
    iframe.className = "aspect-video w-full rounded-xl border-0 bg-navy-950";

    const caption = document.createElement("p");
    caption.className = "mt-3 text-sm font-semibold leading-snug";
    caption.textContent = title;

    try {
      item.replaceChildren(iframe, caption);
      iframe.focus({ preventScroll: true });
      log("video started", id);
    } catch (error) {
      /* Embedding blocked or DOM refused: never trap the visitor, hand off to YouTube. */
      log("embed failed, opening youtube", error);
      window.open(`https://www.youtube.com/watch?v=${encodeURIComponent(id)}`, "_blank", "noopener");
    }
  };

  for (const button of document.querySelectorAll("[data-video]")) {
    button.addEventListener("click", () => playVideo(button));
  }

  /* ── 5. Footer year: computed, never hardcoded forever ──────────────── */
  const year = document.getElementById("year");
  if (year) year.textContent = String(new Date().getFullYear());
})();
