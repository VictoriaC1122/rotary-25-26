import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import vm from "node:vm";

const toolsDir = path.dirname(fileURLToPath(import.meta.url));
const siteDir = path.resolve(toolsDir, "..");

function read(filePath) {
  return fs.readFileSync(path.join(siteDir, filePath), "utf8");
}

function createClassList() {
  const classes = new Set();

  return {
    toggle(name, force) {
      if (force) {
        classes.add(name);
      } else {
        classes.delete(name);
      }
    },
    contains(name) {
      return classes.has(name);
    },
  };
}

function createElement({ dataset = {}, textContent = "", innerHTML = "", attributes = {}, options = [] } = {}) {
  const attributeMap = new Map(Object.entries(attributes));

  return {
    dataset: { ...dataset },
    textContent,
    innerHTML,
    classList: createClassList(),
    setAttribute(name, value) {
      attributeMap.set(name, String(value));
    },
    getAttribute(name) {
      return attributeMap.get(name);
    },
    querySelectorAll(selector) {
      if (selector === "[data-language-option]") {
        return options;
      }

      return [];
    },
  };
}

function createHarness(initialStorage = {}) {
  const storage = new Map(Object.entries(initialStorage));

  const textElement = createElement({
    dataset: { i18n: "common.nav.home" },
  });
  const htmlElement = createElement({
    dataset: { i18nHtml: "home.hero.textHtml" },
  });
  const attrElement = createElement({
    dataset: { i18nAttr: "content:meta.home.description" },
  });
  const select = createElement({ dataset: { i18nAttr: "aria-label:common.language.label" } });
  const code = createElement();
  const selectorMap = new Map([
    ["[data-i18n]", [textElement]],
    ["[data-i18n-html]", [htmlElement]],
    ["[data-i18n-attr]", [attrElement, select]],
    ["[data-language-select]", [select]],
    ["[data-language-code]", [code]],
  ]);

  const document = {
    documentElement: {
      lang: "zh-Hant",
      dataset: {},
    },
    querySelectorAll(selector) {
      return selectorMap.get(selector) || [];
    },
    addEventListener() {},
  };

  const windowObject = {
    localStorage: {
      getItem(key) {
        return storage.has(key) ? storage.get(key) : null;
      },
      setItem(key, value) {
        storage.set(key, String(value));
      },
    },
  };

  const context = {
    window: windowObject,
    document,
    console,
  };

  windowObject.window = windowObject;
  windowObject.document = document;

  vm.runInNewContext(read("i18n-data.js"), context);
  vm.runInNewContext(read("i18n.js"), context);

  return {
    context,
    storage,
    textElement,
    htmlElement,
    attrElement,
    select,
    code,
    document,
  };
}

function assert(condition, message) {
  if (!condition) {
    throw new Error(message);
  }
}

const firstRun = createHarness();

assert(firstRun.document.documentElement.lang === "zh-Hant", "default language should be zh-Hant");
assert(firstRun.textElement.textContent === "首頁", "default text translation should be Chinese");
assert(
  firstRun.attrElement.getAttribute("content")?.includes("2025-26 年度中華扶輪獎學生聯誼會北區與新北區"),
  "default meta description should be Chinese",
);
assert(firstRun.select.value === "zh-TW", "zh-TW option should start active");

firstRun.context.window.siteI18n.setLanguage("en");

assert(firstRun.document.documentElement.lang === "en", "switching language should update document lang");
assert(firstRun.textElement.textContent === "Home", "text translation should switch to English");
assert(
  firstRun.htmlElement.innerHTML.includes("events, leadership profiles, and the handover handbook"),
  "HTML translation should switch to English",
);
assert(
  firstRun.attrElement.getAttribute("content")?.includes("leadership profiles"),
  "meta description should switch to English",
);
assert(firstRun.storage.get("rotary-25-26-language") === "en", "selected language should persist to localStorage");
assert(firstRun.select.value === "en" && firstRun.code.textContent === "EN", "English option should become active");
assert(firstRun.select.getAttribute("aria-label") === "Language", "The selector needs a localized label");
for (const language of firstRun.context.window.siteI18n.languages) {
  firstRun.context.window.siteI18n.setLanguage(language);
  const direction = ["ar", "ur"].includes(language) ? "rtl" : "ltr";
  assert(firstRun.document.documentElement.dir === direction, "Incorrect direction for " + language);
  assert(firstRun.select.value === language, "Selector out of sync");
  assert(firstRun.code.textContent, "Missing language code");
}

const secondRun = createHarness({
  "rotary-25-26-language": "en",
});

assert(secondRun.document.documentElement.lang === "en", "stored language should be restored on reload");
assert(secondRun.textElement.textContent === "Home", "stored language should apply on reload");

console.log("i18n runtime smoke test passed.");
