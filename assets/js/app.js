/**
 * Interactivity & WhatsApp Engine
 * Katalog Digital — Portal Pendidikan Sekolah & SI-CUTI
 * Vanilla ES6, zero external dependencies, works on file:// and https://
 */
(function () {
  "use strict";

  const DEFAULT_CONFIG = {
    studioName: "win-studio",
    whatsappNumber: "6282346663971",
    portalDemoUrl: "https://demosekolahkendari.my.id",
    defaultTheme: "dark"
  };

  const THEME_STORAGE_KEY = "katalog_theme";

  function getConfig() {
    const userCfg =
      typeof window !== "undefined" &&
      window.KATALOG_CONFIG &&
      typeof window.KATALOG_CONFIG === "object"
        ? window.KATALOG_CONFIG
        : {};
    return Object.assign({}, DEFAULT_CONFIG, userCfg);
  }

  function safeStorageGet(key) {
    try {
      return window.localStorage.getItem(key);
    } catch (_) {
      return null;
    }
  }

  function safeStorageSet(key, value) {
    try {
      window.localStorage.setItem(key, value);
    } catch (_) {
      // Ignore storage errors in restricted file:// or private browsing contexts
    }
  }

  function normalizeTheme(theme, fallback) {
    if (theme === "light" || theme === "dark") {
      return theme;
    }
    return fallback === "light" ? "light" : "dark";
  }

  function formatNumberId(num) {
    return Number(num).toLocaleString("id-ID");
  }

  // Apply saved/default theme immediately to avoid theme flash
  const earlyConfig = getConfig();
  const initialTheme = normalizeTheme(
    safeStorageGet(THEME_STORAGE_KEY) || earlyConfig.defaultTheme,
    "dark"
  );
  document.documentElement.setAttribute("data-theme", initialTheme);

  /**
   * 1. Config Hydration
   * Applies studioName to [data-config="studioName"] (and any matching config key)
   * and portalDemoUrl to [data-config-href="portalDemoUrl"].
   */
  function initConfigHydration(config) {
    const textTargets = document.querySelectorAll("[data-config]");
    textTargets.forEach(function (el) {
      const key = el.getAttribute("data-config");
      if (key && typeof config[key] === "string" && config[key].trim() !== "") {
        el.textContent = config[key];
      }
    });

    const hrefTargets = document.querySelectorAll("[data-config-href]");
    hrefTargets.forEach(function (el) {
      const key = el.getAttribute("data-config-href");
      if (key && typeof config[key] === "string" && config[key].trim() !== "") {
        el.setAttribute("href", config[key]);
      }
    });
  }

  /**
   * 2. Light / Dark Theme Toggle
   */
  function initThemeToggle(startTheme) {
    const toggleBtn = document.getElementById("themeToggleBtn");
    let currentTheme = startTheme;

    function syncThemeUI(theme) {
      document.documentElement.setAttribute("data-theme", theme);
      if (!toggleBtn) return;

      const isDark = theme === "dark";
      toggleBtn.setAttribute(
        "aria-label",
        isDark ? "Beralih ke Mode Terang" : "Beralih ke Mode Gelap"
      );
      toggleBtn.setAttribute(
        "title",
        isDark ? "Aktifkan Mode Terang" : "Aktifkan Mode Gelap"
      );
      toggleBtn.setAttribute("aria-pressed", isDark ? "false" : "true");
      toggleBtn.setAttribute("data-theme-state", theme);

      const iconEl = toggleBtn.querySelector(".theme-icon");
      const labelEl = toggleBtn.querySelector(".theme-label");

      if (iconEl && !iconEl.querySelector("svg")) {
        iconEl.textContent = isDark ? "\u2600\uFE0F" : "\uD83C\uDF19";
      } else if (toggleBtn.children.length === 0) {
        toggleBtn.textContent = isDark ? "\u2600\uFE0F" : "\uD83C\uDF19";
      }

      if (labelEl) {
        labelEl.textContent = isDark ? "Terang" : "Gelap";
      }
    }

    syncThemeUI(currentTheme);

    if (toggleBtn) {
      toggleBtn.addEventListener("click", function () {
        currentTheme = currentTheme === "dark" ? "light" : "dark";
        safeStorageSet(THEME_STORAGE_KEY, currentTheme);
        syncThemeUI(currentTheme);
      });
    }
  }

  /**
   * 3. Mobile Menu Toggle
   */
  function initMobileMenu() {
    const menuBtn = document.getElementById("mobileMenuBtn");
    const siteNav = document.querySelector(".site-nav");
    if (!menuBtn || !siteNav) return;

    function setOpen(isOpen) {
      siteNav.classList.toggle("nav-open", isOpen);
      menuBtn.classList.toggle("is-open", isOpen);
      menuBtn.setAttribute("aria-expanded", isOpen ? "true" : "false");
      menuBtn.setAttribute(
        "aria-label",
        isOpen ? "Tutup menu navigasi" : "Buka menu navigasi"
      );
    }

    setOpen(siteNav.classList.contains("nav-open"));

    menuBtn.addEventListener("click", function (e) {
      e.stopPropagation();
      setOpen(!siteNav.classList.contains("nav-open"));
    });

    siteNav.addEventListener("click", function (e) {
      const clickedNavItem = e.target.closest("a, [data-wa-topic]");
      if (clickedNavItem && siteNav.classList.contains("nav-open")) {
        setOpen(false);
      }
    });

    document.addEventListener("click", function (e) {
      if (
        siteNav.classList.contains("nav-open") &&
        !siteNav.contains(e.target) &&
        !menuBtn.contains(e.target)
      ) {
        setOpen(false);
      }
    });

    document.addEventListener("keydown", function (e) {
      if (e.key === "Escape" && siteNav.classList.contains("nav-open")) {
        setOpen(false);
        menuBtn.focus();
      }
    });
  }

  /**
   * 4. Product Tab Switcher
   */
  function initProductTabs() {
    const tabButtons = Array.from(
      document.querySelectorAll(".tab-btn[data-tab]")
    );
    if (tabButtons.length === 0) return;

    function activateTab(activeBtn) {
      const tabKey = activeBtn.getAttribute("data-tab");
      if (!tabKey) return;

      const tabList = activeBtn.closest(
        '[role="tablist"], .tab-list, .tabs-nav, .product-tabs'
      );
      const groupButtons = tabList
        ? Array.from(tabList.querySelectorAll(".tab-btn[data-tab]"))
        : tabButtons;

      groupButtons.forEach(function (btn) {
        const isCurrent = btn === activeBtn;
        btn.classList.toggle("active", isCurrent);
        btn.setAttribute("aria-selected", isCurrent ? "true" : "false");
        btn.setAttribute("tabindex", isCurrent ? "0" : "-1");
      });

      const targetPanel = document.getElementById("panel-" + tabKey);
      if (!targetPanel) return;

      let siblingPanels = [];
      if (targetPanel.parentElement) {
        siblingPanels = Array.from(targetPanel.parentElement.children).filter(
          function (child) {
            return (
              child.classList.contains("product-panel") ||
              child.classList.contains("tab-panel") ||
              child.getAttribute("role") === "tabpanel" ||
              (child.id && child.id.indexOf("panel-") === 0)
            );
          }
        );
      }

      if (siblingPanels.length === 0) {
        siblingPanels = Array.from(
          document.querySelectorAll(
            '.product-panel, .tab-panel, [role="tabpanel"], [id^="panel-"]'
          )
        );
      }

      siblingPanels.forEach(function (panel) {
        const isTarget = panel === targetPanel;
        panel.classList.toggle("active", isTarget);
        panel.hidden = !isTarget;
      });
    }

    tabButtons.forEach(function (btn) {
      btn.addEventListener("click", function () {
        activateTab(btn);
      });

      btn.addEventListener("keydown", function (e) {
        if (e.key !== "ArrowRight" && e.key !== "ArrowLeft") return;
        const tabList = btn.closest(
          '[role="tablist"], .tab-list, .tabs-nav, .product-tabs'
        );
        const group = tabList
          ? Array.from(tabList.querySelectorAll(".tab-btn[data-tab]"))
          : tabButtons;
        const idx = group.indexOf(btn);
        if (idx === -1) return;

        e.preventDefault();
        const nextIdx =
          e.key === "ArrowRight"
            ? (idx + 1) % group.length
            : (idx - 1 + group.length) % group.length;
        group[nextIdx].focus();
        activateTab(group[nextIdx]);
      });
    });

    const initialActive =
      tabButtons.find(function (b) {
        return b.classList.contains("active");
      }) || tabButtons[0];
    if (initialActive) {
      activateTab(initialActive);
    }
  }

  /**
   * 5. Interactive Light/Dark Comparison Slider
   * Dynamically clips .compare-after via clip-path: inset(0 ${100 - val}% 0 0)
   * and moves .compare-handle to left: ${val}%. Initializes to 52% on load.
   */
  function initCompareSliders() {
    const sliders = document.querySelectorAll(".compare-slider");
    if (sliders.length === 0) return;

    sliders.forEach(function (slider) {
      const rangeInput = slider.querySelector("input.compare-range");
      const afterLayer = slider.querySelector(".compare-after");
      const handle = slider.querySelector(".compare-handle");
      if (!rangeInput) return;

      function applyCompareValue(rawVal) {
        const parsed = parseFloat(rawVal);
        const val = Number.isFinite(parsed)
          ? Math.min(100, Math.max(0, parsed))
          : 52;
        const clipValue = "inset(0 " + (100 - val) + "% 0 0)";

        if (afterLayer) {
          afterLayer.style.clipPath = clipValue;
          afterLayer.style.webkitClipPath = clipValue;
        }
        if (handle) {
          handle.style.left = val + "%";
        }
        slider.style.setProperty("--pos", val + "%");
        slider.style.setProperty("--compare-pos", val + "%");
      }

      rangeInput.value = "52";
      applyCompareValue(52);

      rangeInput.addEventListener("input", function (e) {
        applyCompareValue(e.target.value);
      });
      rangeInput.addEventListener("change", function (e) {
        applyCompareValue(e.target.value);
      });
    });
  }

  /**
   * 6. Interactive Video Reels Controls
   * Ensures only 1 video plays at a time so audio never clashes.
   */
  function initVideoReels() {
    const videos = Array.from(document.querySelectorAll("video"));
    if (videos.length === 0) return;

    videos.forEach(function (video) {
      const card = video.closest(".reels-card, .reel-card, .video-card, .reel-item");
      const frame = video.closest(".reels-frame");

      if (frame) {
        const overlay = frame.querySelector(".reels-overlay, .reels-play-btn");
        if (overlay) {
          overlay.addEventListener("click", function () {
            if (video.paused) {
              video.play().catch(function () {});
            }
          });
        }
      }

      video.addEventListener("play", function () {
        videos.forEach(function (other) {
          if (other !== video && !other.paused) {
            other.pause();
          }
        });
        if (card) card.classList.add("is-playing");
        if (frame) frame.classList.add("is-playing");
      });

      video.addEventListener("pause", function () {
        if (card) card.classList.remove("is-playing");
        if (frame) frame.classList.remove("is-playing");
      });

      video.addEventListener("ended", function () {
        if (card) card.classList.remove("is-playing");
        if (frame) frame.classList.remove("is-playing");
      });
    });
  }

  /**
   * 7. Interactive ROI Calculator
   */
  function initRoiCalculator() {
    const staffSlider = document.getElementById("roiStaffSlider");
    const docsSlider = document.getElementById("roiDocsSlider");
    if (!staffSlider || !docsSlider) return;

    const staffValEl = document.getElementById("roiStaffVal");
    const docsValEl = document.getElementById("roiDocsVal");
    const hoursSavedEl = document.getElementById("roiHoursSaved");
    const paperSavedEl = document.getElementById("roiPaperSaved");
    const errorRateEl = document.getElementById("roiErrorRate");

    function updateSliderProgress(input) {
      const min = parseFloat(input.min) || 0;
      const max = parseFloat(input.max) || 100;
      const val = parseFloat(input.value) || 0;
      const pct = max > min ? ((val - min) / (max - min)) * 100 : 0;
      input.style.setProperty("--range-pct", pct.toFixed(1) + "%");
    }

    function calculateRoi() {
      const staff = Number(staffSlider.value) || 0;
      const docs = Number(docsSlider.value) || 0;

      const hoursSaved = Math.round(docs * 0.45 + staff * 0.14);
      const paperSaved = Math.round(docs * 4 + staff * 0.6);

      if (staffValEl) staffValEl.textContent = formatNumberId(staff);
      if (docsValEl) docsValEl.textContent = formatNumberId(docs);
      if (hoursSavedEl) hoursSavedEl.textContent = formatNumberId(hoursSaved) + " Jam";
      if (paperSavedEl) paperSavedEl.textContent = formatNumberId(paperSaved) + " Lembar";
      if (errorRateEl) errorRateEl.textContent = "0% Salah";

      updateSliderProgress(staffSlider);
      updateSliderProgress(docsSlider);
    }

    staffSlider.addEventListener("input", calculateRoi);
    staffSlider.addEventListener("change", calculateRoi);
    docsSlider.addEventListener("input", calculateRoi);
    docsSlider.addEventListener("change", calculateRoi);

    calculateRoi();
  }

  /**
   * 8. FAQ Accordion
   */
  function initFaqAccordion() {
    const triggers = Array.from(document.querySelectorAll(".faq-q"));
    if (triggers.length === 0) return;

    triggers.forEach(function (btn) {
      const item = btn.closest(".faq-item");
      if (item) {
        btn.setAttribute(
          "aria-expanded",
          item.classList.contains("open") ? "true" : "false"
        );
      }

      btn.addEventListener("click", function () {
        const parentItem = btn.closest(".faq-item");
        if (!parentItem) return;

        const wasOpen = parentItem.classList.contains("open");
        const container = parentItem.parentElement || document;
        const siblings = container.querySelectorAll(".faq-item");

        siblings.forEach(function (sib) {
          sib.classList.remove("open");
          const sibBtn = sib.querySelector(".faq-q");
          if (sibBtn) sibBtn.setAttribute("aria-expanded", "false");
        });

        if (!wasOpen) {
          parentItem.classList.add("open");
          btn.setAttribute("aria-expanded", "true");
        }
      });
    });
  }

  /**
   * 9. WhatsApp Smart Modal & Pre-filled Deep Link
   */
  function initWhatsAppModal(config) {
    const modal = document.getElementById("waModal");
    const form = document.getElementById("waModalForm");
    const topikInput = document.getElementById("waTopikInput");
    const closeBtn = document.getElementById("waModalClose");
    if (!modal) return;

    const usesHiddenAttr = modal.hasAttribute("hidden");
    let lastFocusedEl = null;

    function getFormInputs() {
      if (!form) {
        return { namaInput: null, instansiInput: null, catatanInput: null };
      }

      const fallbackTextInputs = Array.from(
        form.querySelectorAll(
          'input:not([type="hidden"]):not([type="submit"]):not([type="button"]):not(#waTopikInput)'
        )
      );

      const namaInput =
        form.querySelector(
          '#waNamaInput, #waNameInput, input[name="nama"], input[name="name"]'
        ) ||
        fallbackTextInputs[0] ||
        null;

      const instansiInput =
        form.querySelector(
          '#waInstansiInput, #waOrgInput, #waSekolahInput, input[name="instansi"], input[name="org"], input[name="sekolah"]'
        ) ||
        fallbackTextInputs.find(function (el) {
          return el !== namaInput;
        }) ||
        null;

      const catatanInput = form.querySelector(
        '#waCatatanInput, textarea[name="catatan"], textarea[name="pesan"], textarea:not(#waTopikInput)'
      );

      return {
        namaInput: namaInput,
        instansiInput: instansiInput,
        catatanInput: catatanInput
      };
    }

    function isModalOpen() {
      return (
        modal.classList.contains("open") ||
        modal.classList.contains("active") ||
        (usesHiddenAttr && !modal.hasAttribute("hidden"))
      );
    }

    function openModal(topic, triggerEl) {
      lastFocusedEl = triggerEl || document.activeElement;

      if (topikInput) {
        topikInput.value =
          topic && topic.trim() !== ""
            ? topic.trim()
            : "Konsultasi & Jadwal Demo Gratis";
      }

      modal.removeAttribute("hidden");
      modal.setAttribute("aria-hidden", "false");
      modal.classList.add("open", "active");
      document.body.style.overflow = "hidden";

      const fields = getFormInputs();
      const focusTarget = fields.namaInput || topikInput || closeBtn;
      if (focusTarget && typeof focusTarget.focus === "function") {
        window.requestAnimationFrame(function () {
          focusTarget.focus();
        });
      }
    }

    function closeModal() {
      modal.classList.remove("open", "active");
      modal.setAttribute("aria-hidden", "true");
      if (usesHiddenAttr) {
        modal.setAttribute("hidden", "");
      }
      document.body.style.overflow = "";

      if (
        lastFocusedEl &&
        typeof lastFocusedEl.focus === "function" &&
        document.contains(lastFocusedEl)
      ) {
        lastFocusedEl.focus();
      }
    }

    // Delegated listener for any [data-wa-topic] button and #waFloatBtn
    document.addEventListener("click", function (e) {
      const trigger = e.target.closest("[data-wa-topic], #waFloatBtn");
      if (!trigger) return;

      if (trigger.tagName === "A") {
        const href = trigger.getAttribute("href");
        if (!href || href === "#" || href.indexOf("#") === 0) {
          e.preventDefault();
        }
      }

      const topic =
        trigger.getAttribute("data-wa-topic") ||
        "Konsultasi & Jadwal Demo Gratis";
      openModal(topic, trigger);
    });

    if (closeBtn) {
      closeBtn.addEventListener("click", closeModal);
    }

    modal.addEventListener("click", function (e) {
      if (
        e.target === modal ||
        e.target.classList.contains("modal-backdrop") ||
        e.target.classList.contains("wa-modal-backdrop") ||
        e.target.closest("[data-modal-close], [data-wa-close]")
      ) {
        closeModal();
      }
    });

    document.addEventListener("keydown", function (e) {
      if (e.key === "Escape" && isModalOpen()) {
        closeModal();
      }
    });

    if (form) {
      form.addEventListener("submit", function (e) {
        e.preventDefault();

        const fields = getFormInputs();
        const nama =
          fields.namaInput && fields.namaInput.value.trim()
            ? fields.namaInput.value.trim()
            : "Bapak/Ibu";
        const instansi =
          fields.instansiInput && fields.instansiInput.value.trim()
            ? fields.instansiInput.value.trim()
            : "Instansi/Sekolah";
        const topik =
          topikInput && topikInput.value.trim()
            ? topikInput.value.trim()
            : "Paket Katalog Digital";
        const catatan =
          fields.catatanInput && fields.catatanInput.value.trim()
            ? fields.catatanInput.value.trim()
            : "";

        let message =
          "Halo, saya " +
          nama +
          " dari " +
          instansi +
          ". Saya tertarik dengan: " +
          topik +
          ". Boleh minta info & jadwal demo gratis?";

        if (catatan) {
          message += "\nCatatan tambahan: " + catatan;
        }

        const rawNumber = String(
          config.whatsappNumber || DEFAULT_CONFIG.whatsappNumber
        );
        const cleanNumber = rawNumber.replace(/\D/g, "") || DEFAULT_CONFIG.whatsappNumber;
        const waUrl =
          "https://api.whatsapp.com/send?phone=" + cleanNumber + "&text=" + encodeURIComponent(message);

        window.open(waUrl, "_blank", "noopener,noreferrer");
        closeModal();
        form.reset();
      });
    }
  }

  /**
   * 10. Subtle Scroll Reveal
   * Adds .js-ready only after verifying IntersectionObserver support
   * and ensures above-the-fold content is always immediately visible.
   */
  function initScrollReveal() {
    const revealEls = Array.from(
      document.querySelectorAll(".reveal, [data-reveal]")
    );
    if (revealEls.length === 0) return;

    function markVisible(el) {
      el.classList.add("visible", "revealed", "is-visible", "in-view");
    }

    const prefersReducedMotion =
      typeof window.matchMedia === "function" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    if (!("IntersectionObserver" in window) || prefersReducedMotion) {
      revealEls.forEach(markVisible);
      return;
    }

    const viewportH =
      window.innerHeight || document.documentElement.clientHeight || 800;
    const belowFold = [];

    revealEls.forEach(function (el) {
      const rect = el.getBoundingClientRect();
      if (rect.top < viewportH * 0.98) {
        markVisible(el);
      } else {
        belowFold.push(el);
      }
    });

    document.documentElement.classList.add("js-ready");
    if (document.body) {
      document.body.classList.add("js-ready");
    }

    if (belowFold.length === 0) return;

    const observer = new IntersectionObserver(
      function (entries) {
        entries.forEach(function (entry) {
          if (entry.isIntersecting) {
            markVisible(entry.target);
            observer.unobserve(entry.target);
          }
        });
      },
      {
        threshold: 0.08,
        rootMargin: "0px 0px -32px 0px"
      }
    );

    belowFold.forEach(function (el) {
      observer.observe(el);
    });
  }

  function bootstrap() {
    const config = getConfig();
    initConfigHydration(config);
    initThemeToggle(initialTheme);
    initMobileMenu();
    initProductTabs();
    initCompareSliders();
    initVideoReels();
    initRoiCalculator();
    initFaqAccordion();
    initWhatsAppModal(config);
    initScrollReveal();
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", bootstrap);
  } else {
    bootstrap();
  }
})();


// Clean 1-click screenshot gallery switcher
(function () {
  document.addEventListener("DOMContentLoaded", function () {
    document.querySelectorAll("[data-gallery]").forEach(function (gallery) {
      var img = gallery.querySelector("[data-gallery-img]");
      var urlEl = gallery.querySelector("[data-gallery-url]");
      var pills = gallery.querySelectorAll(".gallery-pill");
      if (!img || !pills.length) return;
      pills.forEach(function (btn) {
        btn.addEventListener("click", function () {
          var src = btn.getAttribute("data-gallery-src");
          var lbl = btn.getAttribute("data-gallery-label");
          if (src) img.setAttribute("src", src);
          if (urlEl && lbl) urlEl.textContent = lbl;
          pills.forEach(function (p) { p.classList.toggle("active", p === btn); });
        });
      });
    });
  });
})();
