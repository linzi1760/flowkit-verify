// Keep the downloadable, file://-compatible demo in sync with the two modules.
import { readFile, writeFile } from "node:fs/promises";
const page = new URL("../../docs/demo/monitor.html", import.meta.url);
const html = await readFile(page, "utf8");
const eol = html.includes("\r\n") ? "\r\n" : "\n";
const code = await Promise.all(["monitor.mjs", "scenario.mjs"].map(name =>
  readFile(new URL(name, import.meta.url), "utf8")));
const block = /\/\/ BEGIN SHARED SOURCE\r?\n[\s\S]*?\r?\n\/\/ END SHARED SOURCE/;
if (!block.test(html)) throw new Error("Missing shared source markers.");
const modules = code.map(source => source.trim().replace(/\r?\n/g, eol));
const updated = html.replace(block, () =>
  ["// BEGIN SHARED SOURCE", modules.join(eol + eol), "// END SHARED SOURCE"].join(eol));
if (updated !== html) await writeFile(page, updated);
