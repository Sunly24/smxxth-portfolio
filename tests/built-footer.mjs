import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, "..");
const buildYear = String(new Date().getFullYear());

function readBuiltHtml(relativePath) {
  const htmlPath = path.join(rootDir, relativePath);
  assert.ok(
    fs.existsSync(htmlPath),
    `${relativePath} is missing; run bun run build before bun run test:built`,
  );
  return fs.readFileSync(htmlPath, "utf8");
}

function footerTime(html, label) {
  const footer = html.match(/<footer\b[^>]*\bsite-footer\b[^>]*>[\s\S]*?<\/footer>/);
  assert.ok(footer, `${label} must include the site footer`);
  const time = footer[0].match(/<time\b([^>]*)>([\s\S]*?)<\/time>/);
  assert.ok(time, `${label} footer must include a <time> element`);
  const dateTime = time[1].match(/\bdateTime="(\d{4})"/);
  assert.ok(dateTime, `${label} footer <time> must have a four-digit dateTime`);
  return {
    dateTime: dateTime[1],
    text: time[2].replace(/<!--.*?-->/g, "").trim(),
  };
}

function assertFooterYear(relativePath, label) {
  const html = readBuiltHtml(relativePath);
  const time = footerTime(html, label);
  assert.equal(time.dateTime, buildYear, `${label} footer dateTime must equal the build year`);
  assert.equal(time.text, buildYear, `${label} footer <time> text must equal the build year`);
}

assertFooterYear(path.join(".next", "server", "app", "index.html"), "homepage");
assertFooterYear(path.join(".next", "server", "app", "_not-found.html"), "not-found");
