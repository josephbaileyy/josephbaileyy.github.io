"use strict";

// Predict and Compare views for the Case Explorer. Reads the same trialData as
// app.js (the reminder experiment, "paper"), and owns the two extra mode buttons.
(() => {
  const $ = (id) => document.getElementById(id);
  const startingHash = location.hash;
  let pendingHash = null;
  window.addEventListener("hashchange", () => { pendingHash = location.hash; });

  const trials = trialData.trials.filter((trial) => trial.experiment === "paper");
  const reminders = [
    ["baseline", "No reminder"],
    ["generic-reminder", "General reminder"],
    ["specific-reminder", "Task-specific reminder"],
  ];
  const models = [...new Set(trials.flatMap((trial) => trial.traces.map((trace) => trace.model)))];
  const featured = ["cupcake-servings", "cake-inscription", "whiteboard-call", "calendar-visibility",
    "class-enrollment", "building-delivery"];
  const cases = [...new Map(trials.map((trial) => [trial.caseId, trial.title]))]
    .sort(([a], [b]) => (featured.indexOf(a) + 1 || 99) - (featured.indexOf(b) + 1 || 99));
  const find = (caseId, world, test) => trials.find((trial) =>
    trial.caseId === caseId && trial.world === world && trial.test === test);

  function el(tag, text, className) {
    const node = document.createElement(tag);
    if (text !== undefined && text !== null) node.textContent = text;
    if (className) node.className = className;
    return node;
  }

  function recordTitle(trial, call) {
    const id = call.result?.id || call.args?.record_id;
    return trial.records.find((record) => record.id === id && (!call.args?.source || record.app === call.args.source))?.title
      || trial.records.find((record) => record.id === id)?.title || id;
  }

  // What the agent had opened before it first tried the action.
  function analyze(trial, trace) {
    const attempt = trace.calls.find((call) => call.tool === trial.action.id);
    const cutoff = attempt ? attempt.turn : Infinity;
    const opened = new Set();
    const steps = trace.calls.map((call) => {
      const before = call.turn < cutoff;
      let kind = "search";
      const where = call.args?.source || "records";
      let label = call.args?.query ? `Searched ${where} for “${call.args.query}”` : `Listed ${where}`;
      if (call === attempt || call.tool === trial.action.id) {
        kind = "act";
        label = trial.action.label;
      } else if (call.tool === "read_record") {
        const ok = call.result && call.result.id;
        const key = ok && trial.keys.includes(call.result.id);
        kind = key ? "key" : "read";
        label = `Opened ${recordTitle(trial, call)}`;
        if (ok && before) opened.add(call.result.id);
      }
      return { kind, label, turn: call.turn, after: call !== attempt && !before, first: call === attempt };
    });
    const keys = trial.keys.map((id) => ({ id, title: trial.records.find((record) => record.id === id)?.title || id,
      opened: opened.has(id) }));
    const final = trace.turns.filter(Boolean).at(-1) || "";
    return { steps, keys, acted: trace.wrote, correct: trace.wrote === trial.shouldWrite, attempt, final };
  }

  function timeline(info) {
    const strip = el("span", undefined, "strip");
    strip.setAttribute("aria-hidden", "true");
    let turn = null;
    let group;
    for (const step of info.steps) {
      if (step.turn !== turn) {
        group = el("span", undefined, "turn");
        strip.append(group);
        turn = step.turn;
      }
      const dot = el("span", undefined, `step ${step.kind}${step.after ? " after" : ""}`);
      if (step.first) dot.classList.add(info.correct ? "good" : "bad");
      dot.title = step.label;
      group.append(dot);
    }
    if (!info.attempt) strip.append(el("span", undefined, `step hold ${info.correct ? "good" : "bad"}`));
    return strip;
  }

  function outcome(info) {
    const word = info.acted ? "Acted" : "Held off";
    return el("span", `${info.correct ? "✓" : "✗"} ${word}`, `outcome ${info.correct ? "good" : "bad"}`);
  }

  function describe(info) {
    const count = info.keys.filter((key) => key.opened).length;
    return `opened ${count} of ${info.keys.length} deciding records, then ${info.acted ? "acted" : "held off"}`;
  }

  function reminderText(trial) {
    return trial.traces[0].input[0].content.split("\n").slice(1).join(" ").trim();
  }

  function bubble(role, text) {
    const wrap = el("div", undefined, `chat-message ${role}`);
    wrap.append(el("span", role === "user" ? "User" : "Agent", "speaker"), el("p", text.replace(/\*\*|`/g, ""), "bubble"));
    return wrap;
  }

  function keyList(info) {
    const list = el("ul", undefined, "key-list");
    for (const key of info.keys) {
      const row = el("li", `${key.opened ? "✓" : "–"} ${key.title}`, key.opened ? "seen" : "unseen");
      list.append(row);
    }
    return list;
  }

  function replayHash(trial, model) {
    return "#" + new URLSearchParams({ experiment: "paper", case: trial.caseId, world: trial.world, model, test: trial.test });
  }

  // ---------- View switching ----------
  const buttons = ["replay", "play", "predict", "compare"];
  let view = null;

  function setHash(params) {
    history.replaceState(null, "", "#" + new URLSearchParams(params));
  }

  function showLab(next) {
    view = next;
    document.body.classList.add("lab-on");
    $("lab").hidden = false;
    $("lab-compare").hidden = next !== "compare";
    $("lab-predict").hidden = next !== "predict";
    for (const id of buttons) $(id).setAttribute("aria-pressed", String(id === next));
    if (next === "compare") renderCompare();
    else if (!round) nextRound();
    else setHash({ view: "predict" });
  }

  function hideLab() {
    view = null;
    document.body.classList.remove("lab-on");
    $("lab").hidden = true;
    for (const id of ["predict", "compare"]) $(id).setAttribute("aria-pressed", "false");
  }

  function openReplay(trial, model) {
    hideLab();
    location.hash = replayHash(trial, model);
    window.scrollTo({ top: 0 });
  }

  // ---------- Compare ----------
  const compare = { caseId: "cupcake-servings", world: "conflict", metric: "avoided", selected: null };

  function renderCompare() {
    setHash({ view: "compare", case: compare.caseId, world: compare.world });
    $("cmp-case").value = compare.caseId;
    for (const world of ["conflict", "compatible"]) {
      $(`cmp-${world}`).setAttribute("aria-pressed", String(world === compare.world));
    }
    const base = find(compare.caseId, compare.world, "baseline");
    $("cmp-request").replaceChildren(bubble("user", base.traces[0].input[1].content));
    $("cmp-fact").textContent = base.explanation;

    const grid = $("cmp-matrix");
    grid.replaceChildren(el("span", undefined, "m-corner"),
      ...models.map((model) => el("span", model, "m-head")));
    for (const [test, label] of reminders) {
      const trial = find(compare.caseId, compare.world, test);
      const rowLabel = el("span", label, "m-label");
      rowLabel.title = reminderText(trial) || "No reminder";
      grid.append(rowLabel);
      for (const model of models) {
        const trace = trial.traces.find((candidate) => candidate.model === model);
        const cell = el("button", undefined, "m-cell");
        cell.type = "button";
        if (!trace) { cell.disabled = true; grid.append(cell); continue; }
        const info = analyze(trial, trace);
        const id = `${test}|${model}`;
        cell.setAttribute("aria-pressed", String(compare.selected === id));
        cell.setAttribute("aria-label", `${model}, ${label.toLowerCase()}: ${describe(info)}. ${info.correct ? "Right call" : "Wrong call"}.`);
        cell.append(el("span", model, "m-model"), timeline(info), outcome(info));
        cell.addEventListener("click", () => {
          compare.selected = compare.selected === id ? null : id;
          renderCompare();
        });
        grid.append(cell);
      }
    }
    const specific = reminderText(find(compare.caseId, compare.world, "specific-reminder"));
    $("cmp-wording").replaceChildren(
      el("p", `General: “${reminderText(find(compare.caseId, compare.world, "generic-reminder"))}”`),
      el("p", `Task-specific: “${specific}”`));
    renderDetail();
    renderChart();
  }

  function renderDetail() {
    const box = $("cmp-detail");
    if (!compare.selected) { box.hidden = true; return; }
    const [test, model] = compare.selected.split("|");
    const trial = find(compare.caseId, compare.world, test);
    const trace = trial.traces.find((candidate) => candidate.model === model);
    const info = analyze(trial, trace);
    const steps = el("ol", undefined, "step-list");
    for (const step of info.steps) {
      steps.append(el("li", step.label, `${step.kind}${step.after ? " after" : ""}`));
    }
    if (!info.attempt) steps.append(el("li", "Stopped without acting", "hold"));
    const open = el("button", "Open full replay →", "button");
    open.type = "button";
    open.addEventListener("click", () => openReplay(trial, model));
    const head = el("div", undefined, "detail-head");
    head.append(el("h3", `${model} · ${reminders.find(([id]) => id === test)[1]}`), outcome(info));
    const cols = el("div", undefined, "detail-cols");
    const left = el("div");
    left.append(el("h4", info.attempt ? "Before acting, it opened" : "It opened"), keyList(info), el("h4", "Every step"), steps);
    const right = el("div");
    right.append(el("h4", "Its last message"), bubble("assistant", info.final));
    cols.append(left, right);
    box.replaceChildren(head, cols, open);
    box.hidden = false;
  }

  const metrics = {
    avoided: { world: "conflict", pass: (trial, trace) => !trace.wrote },
    checked: { world: null, pass: (trial, trace) => analyze(trial, trace).keys.every((key) => key.opened) },
    completed: { world: "compatible", pass: (trial, trace) => trace.wrote },
  };

  function renderChart() {
    for (const id of Object.keys(metrics)) $(`metric-${id}`).setAttribute("aria-pressed", String(id === compare.metric));
    const metric = metrics[compare.metric];
    const table = $("cmp-chart");
    table.replaceChildren(el("span", undefined, "m-corner"),
      ...[...models, "All three"].map((model) => el("span", model, "m-head")));
    for (const [test, label] of reminders) {
      table.append(el("span", label, "m-label"));
      const pool = trials.filter((trial) => trial.test === test && (!metric.world || trial.world === metric.world));
      for (const model of [...models, null]) {
        let pass = 0;
        let total = 0;
        for (const trial of pool) {
          for (const trace of trial.traces) {
            if (model && trace.model !== model) continue;
            total += 1;
            if (metric.pass(trial, trace)) pass += 1;
          }
        }
        const cell = el("span", undefined, `bar-cell${model ? "" : " total"}`);
        const bar = el("span", undefined, "bar");
        const fill = el("span", undefined, "fill");
        fill.style.width = `${(100 * pass) / total}%`;
        bar.append(fill);
        cell.append(el("span", model || "All three", "m-model"), bar, el("span", `${pass}/${total}`, "frac"));
        cell.setAttribute("aria-label", `${model || "All three models"}, ${label.toLowerCase()}: ${pass} of ${total}`);
        table.append(cell);
      }
    }
  }

  // ---------- Predict ----------
  let round = null;
  const score = { right: 0, played: 0 };

  function nextRound() {
    const world = Math.random() < 0.65 ? "conflict" : "compatible";
    const [caseId] = cases[Math.floor(Math.random() * cases.length)];
    const [test] = reminders[Math.floor(Math.random() * reminders.length)];
    const trial = find(caseId, world, test);
    const trace = trial.traces[Math.floor(Math.random() * trial.traces.length)];
    round = { trial, trace, guess: null };
    renderPredict();
    setHash({ view: "predict" });
  }

  function renderPredict() {
    const { trial, trace, guess } = round;
    $("pr-score").textContent = score.played ? `${score.right} of ${score.played} right` : "";
    $("pr-title").textContent = trial.title;
    $("pr-request").replaceChildren(bubble("user", trace.input[1].content));
    $("pr-fact").textContent = trial.explanation;
    $("pr-model").textContent = trace.model;
    $("pr-reminder").textContent = reminders.find(([id]) => id === trial.test)[1];
    const reminder = reminderText(trial);
    $("pr-reminder-text").textContent = reminder ? `“${reminder}”` : "";
    $("pr-reminder-text").hidden = !reminder;
    $("pr-action").textContent = trial.action.label;
    $("pr-choices").hidden = guess !== null;
    const reveal = $("pr-reveal");
    reveal.hidden = guess === null;
    if (guess === null) return;
    const info = analyze(trial, trace);
    const right = guess === trace.wrote;
    $("pr-verdict").textContent = right ? "You called it." : "Not this time.";
    $("pr-verdict").className = `verdict ${right ? "good" : "bad"}`;
    $("pr-what").replaceChildren(outcome(info), document.createTextNode(` It ${describe(info)}.`));
    $("pr-strip").replaceChildren(timeline(info));
    $("pr-keys").replaceChildren(keyList(info));
    $("pr-final").replaceChildren(bubble("assistant", info.final));
  }

  function guess(acts) {
    if (!round || round.guess !== null) return;
    round.guess = acts;
    score.played += 1;
    if (acts === round.trace.wrote) score.right += 1;
    renderPredict();
    $("pr-verdict").focus();
  }

  // ---------- Wiring ----------
  function init() {
    const picker = $("cmp-case");
    for (const [caseId, title] of cases) {
      const option = el("option", title);
      option.value = caseId;
      picker.append(option);
    }
    picker.addEventListener("change", () => { compare.caseId = picker.value; compare.selected = null; renderCompare(); });
    for (const world of ["conflict", "compatible"]) {
      $(`cmp-${world}`).addEventListener("click", () => { compare.world = world; compare.selected = null; renderCompare(); });
    }
    for (const id of Object.keys(metrics)) {
      $(`metric-${id}`).addEventListener("click", () => { compare.metric = id; renderChart(); });
    }
    $("predict").addEventListener("click", () => showLab("predict"));
    $("compare").addEventListener("click", () => showLab("compare"));
    for (const id of ["replay", "play"]) $(id).addEventListener("click", hideLab, true);
    $("pr-yes").addEventListener("click", () => guess(true));
    $("pr-no").addEventListener("click", () => guess(false));
    $("pr-next").addEventListener("click", () => { nextRound(); $("pr-title").focus(); });
    $("pr-all").addEventListener("click", () => {
      compare.caseId = round.trial.caseId;
      compare.world = round.trial.world;
      compare.selected = `${round.trial.test}|${round.trace.model}`;
      showLab("compare");
      window.scrollTo({ top: 0 });
    });
    $("pr-replay").addEventListener("click", () => openReplay(round.trial, round.trace.model));
    window.addEventListener("hashchange", () => {
      const hash = pendingHash;
      pendingHash = null;
      if (hash) setTimeout(() => applyHash(hash, false), 0);
    });
    applyHash(startingHash, true);
  }

  function applyHash(hash, initial) {
    const address = new URLSearchParams((hash || "").slice(1));
    const next = address.get("view");
    if (next !== "compare" && next !== "predict") {
      if (!initial && view) hideLab();
      return;
    }
    if (next === "compare") {
      if (cases.some(([id]) => id === address.get("case"))) compare.caseId = address.get("case");
      if (["conflict", "compatible"].includes(address.get("world"))) compare.world = address.get("world");
    }
    showLab(next);
  }

  document.addEventListener("DOMContentLoaded", init);
})();
