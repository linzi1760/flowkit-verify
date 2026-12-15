import assert from "node:assert/strict";
import { mkdir, mkdtemp, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { parseArgs } from "node:util";
import { openProjectFiles } from "./project-files.mjs";

const { values: { zh, json } } = parseArgs({
  options: { zh: { type: "boolean" }, json: { type: "boolean" } }
});
const work = await mkdtemp(join(tmpdir(), "flowkit-files-"));
try {
  // Both projects are available to the host. The lookup still starts in A only.
  const projects = new Map([["A", join(work, "A")], ["B", join(work, "B")]]);
  for (const folder of projects.values()) await mkdir(folder);
  for (const folder of ["analysis", "review"]) await mkdir(join(projects.get("A"), folder));

  const analysis = await openProjectFiles({ projects, project: "A", current: "analysis" });
  const review = await openProjectFiles({ projects, project: "A", current: "review" });
  const other = await openProjectFiles({ projects, project: "B", current: "." });
  assert.equal(analysis.shared, review.shared);
  await writeFile(join(projects.get("A"), "analysis", "quote.csv"), "seats,price\n8,120\n");
  await writeFile(join(analysis.shared, "quote.csv"), "seats,price\n10,150\n");
  await writeFile(join(other.shared, "quote.csv"), "seats,price\n20,280\n");
  await writeFile(join(other.shared, "template.md"), "# Vendor comparison\n");

  const cases = [
    ["local",    zh ? "当前文件优先" : "Local file first", await analysis.find("quote.csv")],
    ["fallback", zh ? "同项目共享" : "Same project fallback", await review.find("quote.csv")],
    ["shared",   zh ? "指定本项目共享版" : "Request the shared copy", await analysis.find("quote.csv", { sharedFrom: "A" })],
    ["missing",  zh ? "不自动跨项目" : "No cross-project fallback", await review.find("template.md")],
    ["explicit", zh ? "明确指定项目 B" : "Request project B", await review.find("template.md", { sharedFrom: "B" })]
  ];
  if (json) {
    console.log(JSON.stringify(Object.fromEntries(cases.map(([id, , result]) => [id, result]))));
  } else {
    for (const [, title, result] of cases) {
      const source = result ? result.project + "/" + result.relativePath : (zh ? "本项目未找到" : "Not found in this project");
      console.log(title + "  →  " + source);
    }
  }
} finally {
  await rm(work, { recursive: true, force: true });
}
