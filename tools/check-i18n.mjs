import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import vm from "node:vm";

const toolsDir = path.dirname(fileURLToPath(import.meta.url));
const siteDir = path.resolve(toolsDir, "..");

function read(filePath) {
  return fs.readFileSync(path.join(siteDir, filePath), "utf8");
}

function getByPath(object, key) {
  return key.split(".").reduce((current, segment) => {
    if (current && typeof current === "object" && segment in current) {
      return current[segment];
    }

    return undefined;
  }, object);
}

function collectQuotedValues(source, marker) {
  return source
    .split(marker)
    .slice(1)
    .map((segment) => segment.split('"')[0]);
}

const i18nContext = {
  window: {},
};

vm.runInNewContext(read("i18n-data.js"), i18nContext);
const translations = i18nContext.window.SITE_I18N_CONFIG?.translations || {};

const htmlFiles = [
  "index.html",
  "activities.html",
  "leaders.html",
  "handbook.html",
  "activities/index.html",
  "leaders/index.html",
  "handbook/index.html",
];

const translationKeys = new Set();

for (const filePath of htmlFiles) {
  const source = read(filePath);

  collectQuotedValues(source, 'data-i18n="').forEach((key) => translationKeys.add(key));
  collectQuotedValues(source, 'data-i18n-html="').forEach((key) => translationKeys.add(key));

  collectQuotedValues(source, 'data-i18n-attr="').forEach((mapping) => {
    mapping
      .split(";")
      .map((part) => part.trim())
      .filter(Boolean)
      .forEach((part) => {
        const separatorIndex = part.indexOf(":");

        if (separatorIndex === -1) {
          return;
        }

        translationKeys.add(part.slice(separatorIndex + 1).trim());
      });
  });
}

for (const file of ["script.js", "handbook-reader.js", "viewer.js", "i18n.js"]) {
  for (const match of read(file).matchAll(/["']((?:common|activities|handbook|leaders|home)\.[\w.]+)["']/g)) {
    if (!match[1].endsWith(".html")) translationKeys.add(match[1]);
  }
}

const missingKeys = [];

const languages = i18nContext.window.SITE_I18N_CONFIG.languages;
if (new Set(languages).size !== 10) throw Error("Expected ten distinct languages");
for (const language of languages) {
  const dictionary = translations[language] || {};

  for (const key of translationKeys) {
    if (getByPath(dictionary, key) === undefined) {
      missingKeys.push(`${language}:${key}`);
    }
  }
}

const dataContext = {
  window: {},
};

vm.runInNewContext(read("activity-locales.js"), dataContext);
vm.runInNewContext(read("activity-data.js").replace("function localized(zhTw, en) {", `function localized(zhTw, en) {
  if (!window.ACTIVITY_TRANSLATIONS[en]) throw new Error("Missing event translation for " + en);`), dataContext);
for (const [source, dict] of Object.entries(dataContext.window.ACTIVITY_TRANSLATIONS)) {
  for (const lang of languages.slice(2)) {
    if (!dict[lang]?.trim()) missingKeys.push(lang + " " + source);
  }
}
const archive = dataContext.window.ACTIVITY_ARCHIVE_DATA;

function collectArchiveIssues(language) {
  const issues = [];
  const data = archive.getArchiveData(language);

  if (data.orderedEvents.length !== 15) {
    issues.push(`expected 15 events, got ${data.orderedEvents.length}`);
  }

  for (const event of data.orderedEvents) {
    for (const field of [
      "title",
      "subtitle",
      "summary",
      "availability",
      "folder",
      "location",
      "statusLabel",
      "frameCountLabel",
    ]) {
      if (typeof event[field] !== "string" || !event[field]) {
        issues.push(`${event.id}:${field}`);
      }
    }

    if (!event.cover || typeof event.cover.alt !== "string" || !event.cover.alt) {
      issues.push(`${event.id}:cover.alt`);
    }

    for (const item of event.gallery || []) {
      if (item.kind === "image") {
        if (typeof item.alt !== "string" || !item.alt) {
          issues.push(`${event.id}:gallery.alt`);
        }

        if (typeof item.caption !== "string" || !item.caption) {
          issues.push(`${event.id}:gallery.caption`);
        }
      }
    }

    for (const link of event.links || []) {
      if (typeof link.label !== "string" || !link.label) {
        issues.push(`${event.id}:link.label`);
      }
    }

    for (const block of event.activityBlocks || []) {
      for (const field of ["title", "summary"]) {
        if (typeof block[field] !== "string" || !block[field]) {
          issues.push(`${event.id}:activityBlock.${field}`);
        }
      }
    }
  }

  return issues;
}

const issues = languages.flatMap(language =>
  collectArchiveIssues(language).map(issue => language + ":" + issue)
);
if (languages.join() !== archive.languages.join()) issues.push("Missing archive locale");
vm.runInNewContext(read("handbook-text.js"), dataContext);
const documents = dataContext.window.HANDBOOK_TEXT;
for (const language of languages) {
  const pages = documents[language];
  if (!pages || Object.keys(pages).length !== 26) throw Error("Missing reading content in " + language);
  for (const n of Object.keys(documents["zh-TW"])) {
    const page = pages[n];
    if (!page?.title || !page.lines.length || page.lines.some(line => !line.trim())) {
      issues.push(language + " page " + n);
    }
  }
}
if (missingKeys.length || issues.length) {
  console.error(JSON.stringify({ missingKeys, issues }, null, 2));
  process.exit(1);
}

console.log(`Checked ${translationKeys.size} interface keys, 15 events and ${Object.keys(dataContext.window.ACTIVITY_TRANSLATIONS).length} strings in ${languages.length} languages.`);
