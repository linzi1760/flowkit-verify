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

// Rebuild from chosen actions so changing languages preserves the same observations.
export function exampleEvents(zh, actions = []) {
  const events = [];
  const text = (cn, en) => zh ? cn : en;
  const titles = {
    tax: text("选择含税价或未税价", "Choose a price basis"),
    fix: text("修复导入错误", "Fix an import error"),
    fees: text("比较供应商年费", "Compare annual costs"),
    notes: text("整理会议纪要", "Prepare meeting notes")
  };
  const a = text("模型甲", "Model A"), b = text("模型乙", "Model B");
  const counts = new Map();
  function add(minute, task, model, state, note, run = 1, after) {
    const key = task + "/" + run;
    const seq = (counts.get(key) ?? 0) + 1;
    counts.set(key, seq);
    const at = new Date(Date.UTC(2026, 5, 1, 10, minute)).toISOString().replace(".000", "");
    events.push({ project: "sample", task, title: titles[task], model, run, seq, state, at, note,
      ...(after ? { after } : {}) });
  }
  add(4, "fix", a, "running", text("正在排查导入失败的原因", "Investigating failed imports"));
  add(8, "tax", a, "decision", text("已列出含税价和未税价", "Both price options are available"));
  add(10, "fees", b, "waiting", text("已收齐两家供应商的报价", "Both vendors sent their quotes"), 1, "tax");
  add(12, "notes", b, "done", text("纪要已保存并通过核对", "Notes saved and checked"));
  add(14, "fix", a, "running", text("已重现错误，正在修改代码", "Reproduced the error and started editing"));

  let run = 1, basis, minute = 14;
  for (const action of actions) {
    ++minute;
    const fix = (state, note) => add(minute, "fix", run === 1 ? a : b, state, note, run);
    switch (action) {
      case "gross":
      case "net":
        basis = action;
        add(minute, "tax", a, "done", basis === "gross" ?
          text("已确认按含税价比较", "Use tax-inclusive prices") :
          text("已确认按未税价比较", "Use pre-tax prices"));
        break;
      case "calculate": {
        const [one, two] = compareCosts(basis, 8);
        const amounts = [one.annual, two.annual].map(n => n.toLocaleString("en-US"));
        add(minute, "fees", b, "review", text("年费分别为 " + amounts.join(" 元和 ") + " 元",
          "Annual costs of ¥" + amounts.join(" and ¥")));
        break;
      }
      case "pause": fix("paused", text("已暂停修改，保留当前进度", "Edits paused at the current step")); break;
      case "resume": fix("running", text("已恢复修改代码", "Resumed editing")); break;
      case "handoff":
        run = 2;
        fix("running", text("模型乙已接手，正在重跑测试", "Model B took over and is rerunning tests"));
        break;
      case "late":
        add(minute, "fix", a, "review", text("模型甲提交了旧版补丁", "Model A submitted its earlier patch"));
        break;
      case "lost": fix("unknown", text("这次检查未收到进度更新", "No response on the latest check")); break;
      case "restore": fix("review", text("已重新收到测试结果，等待验收", "Test results received, awaiting review")); break;
      default: throw new Error("Unknown example action.");
    }
  }
  return events;
}
