// Observe one trusted project. No model calls, writes or scheduling.
const states = ["running", "decision", "waiting", "review", "paused", "done", "failed", "unknown"];

function label(value, limit = 100) {
  if (typeof value !== "string" || !value || value !== value.trim() || value.length > limit ||
      /[\u0000-\u001f\u007f-\u009f\u2028\u2029\u202a-\u202e\u2066-\u2069]/u.test(value)) {
    throw new TypeError("Invalid text field.");
  }
  return value;
}

function normalize(input, project) {
  const { task, title, run, seq, model, state, at, note, after } = input;
  if (input.project !== project) throw new Error("Project mismatch.");
  if (![run, seq].every(n => Number.isSafeInteger(n) && n > 0)) throw new TypeError("Invalid run or sequence.");
  if (!states.includes(state)) throw new TypeError("Invalid task state.");
  if (typeof at !== "string" || !/^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\dZ$/.test(at) ||
      !Number.isFinite(Date.parse(at)) || new Date(at).toISOString() !== at.slice(0, -1) + ".000Z") {
    throw new TypeError("Expected a UTC timestamp with second precision.");
  }
  if (state === "waiting") {
    if (label(after) === task) throw new Error("A task cannot wait for itself.");
  } else if (after !== undefined) {
    throw new Error("Only a waiting task can name a prerequisite.");
  }
  return { project, task: label(task), title: label(title, 200), run, seq, model: label(model),
    state, at, note: label(note, 500), ...(after === undefined ? {} : { after }) };
}

export function createMonitor(project) {
  label(project);
  const tasks = new Map();

  function observe(input) {
    const event = normalize(input, project);
    const { task, model, run, seq } = event;
    const entry = tasks.get(task) ?? { models: new Map(), events: new Map() };
    if (entry.models.has(run) && entry.models.get(run) !== model) {
      throw new Error("A model change requires a new run.");
    }

    const key = run + "/" + seq;
    const seen = entry.events.get(key);
    if (seen) {
      if (JSON.stringify(seen.event) !== JSON.stringify(event)) throw new Error("Conflicting event.");
      return false;
    }

    // The host assigns the run and sequence. A delayed reply may have a later clock time.
    const prev = entry.current;
    const applied = !prev || run > prev.run || (run === prev.run && seq > prev.seq);
    entry.models.set(run, model);
    entry.events.set(key, { event, applied });
    if (applied) {
      entry.current = event;
      if (event.state !== "unknown") entry.progress = event;
      else if (run !== prev?.run) entry.progress = undefined;
    }
    tasks.set(task, entry);
    return applied;
  }

  function snapshot() {
    const rows = new Map();
    for (const [id, { current, progress }] of tasks) {
      rows.set(id, { ...current, progressAt: progress?.at ?? null, progress: progress?.note ?? null, unblocks: [] });
    }
    for (const row of rows.values()) {
      if (row.state !== "waiting") continue;
      const upstream = rows.get(row.after);
      // A satisfied dependency allows a start. Only a source event can confirm that work started.
      if (upstream?.state === "done") row.state = "ready";
      else if (upstream) upstream.unblocks.push(row.task);
    }
    return [...rows.values()];
  }

  function history(task) {
    const events = tasks.get(task)?.events;
    return events ? [...events.values()].map(({ event, applied }) => ({ ...event, applied })) : [];
  }

  return { observe, snapshot, history };
}

export function stateLabel(state, zh) {
  const labels = {
    decision: ["Needs input", "等我确认"], running: ["In progress", "进行中"],
    waiting: ["Blocked", "等待前置任务"], ready: ["Ready", "可继续"],
    review: ["Needs review", "待验收"], paused: ["Paused", "已暂停"],
    done: ["Complete", "已完成"], failed: ["Failed", "执行失败"], unknown: ["Check status", "待核实"]
  };
  return labels[state][zh ? 1 : 0];
}
