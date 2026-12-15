import assert from "node:assert/strict";
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import test from "node:test";
import { planReuse, readRun, recordRun } from "../src/work-ledger.mjs";

// Synthetic quotes. The host defines dependencies and reviews the rule.
// The ledger decides which stored items can be returned for a new request.
const project = "software-selection";
const original = { billing: "monthly-per-seat", users: "8", minimum: "10", price: "100" };
const method = "apply-seat-minimum";
const reason = "The vendor bills at least ten seats even when only eight people use the product.";

function needs(quote) {
  return [
    { key: "columns", inputs: { report: "annual-cost" } },
    { key: "method", inputs: { billing: quote.billing } },
    { key: "total", inputs: quote }
  ];
}

// A known operation in the test host. Never evaluate free text from a record.
function annualCost(rule, quote) {
  assert.equal(rule, method);
  assert.equal(quote.billing, "monthly-per-seat");
  return String(Math.max(Number(quote.users), Number(quote.minimum)) * Number(quote.price) * 12);
}

async function firstQuote(t) {
  const root = await mkdtemp(join(tmpdir(), "flowkit-quotes-"));
  t.after(() => rm(root, { recursive: true, force: true }));
  const [columns, rule, total] = needs(original);
  await recordRun(root, {
    project, runId: "first", goal: "Compare annual costs",
    steps: [
      { action: "Count active users only", outcome: "Rejected 9600", reason: "Missed the seat minimum." },
      { action: "Check the minimum before multiplying", outcome: "Accepted 12000", reason },
      { action: "Save the comparison columns", outcome: "One row per vendor", reason: "Compare yearly costs." }
    ],
    assets: [
      { ...columns, content: "Vendor | Billing basis | Annual cost", step: 2, verified: true },
      { ...rule, content: method, step: 1, verified: true },
      { ...total, content: annualCost(method, original), step: 1, verified: true }
    ]
  });
  return root;
}

test("the first quote keeps the rejected 9600 and explains the corrected 12000", async t => {
  const root = await firstQuote(t);
  const [columns, rule, total] = await planReuse(root, { project, needs: needs(original) });
  assert.deepEqual([columns.status, rule.status, total.status], ["reuse", "reuse", "reuse"]);
  assert.equal(rule.content, method);
  assert.equal(total.sourceRun, "first");
  assert.equal(total.content, "12000");
  assert.equal(rule.step.reason, reason);
  const history = await readRun(root, { project, runId: rule.sourceRun });
  assert.equal(history.steps[0].outcome, "Rejected 9600");
});

test("a price change keeps the method but requires a new total of 10800", async t => {
  const root = await firstQuote(t);
  const revised = { ...original, price: "90" };
  const [columns, rule, total] = await planReuse(root, { project, needs: needs(revised) });
  assert.deepEqual([columns.status, rule.status, total.status], ["reuse", "reuse", "refresh"]);
  assert.deepEqual(total.changed, ["price"]);
  assert.equal(total.content, null);
  assert.equal(rule.sourceRun, "first");
  assert.equal(rule.step.reason, reason);
  assert.equal(annualCost(rule.content, revised), "10800");
});

test("a switch to usage billing keeps the table but withholds both the seat rule and the total", async t => {
  const root = await firstQuote(t);
  const usage = { billing: "per-request" };
  const [columns, rule, total] = await planReuse(root, { project, needs: needs(usage) });
  assert.deepEqual([columns.status, rule.status, total.status], ["reuse", "refresh", "refresh"]);
  assert.deepEqual(rule.changed, ["billing"]);
  assert.ok(total.changed.includes("billing"));
  assert.equal(columns.content, "Vendor | Billing basis | Annual cost");
  assert.equal(rule.content, null);
  assert.equal(total.content, null);
});
