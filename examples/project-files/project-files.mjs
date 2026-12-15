import { lstat, mkdir, realpath } from "node:fs/promises";
import path from "node:path";

// Project roots and the active folder come from the host, never from a model's search text.
function segment(value) {
  if (typeof value !== "string" || !value.trim() || /[\\/:*?"<>|\x00-\x1f]|[. ]$/.test(value)
      || /^(con|prn|aux|nul|com[1-9]|lpt[1-9])(\.|$)/i.test(value)) {
    throw new TypeError("Expected a single portable file or folder name.");
  }
  return value;
}

async function directory(location) {
  const info = await lstat(location);
  if (info.isSymbolicLink() || !info.isDirectory()) throw new Error("Expected a real directory.");
  return location;
}

// The host registers only trusted, non-overlapping project roots approved for this task.
async function rootFor(projects, id) {
  if (typeof id !== "string" || !id.trim() || !projects.has(id)) throw new Error("Project not authorized.");
  const root = projects.get(id);
  if (!path.isAbsolute(root)) throw new Error("Expected an absolute project root.");
  return realpath(await directory(root));
}

function absent(error) {
  if (error.code !== "ENOENT") throw error;
  return null;
}

async function existingFile(folder, name) {
  const info = await lstat(path.join(folder, name)).catch(absent);
  if (!info) return false;
  if (info.isSymbolicLink() || !info.isFile()) throw new Error("Expected a regular file.");
  return true;
}

// Call once when binding a task to its current folder. No project-wide scan or file copying.
export async function openProjectFiles({ projects, project, current }) {
  const root = await rootFor(projects, project);
  if (typeof current !== "string") throw new TypeError("Expected a project-relative folder.");
  const parts = current === "." ? [] : current.split(/[\\/]/).map(segment);
  async function activeDirectory() {
    let folder = root;
    for (const part of parts) folder = await directory(path.join(folder, part));
    return folder;
  }

  await activeDirectory();
  const shared = path.join(root, "shared");
  try {
    await mkdir(shared);
  } catch (error) {
    if (error.code !== "EEXIST") throw error;
  }
  await directory(shared);

  async function find(name, { sharedFrom } = {}) {
    segment(name);
    if (sharedFrom === undefined && await existingFile(await activeDirectory(), name)) {
      return { project, source: "current", relativePath: [...parts, name].join("/") };
    }

    // A named source is a direct selection, never a list of fallback projects.
    const selected = sharedFrom === undefined ? project : sharedFrom;
    const sourceRoot = selected === project ? root : await rootFor(projects, selected);
    const folder = await directory(path.join(sourceRoot, "shared")).catch(absent);
    if (!folder || !await existingFile(folder, name)) return null;
    return { project: selected, source: "shared", relativePath: "shared/" + name };
  }

  return { shared, find };
}
