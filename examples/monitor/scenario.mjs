// Fictional monthly quotes, in whole yuan. Only the inputs change between comparisons.
export function compareCosts(basis, users, billing = "seat") {
  if (!["gross", "net"].includes(basis) || !Number.isSafeInteger(users) || users < 1 || users > 10000) {
    throw new TypeError("Pick a quoted price and a team size.");
  }
  if (billing !== "seat") return null;
  const quotes = [
    { gross: 100, net: 90, minimum: 10 },
    { gross: 120, net: 108, minimum: 1 }
  ];
  return quotes.map(quote => {
    const seats = Math.max(users, quote.minimum);
    return { seats, price: quote[basis], annual: seats * quote[basis] * 12 };
  });
}

// These names illustrate a hypothetical workload. The sample never calls a provider.
export function exampleEvents(zh, actions = []) {
  const events = [];
  const text = (cn, en) => zh ? cn : en;
  const titles = {
    tax: text("确认比价方式", "Choose a price basis"),
    fees: text("比较供应商年费", "Compare annual costs"),
    fix: text("修复报价表导入错误", "Fix quote imports"),
    seats: text("测试最低购买量规则", "Test the seat minimum"),
    terms: text("核对续费条款", "Check renewal terms"),
    notes: text("整理选型会纪要", "Summarize the meeting")
  };
  const owners = { tax: "Grok", fees: "Gemini", fix: "Codex", seats: "Codex", terms: "Grok", notes: "Gemini" };
  const counts = new Map();
  function add(minute, task, state, note, run = 1, after) {
    const model = task === "fix" && run === 2 ? "Claude Code" : owners[task];
    const key = task + "/" + run;
    const seq = (counts.get(key) ?? 0) + 1;
    counts.set(key, seq);
    const at = new Date(Date.UTC(2026, 5, 1, 10, minute)).toISOString().replace(".000", "");
    events.push({ project: "sample", task, title: titles[task], model, run, seq, state, at, note,
      ...(after ? { after } : {}) });
  }
  add(4, "fix", "running", text("正在排查导入失败的原因", "Investigating failed imports"));
  add(6, "tax", "running", text("已找到两家供应商的报价单", "Located both quotes"));
  add(8, "tax", "decision", text("含税价和未税价都已列出", "Both price options are available"));
  add(9, "seats", "review", text("8 人和 12 人的测试结果待核对", "Results for 8 and 12 people are ready"));
  add(10, "fees", "waiting", text("已收齐两家供应商的报价", "Both vendor quotes are in"), 1, "tax");
  add(11, "terms", "running", text("正在对照两家供应商的续费条件", "Comparing both renewal clauses"));
  add(12, "notes", "done", text("参会人已核对纪要", "Attendees checked the notes"));
  add(14, "fix", "running", text("已重现错误，正在修改代码", "Reproduced the error and started editing"));

  let run = 1, basis, minute = 14;
  for (const action of actions) {
    ++minute;
    const fix = (state, note) => add(minute, "fix", state, note, run);
    switch (action) {
      case "gross":
      case "net":
        basis = action;
        add(minute, "tax", "done", basis === "gross" ?
          text("已确认按含税价比较", "Use tax-inclusive prices") :
          text("已确认按未税价比较", "Use pre-tax prices"));
        break;
      case "calculate": {
        const [one, two] = compareCosts(basis, 8);
        const amounts = [one.annual, two.annual].map(n => n.toLocaleString("en-US"));
        add(minute, "fees", "review", text("年费分别为 " + amounts.join(" 元和 ") + " 元",
          "Annual costs of ¥" + amounts.join(" and ¥")));
        break;
      }
      case "accept-fees":
        add(minute, "fees", "done", text("已核对 8 人的年费测算", "Checked the eight-person estimate"));
        break;
      case "accept-fix":
        fix("done", text("已核对修复后的导入结果", "Checked the import result"));
        break;
      case "accept-seats":
        add(minute, "seats", "done", text("已核对两组测试的计费席位", "Checked billed seats for both team sizes"));
        break;
      case "receive-terms":
        add(minute, "terms", "review", text("续费条款已整理，等待核对", "Renewal clauses ready for review"));
        break;
      case "accept-terms":
        add(minute, "terms", "done", text("已核对两家供应商的续费条件", "Checked both renewal clauses"));
        break;
      case "pause": fix("paused", text("已暂停修改，保留当前进度", "Edits paused at the current step")); break;
      case "resume": fix("running", text("已恢复修改代码", "Resumed editing")); break;
      case "handoff":
        run = 2;
        fix("running", text("已接手修复，正在重跑测试", "Took over the fix and started rerunning tests"));
        break;
      case "late":
        add(minute, "fix", "review", text("Codex 发回了旧版补丁", "Codex returned its earlier patch"));
        break;
      case "lost": fix("unknown", text("这次检查未收到进度更新", "No response on the latest check")); break;
      case "restore": fix("review", text("已收到测试结果，等待验收", "Test results received, awaiting review")); break;
      default: throw new Error("Unknown example action.");
    }
  }
  return events;
}
