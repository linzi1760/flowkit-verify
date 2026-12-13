import { TaskFormatError, validateTask, verifyTask } from "./verify.mjs";

// Validate the entire graph before inspecting even the first artifact.
function orderPlan(nodes) {
  if (!Array.isArray(nodes) || !nodes.length) {
    throw new TaskFormatError("A plan must contain at least one node.");
  }
  const byId = new Map();
  for (const node of nodes) {
    if (!node || typeof node !== "object" || Array.isArray(node)) {
      throw new TaskFormatError("Each plan node must be an object.");
    }
    const { task, dependsOn = [] } = node;
    validateTask(task);
    const id = task.taskId;
    if (byId.has(id)) throw new TaskFormatError("Duplicate task ID: " + id);
    if (!Array.isArray(dependsOn) || dependsOn.some(dep => typeof dep !== "string" || !dep.trim())) {
      throw new TaskFormatError("Expected an array of dependency IDs for " + id);
    }
    if (new Set(dependsOn).size !== dependsOn.length) {
      throw new TaskFormatError("Duplicate dependency for " + id);
    }
    byId.set(id, {
      task: structuredClone(task), dependsOn: [...dependsOn],
      remaining: dependsOn.length, children: []
    });
  }

  // FIFO topological sort. Roots and each parent's children retain declaration order.
  const order = [];
  for (const node of byId.values()) {
    if (!node.remaining) order.push(node);
    for (const id of node.dependsOn) {
      const parent = byId.get(id);
      if (!parent) throw new TaskFormatError("Unknown dependency: " + id);
      parent.children.push(node);
    }
  }
  for (const node of order) {
    for (const child of node.children) {
      if (--child.remaining === 0) order.push(child);
    }
  }
  if (order.length !== nodes.length) throw new TaskFormatError("Dependency cycle in plan.");
  return order;
}

export async function verifyPlan(nodes, options = {}) {
  const results = new Map();
  for (const { task, dependsOn } of orderPlan(nodes)) {
    const taskId = task.taskId;
    const blockedBy = dependsOn.filter(id => results.get(id).status !== "PASS");
    const report = blockedBy.length ? null : await verifyTask(task, options);
    const status = report ? report.status : "BLOCKED";
    results.set(taskId, { taskId, dependsOn, status, blockedBy, report });
  }
  const ordered = [...results.values()];
  let status = "INCOMPLETE";
  if (ordered.some(node => node.status === "FAIL")) status = "FAIL";
  else if (ordered.every(node => node.status === "PASS")) status = "PASS";
  return { status, nodes: ordered };
}
