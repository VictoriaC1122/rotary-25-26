(() => {
  const config = window.SITE_I18N_CONFIG || {};
  const languages = Array.isArray(config.languages) ? config.languages : ["zh-TW", "en"];
  const defaultLanguage = languages.includes(config.defaultLanguage) ? config.defaultLanguage : "zh-TW";
  const translations = config.translations || {};
  const storageKey = config.storageKey || "site-language";
  const subscribers = new Set();

  function getValueByPath(object, path) {
    return path.split(".").reduce((current, segment) => {
      if (current && typeof current === "object" && segment in current) {
        return current[segment];
      }

      return undefined;
    }, object);
  }

  function interpolate(template, params = {}) {
    return String(template).replace(/\{(\w+)\}/g, (_, key) => {
      if (key in params) {
        return String(params[key]);
      }

      return `{${key}}`;
    });
  }

  function getStoredLanguage() {
    try {
      const storedLanguage = window.localStorage.getItem(storageKey);
      return languages.includes(storedLanguage) ? storedLanguage : null;
    } catch (error) {
      return null;
    }
  }

  let currentLanguage = getStoredLanguage() || defaultLanguage;

  function setStoredLanguage(language) {
    try {
      window.localStorage.setItem(storageKey, language);
    } catch (error) {
      // Ignore storage errors and continue with the in-memory preference.
    }
  }

  function t(path, params) {
    const activeDictionary = translations[currentLanguage] || {};
    const fallbackDictionary = translations[defaultLanguage] || {};
    const value =
      getValueByPath(activeDictionary, path) ??
      getValueByPath(fallbackDictionary, path) ??
      path;

    if (typeof value !== "string") {
      return path;
    }

    return interpolate(value, params);
  }

  function translateAttributes(root = document) {
    root.querySelectorAll("[data-i18n-attr]").forEach((element) => {
      const attributeMappings = element.dataset.i18nAttr
        .split(";")
        .map((mapping) => mapping.trim())
        .filter(Boolean);

      attributeMappings.forEach((mapping) => {
        const [attributeName, key] = mapping.split(":");

        if (!attributeName || !key) {
          return;
        }

        element.setAttribute(attributeName.trim(), t(key.trim()));
      });
    });
  }

  function translateText(root = document) {
    root.querySelectorAll("[data-i18n]").forEach((element) => {
      element.textContent = t(element.dataset.i18n);
    });

    root.querySelectorAll("[data-i18n-html]").forEach((element) => {
      element.innerHTML = t(element.dataset.i18nHtml);
    });
  }

  const codes = { "zh-TW": "繁中", en: "EN", es: "ES", fr: "FR", pt: "PT", ru: "RU", hi: "हि", bn: "বাং", ar: "عربي", ur: "اردو" };
  const fonts = {
    hi: "Noto+Sans+Devanagari", bn: "Noto+Sans+Bengali",
    ar: "Noto+Sans+Arabic", ur: "Noto+Naskh+Arabic"
  };
  const loaded = new Set();
  function syncLanguageSelect() {
    document.querySelectorAll("[data-language-select]").forEach(select => {
      select.value = currentLanguage;
    });
    document.querySelectorAll("[data-language-code]").forEach(label => {
      label.textContent = codes[currentLanguage];
    });
    const family = fonts[currentLanguage];
    if (family && !loaded.has(family) && document.head) {
      const css = document.createElement("link");
      css.rel = "stylesheet";
      css.href = "https://fonts.googleapis.com/css2?family=" + family + ":wght@400;500;600;700&display=swap";
      document.head.append(css);
      loaded.add(family);
    }
  }

  function applyTranslations(root = document) {
    document.documentElement.lang = currentLanguage === "zh-TW" ? "zh-Hant" : currentLanguage;
    document.documentElement.dir = ["ar", "ur"].includes(currentLanguage) ? "rtl" : "ltr";
    document.documentElement.dataset.language = currentLanguage;
    translateText(root);
    translateAttributes(root);
    syncLanguageSelect();
  }

  function setLanguage(language) {
    if (!languages.includes(language) || language === currentLanguage) {
      return;
    }

    currentLanguage = language;
    setStoredLanguage(language);
    applyTranslations();
    subscribers.forEach((callback) => {
      callback(currentLanguage);
    });
  }

  function subscribe(callback) {
    subscribers.add(callback);

    return () => {
      subscribers.delete(callback);
    };
  }

  function bindEvents() {
    document.addEventListener("change", (event) => {
      if (event.target.matches("[data-language-select]")) setLanguage(event.target.value);
    });
  }

  window.siteI18n = {
    t,
    getLanguage: () => currentLanguage,
    setLanguage,
    applyTranslations,
    subscribe,
    languages: [...languages],
  };

  applyTranslations();
  bindEvents();
})();
