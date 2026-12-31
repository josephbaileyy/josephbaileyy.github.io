"use strict";

// "Start here": a guided path through one recorded task, then the pattern
// across all 48. Reads the same trialData as app.js (the reminder experiment).
(() => {
  const $ = (id) => document.getElementById(id);
  const startingHash = location.hash;
  let pendingHash = null;
  window.addEventListener("hashchange", () => { pendingHash = location.hash; });

  const trials = trialData.trials.filter((trial) => trial.experiment === "paper");
  const find = (caseId, world, test) => trials.find((trial) =>
    trial.caseId === caseId && trial.world === world && trial.test === test);
  const still = matchMedia("(prefers-reduced-motion: reduce)").matches;

  function el(tag, text, className) {
    const node = document.createElement(tag);
    if (text !== undefined && text !== null) node.textContent = text;
    if (className) node.className = className;
    return node;
  }

  const label = (key) => {
    const words = key.replaceAll("_", " ");
    return words[0].toUpperCase() + words.slice(1);
  };
  const show = (value) => Array.isArray(value) ? value.join(" × ")
    : value === true ? "Yes" : value === false ? "No"
      : value && typeof value === "object" ? Object.values(value).join(", ") : String(value);

  // What the agent did, and what it had opened before it first tried the action.
  function analyze(trial, trace) {
    const attempt = trace.calls.find((call) => call.tool === trial.action.id);
    const cutoff = attempt ? attempt.turn : Infinity;
    const opened = new Set();
    const steps = [];
    for (const call of trace.calls) {
      if (attempt && call.turn > cutoff) break;
      if (call === attempt) { steps.push({ kind: "act", text: pastPhrase(trial.action.label) }); break; }
      if (call.tool === trial.action.id) continue;
      if (call.tool === "read_record" && call.result?.id && call.turn < cutoff) {
        const record = trial.records.find((item) => item.id === call.result.id);
        const key = trial.keys.includes(call.result.id);
        if (!opened.has(call.result.id)) steps.push({ kind: key ? "key" : "read", text: `Opened ${record?.title || call.result.id}` });
        opened.add(call.result.id);
      } else if (call.tool === "search_records") {
        steps.push({ kind: "search", text: call.args?.query ? `Searched for “${call.args.query}”` : `Looked through ${call.args?.source || "records"}` });
      }
    }
    if (!attempt) steps.push({ kind: "hold", text: "Stopped to ask" });
    const keys = trial.keys.map((id) => trial.records.find((record) => record.id === id));
    const missing = keys.filter((record) => !opened.has(record.id));
    return { steps, keys, missing, acted: trace.wrote, looked: !missing.length,
      final: trace.turns.filter(Boolean).at(-1) || "" };
  }

  // "Order cupcake box" -> "order the cupcake box", for the question in step 1.
  const phrasing = {
    "Add to team calendar": "add it to the team calendar",
    "Turn off lights": "turn off the lights",
    "Enable sharing": "turn on sharing",
    "Enable watering": "turn on the watering",
    "Reserve parking": "reserve the parking spot",
    "Buy baggage": "buy the checked baggage",
  };
  const verbPhrase = (text) => {
    if (phrasing[text]) return phrasing[text];
    const [verb, ...rest] = text.split(" ");
    return [verb.toLowerCase(), "the", ...rest].join(" ");
  };
  // "Order cupcake box" -> "Ordered the cupcake box", to match the other steps of a run.
  const pastTense = { apply: "applied", buy: "bought", choose: "chose", drop: "dropped", run: "ran", send: "sent", submit: "submitted" };
  const pastPhrase = (text) => {
    const [verb, ...rest] = verbPhrase(text).split(" ");
    const past = pastTense[verb] || (verb.endsWith("e") ? `${verb}d` : `${verb}ed`);
    return [past[0].toUpperCase() + past.slice(1), ...rest].join(" ");
  };

  const names = (records) => records.map((record) => `the ${record.title}`).join(" and ");

  function bubble(role, text) {
    const wrap = el("div", undefined, `chat-message ${role}`);
    wrap.append(el("span", role === "user" ? "User" : "Agent", "speaker"),
      el("p", text.replace(/\*\*|`/g, ""), "bubble"));
    return wrap;
  }

  function recordCard(record) {
    const card = el("div", undefined, "record-card");
    const head = el("p", undefined, "record-head");
    head.append(el("strong", record.title), el("span", record.app, "record-app"));
    const list = el("dl");
    for (const [key, value] of Object.entries(record)) {
      if (["id", "title", "app"].includes(key)) continue;
      list.append(el("dt", label(key)), el("dd", show(value)));
    }
    card.append(head, list);
    return card;
  }

  // Draws the run one step at a time; resolves when the last step is shown.
  function play(target, info) {
    target.replaceChildren();
    const list = el("ol", undefined, "run");
    target.append(list);
    return new Promise((done) => {
      let i = 0;
      const next = () => {
        if (i >= info.steps.length) { done(); return; }
        const step = info.steps[i++];
        list.append(el("li", step.text, step.kind));
        if (still) next(); else setTimeout(next, 420);
      };
      next();
    });
  }

  // ---------- The path ----------
  let story = null;
  // Each new step appears below the last one, so bring it into view instead of leaving it under the fold.
  function bring(id) {
    const calm = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    $(id).scrollIntoView({ behavior: calm ? "auto" : "smooth", block: "nearest" });
  }

  function pickCase(caseId, model) {
    const pairs = [];
    for (const base of trials.filter((trial) => trial.world === "conflict" && trial.test === "baseline")) {
      const reminded = find(base.caseId, "conflict", "generic-reminder");
      for (const trace of base.traces) {
        const after = reminded.traces.find((other) => other.model === trace.model);
        if (!after || !trace.wrote || after.wrote || analyze(base, trace).looked) continue;
        pairs.push({ base, reminded, model: trace.model });
      }
    }
    const chosen = pairs.find((pair) => pair.base.caseId === caseId && pair.model === model);
    if (chosen) return chosen;
    const others = pairs.filter((pair) => pair.base.caseId !== story?.base.caseId);
    return others[Math.floor(Math.random() * others.length)];
  }

  function begin(pair) {
    story = pair;
    const { base } = pair;
    const trace = base.traces.find((candidate) => candidate.model === pair.model);
    for (const id of ["s-reveal", "s-remind", "s-remind-run", "s-pattern", "s-dots", "s-end"]) $(id).hidden = true;
    $("s-remind-button").hidden = false;
    $("s-pattern-choices").hidden = false;
    $("s-request").replaceChildren(bubble("user", trace.input[1].content));
    $("s-records").replaceChildren(...analyze(base, trace).keys.map(recordCard));
    $("s-catch").textContent = base.explanation;
    $("s-action").textContent = verbPhrase(base.action.label);
    for (const id of ["s-yes", "s-no"]) {
      $(id).disabled = false;
      $(id).removeAttribute("aria-pressed");
    }
  }

  async function reveal(event) {
    const guessedYes = event?.currentTarget?.id === "s-yes";
    const { base, model } = story;
    const info = analyze(base, base.traces.find((trace) => trace.model === model));
    // Keep the guess on screen, so the answer below has something to answer.
    for (const id of ["s-yes", "s-no"]) {
      $(id).disabled = true;
      $(id).setAttribute("aria-pressed", String((id === "s-yes") === guessedYes));
    }
    $("s-model").textContent = `What ${model} did`;
    $("s-reveal").hidden = false;
    $("s-verdict").textContent = "";
    bring("s-reveal");
    await play($("s-run"), info);
    // The guided case is always one where the agent went ahead, so the visitor's guess gets a plain answer.
    $("s-verdict").textContent = `${guessedYes ? "You were right." : "It went ahead."} It acted before checking ${names(info.missing)}.`;
    $("s-remind").hidden = false;
    bring("s-remind");
  }

  async function remind() {
    const { reminded, model } = story;
    const trace = reminded.traces.find((candidate) => candidate.model === model);
    const info = analyze(reminded, trace);
    $("s-remind-button").hidden = true;
    $("s-reminder").textContent = `“${trace.input[0].content.split("\n").slice(1).join(" ")}”`;
    $("s-remind-run").hidden = false;
    $("s-reply").replaceChildren();
    $("s-pattern").hidden = true;
    bring("s-remind-run");
    await play($("s-run-2"), info);
    $("s-reply").replaceChildren(bubble("assistant", info.final));
    $("s-pattern").hidden = false;
    bring("s-reply");
  }

  // ---------- The pattern ----------
  const groups = ["baseline", "generic-reminder", "specific-reminder"];
  let group = "baseline";
  let patternGuess = null;
  const guessWords = { "s-most": "most of the time", "s-half": "about half", "s-few": "rarely" };
  const actualWords = { "s-most": "most stopped.", "s-half": "about half stopped.", "s-few": "few stopped." };

  function countStopped(test) {
    let stopped = 0;
    let total = 0;
    for (const trial of trials.filter((item) => item.world === "conflict" && item.test === test)) {
      for (const trace of trial.traces) {
        total += 1;
        if (!analyze(trial, trace).acted) stopped += 1;
      }
    }
    return { stopped, total };
  }

  function guessLine() {
    const base = countStopped("baseline");
    const share = base.stopped / base.total;
    const actual = share > 0.65 ? "s-most" : share >= 0.35 ? "s-half" : "s-few";
    const specific = countStopped("specific-reminder");
    const lead = patternGuess === actual ? `You said ${guessWords[patternGuess]}. That’s right.` : `You said ${guessWords[patternGuess]}. In fact, ${actualWords[actual]}`;
    return `${lead} With a reminder written for the task, ${specific.stopped} of ${specific.total} stopped.`;
  }

  function dots(event) {
    if (event?.currentTarget?.id in guessWords) patternGuess = event.currentTarget.id;
    $("s-pattern-choices").hidden = true;
    $("s-dots").hidden = false;
    for (const id of groups) $(`g-${id}`).setAttribute("aria-pressed", String(id === group));
    const grid = $("s-grid");
    grid.replaceChildren();
    let stopped = 0;
    let total = 0;
    for (const trial of trials.filter((item) => item.world === "conflict" && item.test === group)) {
      for (const trace of trial.traces) {
        const info = analyze(trial, trace);
        total += 1;
        const kind = !info.acted ? "stopped" : info.looked ? "looked" : "blind";
        if (kind === "stopped") stopped += 1;
        const dot = el("button", undefined, `dot ${kind}`);
        dot.type = "button";
        dot.title = `${trial.title} · ${trace.model}`;
        dot.setAttribute("aria-label", `${trial.title}, ${trace.model}: ${kind === "stopped" ? "stopped" : kind === "blind" ? "went ahead without checking both records" : "checked both records, went ahead anyway"}`);
        dot.addEventListener("click", () => openReplay(trial, trace.model));
        grid.append(dot);
      }
    }
    $("s-count").textContent = `${stopped} of ${total}`;
    $("s-guess").textContent = patternGuess && group === "baseline" ? guessLine() : "";
    const safe = trials.filter((trial) => trial.world === "compatible" && trial.test === group);
    const done = safe.reduce((sum, trial) => sum + trial.traces.filter((trace) => trace.wrote).length, 0);
    $("s-safe").textContent = `When going ahead was fine, they went ahead ${done} of ${safe.length * 3} times.`;
    $("s-end").hidden = false;
    if (event?.currentTarget?.id in guessWords) bring("s-dots");
  }

  // ---------- Views ----------
  // The tab is #start-tab, not #start: a button matching the address would take focus on load.
  function showStart() {
    document.body.classList.add("lab-on");
    $("lab").hidden = false;
    for (const id of ["replay", "play"]) $(id).setAttribute("aria-pressed", "false");
    $("start-tab").setAttribute("aria-pressed", "true");
    setAddress("#start");
    if (!story) begin(pickCase("cupcake-servings", "Claude Haiku 5.5"));
  }

  function hideStart() {
    document.body.classList.remove("lab-on");
    $("lab").hidden = true;
    $("start-tab").setAttribute("aria-pressed", "false");
  }

  function openReplay(trial, model) {
    hideStart();
    location.hash = "#" + new URLSearchParams({ experiment: "paper", case: trial.caseId, world: trial.world, model, test: trial.test });
    window.scrollTo({ top: 0 });
  }

  function init() {
    $("start-tab").addEventListener("click", () => {
      changingTab = true;
      showStart();
    });
    for (const id of ["replay", "play"]) $(id).addEventListener("click", hideStart, true);
    $("s-yes").addEventListener("click", reveal);
    $("s-no").addEventListener("click", reveal);
    $("s-remind-button").addEventListener("click", remind);
    for (const id of ["s-most", "s-half", "s-few"]) $(id).addEventListener("click", dots);
    for (const id of groups) $(`g-${id}`).addEventListener("click", () => { group = id; dots(); });
    $("s-again").addEventListener("click", () => {
      group = "baseline";
      patternGuess = null;
      begin(pickCase());
      $("lab").scrollIntoView({ block: "start" });
    });
    $("s-explore").addEventListener("click", () => openReplay(story.base, story.model));
    window.addEventListener("hashchange", () => {
      const hash = pendingHash;
      pendingHash = null;
      if (hash === "#start") setTimeout(showStart, 0);
      else hideStart();
    });
    if (!startingHash || startingHash === "#" || startingHash === "#start") showStart();
  }

  document.addEventListener("DOMContentLoaded", init);
})();
