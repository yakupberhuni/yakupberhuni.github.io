/* =========================================================================
   main.js — Etkileşim katmanı (Vanilla JS, bağımlılık yok)
   - TR/EN dil değiştirici (localStorage)
   - Koyu/Açık tema (localStorage)
   - Proje kategori filtresi
   - Mobil menü
   - IntersectionObserver ile kaydırma animasyonları + aktif menü bağlantısı
   - E-posta kopyalama (Clipboard API + yedek yöntem)
   ========================================================================= */

(function () {
  "use strict";

  var STORAGE_LANG = "yb-lang";
  var STORAGE_THEME = "yb-theme";
  var DEFAULT_LANG = "tr";
  var SUPPORTED_LANGS = ["tr", "en"];

  var root = document.documentElement;
  var dict = window.I18N || {};
  var currentLang = DEFAULT_LANG;

  // CSS'te .js sınıfı varken reveal animasyonları devreye girer
  root.classList.add("js");

  /* ----------------------------- Yardımcılar ----------------------------- */
  function $(selector, scope) {
    return (scope || document).querySelector(selector);
  }

  function $$(selector, scope) {
    return Array.prototype.slice.call((scope || document).querySelectorAll(selector));
  }

  function storageGet(key) {
    try {
      return localStorage.getItem(key);
    } catch (e) {
      return null;
    }
  }

  function storageSet(key, value) {
    try {
      localStorage.setItem(key, value);
    } catch (e) {
      /* gizli modda localStorage kapalı olabilir — sessizce yoksay */
    }
  }

  function t(key) {
    var table = dict[currentLang] || {};
    if (Object.prototype.hasOwnProperty.call(table, key)) return table[key];
    var fallback = dict[DEFAULT_LANG] || {};
    return Object.prototype.hasOwnProperty.call(fallback, key) ? fallback[key] : null;
  }

  var prefersReducedMotion = window.matchMedia
    ? window.matchMedia("(prefers-reduced-motion: reduce)").matches
    : false;

  /* ----------------------------- Toast ----------------------------- */
  var toastEl = $("#toast");
  var toastTimer = null;

  function showToast(message) {
    if (!toastEl || !message) return;
    toastEl.textContent = message;
    toastEl.classList.add("is-visible");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () {
      toastEl.classList.remove("is-visible");
    }, 2200);
  }

  /* ============================== 1. DİL (i18n) ============================== */
  var langToggle = $("#lang-toggle");

  function setMeta(selector, value) {
    var el = $(selector);
    if (el && value) el.setAttribute("content", value);
  }

  function applyTranslations() {
    $$("[data-i18n]").forEach(function (el) {
      var value = t(el.getAttribute("data-i18n"));
      if (value !== null) el.textContent = value;
    });

    $$("[data-i18n-aria]").forEach(function (el) {
      var value = t(el.getAttribute("data-i18n-aria"));
      if (value !== null) el.setAttribute("aria-label", value);
    });

    // Sayfa başlığı ve meta açıklamaları
    var title = t("meta.title");
    var description = t("meta.description");
    if (title) document.title = title;
    setMeta('meta[name="description"]', description);
    setMeta('meta[property="og:title"]', title);
    setMeta('meta[property="og:description"]', description);
    setMeta('meta[property="og:locale"]', currentLang === "tr" ? "tr_TR" : "en_US");
    setMeta('meta[property="og:locale:alternate"]', currentLang === "tr" ? "en_US" : "tr_TR");

    // Aktif dil göstergesi
    $$("[data-lang-opt]").forEach(function (opt) {
      opt.classList.toggle("is-active", opt.getAttribute("data-lang-opt") === currentLang);
    });

    // Duruma bağlı etiketler (menü, tema, kopyala butonu)
    syncMenuLabel();
    syncThemeLabel();
    syncCopyLabel();
  }

  function setLanguage(lang, animate) {
    if (SUPPORTED_LANGS.indexOf(lang) === -1) lang = DEFAULT_LANG;
    currentLang = lang;
    root.setAttribute("lang", lang);
    storageSet(STORAGE_LANG, lang);

    if (!animate || prefersReducedMotion) {
      applyTranslations();
      return;
    }

    // Kısa bir solma ile metinleri değiştir
    root.classList.add("lang-switching");
    setTimeout(function () {
      applyTranslations();
      requestAnimationFrame(function () {
        root.classList.remove("lang-switching");
      });
    }, 160);
  }

  if (langToggle) {
    langToggle.addEventListener("click", function () {
      setLanguage(currentLang === "tr" ? "en" : "tr", true);
    });
  }

  /* ============================== 2. TEMA ============================== */
  var themeToggle = $("#theme-toggle");
  var themeColorMeta = $('meta[name="theme-color"]');

  function getTheme() {
    return root.getAttribute("data-theme") === "light" ? "light" : "dark";
  }

  function syncThemeLabel() {
    if (!themeToggle) return;
    var label = getTheme() === "dark" ? t("theme.toLight") : t("theme.toDark");
    if (label) {
      themeToggle.setAttribute("aria-label", label);
      themeToggle.setAttribute("title", label);
    }
  }

  function setTheme(theme) {
    theme = theme === "light" ? "light" : "dark";
    root.setAttribute("data-theme", theme);
    storageSet(STORAGE_THEME, theme);
    if (themeColorMeta) {
      themeColorMeta.setAttribute("content", theme === "light" ? "#F8FAFC" : "#0B0F17");
    }
    syncThemeLabel();
  }

  if (themeToggle) {
    themeToggle.addEventListener("click", function () {
      setTheme(getTheme() === "dark" ? "light" : "dark");
    });
  }

  /* ============================== 3. MOBİL MENÜ ============================== */
  var menuToggle = $("#menu-toggle");
  var navLinks = $("#nav-links");

  function isMenuOpen() {
    return menuToggle && menuToggle.getAttribute("aria-expanded") === "true";
  }

  function syncMenuLabel() {
    if (!menuToggle) return;
    var label = isMenuOpen() ? t("a11y.menuClose") : t("a11y.menuOpen");
    if (label) menuToggle.setAttribute("aria-label", label);
  }

  function setMenu(open) {
    if (!menuToggle || !navLinks) return;
    menuToggle.setAttribute("aria-expanded", open ? "true" : "false");
    navLinks.classList.toggle("is-open", open);
    syncMenuLabel();
  }

  if (menuToggle && navLinks) {
    menuToggle.addEventListener("click", function () {
      setMenu(!isMenuOpen());
    });

    // Bağlantıya tıklanınca menüyü kapat
    $$(".nav-link", navLinks).forEach(function (link) {
      link.addEventListener("click", function () {
        setMenu(false);
      });
    });

    // ESC ile kapat
    document.addEventListener("keydown", function (e) {
      if (e.key === "Escape" && isMenuOpen()) {
        setMenu(false);
        menuToggle.focus();
      }
    });

    // Menü dışına tıklayınca kapat
    document.addEventListener("click", function (e) {
      if (!isMenuOpen()) return;
      if (navLinks.contains(e.target) || menuToggle.contains(e.target)) return;
      setMenu(false);
    });

    // Masaüstü genişliğine geçildiğinde menüyü sıfırla
    var desktopQuery = window.matchMedia("(min-width: 861px)");
    var onDesktopChange = function (e) {
      if (e.matches) setMenu(false);
    };
    if (desktopQuery.addEventListener) desktopQuery.addEventListener("change", onDesktopChange);
    else if (desktopQuery.addListener) desktopQuery.addListener(onDesktopChange);
  }

  /* ============================== 4. NAVBAR SCROLL DURUMU ============================== */
  var header = $(".site-header");

  function onScroll() {
    if (header) header.classList.toggle("is-scrolled", window.scrollY > 8);
  }

  window.addEventListener("scroll", onScroll, { passive: true });
  onScroll();

  /* ============================== 5. PROJE FİLTRESİ ============================== */
  var filterButtons = $$(".filter-btn");
  var projectCards = $$(".project-card");
  var emptyState = $("#filter-empty");
  var FILTER_ANIM_MS = 200;

  function updateFilterCounts() {
    var counts = { all: projectCards.length };
    projectCards.forEach(function (card) {
      var cat = card.getAttribute("data-category");
      counts[cat] = (counts[cat] || 0) + 1;
    });
    $$("[data-count]").forEach(function (el) {
      el.textContent = counts[el.getAttribute("data-count")] || 0;
    });
  }

  function applyFilter(filter) {
    var visibleCount = 0;

    filterButtons.forEach(function (btn) {
      var active = btn.getAttribute("data-filter") === filter;
      btn.classList.toggle("is-active", active);
      btn.setAttribute("aria-pressed", active ? "true" : "false");
    });

    projectCards.forEach(function (card) {
      var match = filter === "all" || card.getAttribute("data-category") === filter;
      if (match) visibleCount++;

      if (prefersReducedMotion) {
        card.classList.toggle("is-hidden", !match);
        return;
      }

      if (match) {
        if (card.classList.contains("is-hidden")) {
          card.classList.remove("is-hidden");
          card.classList.add("is-hiding");
          // Bir sonraki karede görünür hale getirerek yumuşak giriş
          requestAnimationFrame(function () {
            requestAnimationFrame(function () {
              card.classList.remove("is-hiding");
            });
          });
        }
      } else if (!card.classList.contains("is-hidden")) {
        card.classList.add("is-hiding");
        setTimeout(function () {
          // Bu arada filtre tekrar değiştiyse ve kart görünür olmalıysa gizleme
          var current = $(".filter-btn.is-active");
          var currentFilter = current ? current.getAttribute("data-filter") : "all";
          var stillHidden = currentFilter !== "all" && card.getAttribute("data-category") !== currentFilter;
          if (stillHidden) {
            card.classList.add("is-hidden");
            card.classList.remove("is-hiding");
          }
        }, FILTER_ANIM_MS);
      }
    });

    if (emptyState) emptyState.hidden = visibleCount !== 0;
  }

  filterButtons.forEach(function (btn) {
    btn.addEventListener("click", function () {
      if (btn.classList.contains("is-active")) return;
      applyFilter(btn.getAttribute("data-filter"));
    });
  });

  updateFilterCounts();

  /* ============================== 6. KAYDIRMA ANİMASYONLARI ============================== */
  var revealEls = $$(".reveal");

  // Aynı kapsayıcı içindeki kardeş öğelere kademeli gecikme ver
  (function assignStagger() {
    var groups = new Map();
    revealEls.forEach(function (el) {
      var parent = el.parentElement;
      if (!groups.has(parent)) groups.set(parent, []);
      groups.get(parent).push(el);
    });
    groups.forEach(function (items) {
      items.forEach(function (el, i) {
        el.style.setProperty("--reveal-delay", Math.min(i * 70, 420) + "ms");
      });
    });
  })();

  function finishReveal(el) {
    // Animasyon bitince gecikmeyi kaldır; hover geçişleri anında çalışsın
    var finished = false;
    var done = function (e) {
      // Alt öğelerden kabarcıklanan transitionend olaylarını yoksay
      if (finished || (e && e.target !== el)) return;
      finished = true;
      el.style.removeProperty("--reveal-delay");
      el.classList.remove("reveal");
      el.removeEventListener("transitionend", done);
    };
    el.addEventListener("transitionend", done);
    setTimeout(done, 1400);
  }

  if ("IntersectionObserver" in window && !prefersReducedMotion) {
    var revealObserver = new IntersectionObserver(
      function (entries, observer) {
        entries.forEach(function (entry) {
          if (!entry.isIntersecting) return;
          entry.target.classList.add("is-visible");
          finishReveal(entry.target);
          observer.unobserve(entry.target);
        });
      },
      { threshold: 0.12, rootMargin: "0px 0px -40px 0px" }
    );
    revealEls.forEach(function (el) {
      revealObserver.observe(el);
    });
  } else {
    revealEls.forEach(function (el) {
      el.classList.add("is-visible");
    });
  }

  /* ============================== 7. AKTİF MENÜ BAĞLANTISI ============================== */
  var sectionLinks = $$(".nav-link");
  var sections = sectionLinks
    .map(function (link) {
      return document.getElementById((link.getAttribute("href") || "").slice(1));
    })
    .filter(Boolean);

  function setActiveLink(id) {
    sectionLinks.forEach(function (link) {
      var active = link.getAttribute("href") === "#" + id;
      link.classList.toggle("is-active", active);
      if (active) link.setAttribute("aria-current", "true");
      else link.removeAttribute("aria-current");
    });
  }

  if ("IntersectionObserver" in window && sections.length) {
    var sectionObserver = new IntersectionObserver(
      function (entries) {
        entries.forEach(function (entry) {
          if (entry.isIntersecting) setActiveLink(entry.target.id);
        });
      },
      { rootMargin: "-45% 0px -50% 0px", threshold: 0 }
    );
    sections.forEach(function (section) {
      sectionObserver.observe(section);
    });

    // Hero'ya dönüldüğünde vurguyu temizle
    var hero = document.getElementById("hero");
    if (hero) {
      new IntersectionObserver(
        function (entries) {
          if (entries[0].isIntersecting) setActiveLink("");
        },
        { rootMargin: "-45% 0px -50% 0px" }
      ).observe(hero);
    }
  }

  /* ============================== 8. BENTO HOVER IŞIĞI ============================== */
  $$(".bento-card").forEach(function (card) {
    card.addEventListener("pointermove", function (e) {
      var rect = card.getBoundingClientRect();
      card.style.setProperty("--mx", e.clientX - rect.left + "px");
      card.style.setProperty("--my", e.clientY - rect.top + "px");
    });
  });

  /* ============================== 9. E-POSTA KOPYALAMA ============================== */
  var copyBtn = $("#copy-email");
  var copyLabel = copyBtn ? $(".copy-label", copyBtn) : null;
  var copyResetTimer = null;

  function syncCopyLabel() {
    if (!copyBtn || !copyLabel) return;
    var copied = copyBtn.classList.contains("is-copied");
    copyLabel.textContent = t(copied ? "contact.copied" : "contact.copy");
    copyLabel.setAttribute("data-i18n", copied ? "contact.copied" : "contact.copy");
  }

  function legacyCopy(text) {
    var area = document.createElement("textarea");
    area.value = text;
    area.setAttribute("readonly", "");
    area.style.position = "fixed";
    area.style.top = "-1000px";
    area.style.opacity = "0";
    document.body.appendChild(area);
    area.select();
    area.setSelectionRange(0, text.length);
    var ok = false;
    try {
      ok = document.execCommand("copy");
    } catch (e) {
      ok = false;
    }
    document.body.removeChild(area);
    return ok;
  }

  function copyText(text) {
    if (navigator.clipboard && window.isSecureContext) {
      return navigator.clipboard.writeText(text).then(
        function () { return true; },
        function () { return legacyCopy(text); }
      );
    }
    return Promise.resolve(legacyCopy(text));
  }

  function selectEmailText() {
    var emailEl = $("#email-text");
    if (!emailEl || !window.getSelection) return;
    var range = document.createRange();
    range.selectNodeContents(emailEl);
    var sel = window.getSelection();
    sel.removeAllRanges();
    sel.addRange(range);
  }

  if (copyBtn) {
    copyBtn.addEventListener("click", function () {
      var email = copyBtn.getAttribute("data-email");
      copyText(email).then(function (ok) {
        if (!ok) {
          selectEmailText();
          showToast(t("contact.copyFailed"));
          return;
        }
        copyBtn.classList.add("is-copied");
        syncCopyLabel();
        showToast(t("contact.copiedToast"));
        clearTimeout(copyResetTimer);
        copyResetTimer = setTimeout(function () {
          copyBtn.classList.remove("is-copied");
          syncCopyLabel();
        }, 2000);
      });
    });
  }

  /* ============================== 10. BAŞLAT ============================== */
  var savedLang = storageGet(STORAGE_LANG);
  var savedTheme = storageGet(STORAGE_THEME);

  setTheme(savedTheme === "light" ? "light" : "dark");
  setLanguage(SUPPORTED_LANGS.indexOf(savedLang) !== -1 ? savedLang : DEFAULT_LANG, false);
})();
