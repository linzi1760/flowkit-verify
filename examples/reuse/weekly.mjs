import { createHash } from "node:crypto";
import { planReuse, readRun, recordRun } from "../../src/work-ledger.mjs";

// Synthetic exports. Each entry is the ticket ID on one support message.
export const first = ["A", "A", "B", "C", "C"];
export const second = ["D", "E", "E", "F", "G", "G"];
const project = "support";
const format = "Week {week} | {total} {unit}";
const rule = "distinct-ticket-id";
const definition = "support-v1";

function needsFor(messages, policy = definition) {
  if (!Array.isArray(messages) || messages.some(id => typeof id !== "string" || !id.trim())) {
    throw new Error("Expected ticket IDs.");
  }
  const data = createHash("sha256").update(JSON.stringify(messages)).digest("hex");
  return [
    { key: "template", inputs: { audience: "team" } },
    { key: "rule", inputs: { policy } },
    { key: "total", inputs: { policy, data } }
  ];
}

// A stored rule names an operation the host already knows. Never execute stored text.
function count(method, messages) {
  if (method !== "distinct-ticket-id") throw new Error("Unsupported counting rule.");
  return new Set(messages).size;
}

function render(template, week, total) {
  return template.replace("{week}", String(week)).replace("{total}", String(total))
    .replace("{unit}", total === 1 ? "ticket" : "tickets");
}

export async function startWeek(root) {
  const total = count(rule, first);
  const brief = render(format, 1, total);
  const [templateNeed, ruleNeed, totalNeed] = needsFor(first);
  const steps = [
    { action: "Count rows", outcome: first.length + " messages", reason: "Rejected. Replies repeat the same ticket ID." },
    { action: "Count distinct ticket IDs", outcome: total + " tickets", reason: "A follow-up belongs to the same ticket." },
    { action: "Save report layout", outcome: brief, reason: "Keep the team report comparable each week." }
  ];
  // The example host approves the layout and policy. FlowKit stores that decision.
  const saved = await recordRun(root, {
    project, runId: "week-1", goal: "Report weekly support volume", steps,
    assets: [
      { ...templateNeed, content: format, verified: true, step: 2 },
      { ...ruleNeed, content: rule, verified: true, step: 1 },
      { ...totalNeed, content: String(total), verified: total === 3, step: 1 }
    ]
  });
  return { messages: first, brief, saved };
}

export async function nextWeek(root, messages = second, policy = definition) {
  const needs = needsFor(messages, policy);
  const plan = await planReuse(root, { project, needs });
  const [layout, method, result] = plan;
  if (layout.status !== "reuse" || method.status !== "reuse") {
    throw new Error("Review the template and counting rule before continuing.");
  }
  // Look up last week's figure *as a historical baseline*, independently of
  // whether it can supply this week's total.
  const previous = await readRun(root, { project, runId: "week-1" });
  const prior = previous?.assets.find(item => item.key === "total");
  if (!prior?.verified || prior.inputs.policy !== policy) throw new Error("No comparable baseline.");
  const baseline = Number(prior.content);
  const total = result.status === "reuse" ? Number(result.content) : count(method.content, messages);
  const brief = render(layout.content, 2, total);
  const delta = total - baseline;
  const steps = [
    { action: "Use the saved layout", outcome: brief, reason: layout.step.reason },
    { action: "Apply the saved rule", outcome: method.content, reason: method.step.reason },
    { action: result.status === "reuse" ? "Reuse matching total" : "Recount this export",
      outcome: total + " tickets", reason: result.status === "reuse" ? "Inputs match." : "No eligible total for these inputs." },
    { action: "Compare to week-1", outcome: String(delta), reason: "Both weeks use the same definition." }
  ];
  const assets = needs.map((need, step) => ({
    ...need, step, verified: true,
    content: step === 2 ? String(total) : plan[step].content,
    ...(plan[step].status === "reuse" ? { reusedFrom: plan[step].sourceRun } : {})
  }));
  const saved = await recordRun(root, {
    project, runId: "week-2", goal: "Report volume and compare with the previous week", steps, assets
  });
  return { messages, plan, baseline, total, delta, brief, saved };
}
