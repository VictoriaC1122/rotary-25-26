// Run from the site root with sharp available. Full-size originals stay untouched.
const fs = require("node:fs");
const sharp = require("sharp");
global.window = {};
require("../activity-data.js");
const events = window.ACTIVITY_ARCHIVE_DATA.getArchiveData("en").orderedEvents;
const originals = new Set();
for (const input of [JSON.stringify(events), ...["index.html", "leaders.html"].map(name => fs.readFileSync(name, "utf8"))]) {
  for (const match of input.matchAll(/assets\/photos\/[\w-]+\.(?:jpg|png)/g)) originals.add(match[0]);
}

(async () => {
  fs.mkdirSync("assets/mobile", { recursive: true });
  let sourceBytes = 0, previewBytes = 0;
  for (const path of originals) {
    const dest = path.replace("photos/", "mobile/").replace(/\.\w+$/, ".webp");
    const result = await sharp(path).rotate().resize({ width: 720, withoutEnlargement: true })
      .webp({ quality: 78, effort: 4 }).toFile(dest);
    sourceBytes += fs.statSync(path).size;
    previewBytes += result.size;
  }
  console.log({ count: originals.size, sourceBytes, previewBytes });
})().catch(error => {
  console.error(error);
  process.exitCode = 1;
});
