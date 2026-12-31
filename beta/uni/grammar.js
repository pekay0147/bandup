// Grammar practice. site/data/grammar-quiz.json is made from content/grammar.xlsx by grammar_sheet.py. In each unit's q
// s has ___ and o lists four choices, the first one right.
// "(...)" as an answer means that nothing goes there. w is the reason and e an example for speaking.
let GRAMMAR = null, grammarLoading = null;
let GRQ = null;                       // {unit, set, steps:[{stage, x}], at, right, state}
const grammarKey = () => `bandup-grammarq-${slug}`;
// {question id: 1 right, 0 wrong}, by the latest answer.
const grammarDone = () => store.get(grammarKey(), {});
// The notes hold three kinds: "prep-1" a choice, "prep.a3.1" the second blank of the fourth answer, "prep.m5" the sixth sentence.
function grammarFind(id) {
  const [, name, kind, at, blank] = /^([a-z]+)\.([am])(\d+)(?:\.(\d))?$/.exec(id) || [];
  if (!name) {
    const unit = GRAMMAR.find(u => u.q.some(q => q.id === id));
    return unit && {unit, stage:0, x:unit.q.find(q => q.id === id)};
  }
  const unit = GRAMMAR.find(u => u.id === name), x = unit?.[kind === "a" ? "ans" : "make"][at];
  if (!x) return null;
  return kind === "a" ? {unit, stage:1, ask:x.q, x:grammarBlank(x, +blank)} : {unit, stage:2, x};
}
const grammarParts = x => x.a.split(/[{}]/).map((text, i) => i % 2 ? (([bad, good, other, why]) => ({bad, good, why, all:[good, ...other.split(",")]}))(text.split("|")) : text);
// Only the sentence that holds one mistake of the answer, as a question with four choices.
function grammarBlank(x, n) {
  const parts = grammarParts(x), part = parts[n * 2 + 1];
  const text = parts.map((p, i) => !(i % 2) ? p : i === n * 2 + 1 ? "___" : p.good).join("");
  return {s:text.split(/(?<=[.!?])\s+/).find(s => s.includes("___")), o:[part.good, part.bad, ...part.all.slice(1)], w:part.why};
}
const grammarAnswer = q => q.o[0];
const grammarNone = s => s.startsWith("(");
function loadGrammar() {
  if (!grammarLoading) grammarLoading = fetch("data/grammar-quiz.json", {cache:"no-cache"}).then(r => {
    if (!r.ok) throw Error("http " + r.status);
    return r.json();
  }).then(units => { GRAMMAR = units; }).catch(() => { grammarLoading = null; return "failed"; })
    .then(state => { if (["gparse", "cards"].includes(view.tab)) { view.failed = state === "failed"; render(); } });
}
// A set is four questions, one Part 1 answer to correct and two sentences to build.
// Each list of a unit holds them in the order of its sets.
const GRAMMAR_STAGES = ["고르기", "답변 고치기", "문장 만들기"];
const grammarSetKey = () => `bandup-grammarset-${slug}`;
// {"unit:set": date finished}
const grammarSets = () => store.get(grammarSetKey(), {});
const grammarSize = unit => unit.ans.length;
const grammarLeft = unit => { const done = grammarSets(); return unit.ans.map((x, i) => i).filter(i => !done[`${unit.id}:${i}`]); };
const grammarCount = unit => grammarSize(unit) - grammarLeft(unit).length;
function grammarSteps(unit, set) {
  return [["q", 4], ["ans", 1], ["make", 2]].flatMap(([key, n], stage) => unit[key].slice(set * n, set * n + n).map((x, i) => ({stage, x, id:stage ? `${unit.id}.${stage > 1 ? "m" : "a"}${set * n + i}` : x.id})));
}
function startGrammar(unit, set) {
  if (set == null) {
    const left = grammarLeft(unit);
    set = left.length ? left[0] : Math.floor(Math.random() * grammarSize(unit));
  }
  GRQ = {unit, set, steps:grammarSteps(unit, set), at:0, right:0, noted:0, state:{}};
  go("gparse", {quiz:true});
}
function renderGrammar(app) {
  if (!D.gparse) return go("home");
  if (view.quiz) return renderGrammarQuiz(app);
  if (view.unit) return renderGrammarUnit(app);
  pageHead(app, "문법");
  renderParser(app);
  app.append(el("h2", "gq-head", "문법 공부하기"));
  if (!GRAMMAR) return noteWait(app, loadGrammar);
  const list = el("div", "gq-units");
  for (const unit of GRAMMAR) {
    const n = grammarCount(unit), size = grammarSize(unit), row = homeButton("gq-unit", null, () => openGrammar(unit));
    row.append(grammarTile(unit), grammarName(unit.name, unit.about), el("span", n === size ? "gq-count full" : "gq-count", n === size ? "다 했어요" : n ? `${n} / ${size}` : ""), homeIcon("next"));
    list.append(row);
  }
  app.append(list);
}
const openGrammar = unit => go("gparse", {unit:unit.id});
// The same six colours as the list on the home page.
const GRAMMAR_TONES = ["mock", "reading", "listening", "words", "vocab", "bm"];
function grammarTile(unit) {
  const tile = el("span", "bu-icon gq-tile bu-" + GRAMMAR_TONES[unit.tone], unit.sign);
  tile.lang = "en";
  tile.setAttribute("aria-hidden", "true");
  return tile;
}
function grammarName(name, small) {
  const box = el("span", "gq-name");
  box.append(el("b", null, name), el("small", null, small));
  return box;
}
// One unit: the rules to read first, then its sets.
function renderGrammarUnit(app) {
  if (!GRAMMAR) return noteWait(app, loadGrammar);
  const unit = GRAMMAR.find(u => u.id === view.unit);
  if (!unit) return go("gparse");
  const size = grammarSize(unit), left = grammarLeft(unit), head = el("header", "gq-top-unit"), points = el("div", "gq-points");
  app.append(homeButton("back", "‹ 문법", () => go("gparse")));
  const name = grammarName(unit.name, `${size - left.length} / ${size} 세트`);
  name.firstChild.setAttribute("role", "heading");
  name.firstChild.setAttribute("aria-level", "1");
  head.append(grammarTile(unit), name);
  app.append(head, el("h2", "gq-sub", "먼저 읽어 보세요"));
  for (const point of unit.p.slice(0, view.all ? undefined : GRAMMAR_FIRST)) {
    const box = el("section"), text = el("p", "gq-eg");
    text.lang = "en";
    point.e.forEach((x, i) => text.append(i ? " · " : "", el("span", null, x)));
    box.append(el("b", null, point.t), el("p", null, point.r), text);
    points.append(box);
  }
  app.append(points);
  if (unit.p.length > GRAMMAR_FIRST) app.append(homeButton("btn", view.all ? "접기" : `${unit.p.length - GRAMMAR_FIRST}개 더 보기`, () => { view.all = !view.all; render(); }));
  const sets = el("div", "gq-sets");
  for (let i = 0; i < size; i++) {
    const done = !left.includes(i), b = homeButton(done ? "done" : i === left[0] ? "next" : "", done ? null : String(i + 1), () => startGrammar(unit, i));
    if (done) b.append(dailyCheck());
    b.setAttribute("aria-label", `${i + 1}세트${done ? " 다시 풀기, 끝냄" : ""}`);
    sets.append(b);
  }
  app.append(el("h2", "gq-sub", "문제 풀기"), sets, homeButton("btn primary", left.length ? `${left[0] + 1}세트 풀기` : "아무 세트나 다시 풀기", () => startGrammar(unit)));
}
const GRAMMAR_FIRST = 4;
function renderGrammarQuiz(app) {
  if (!GRQ) { view = {tab:"gparse"}; return render(); }
  const {unit, set, steps, at, state} = GRQ, step = steps[at], stages = [...new Set(steps.map(x => x.stage))], now = step ? stages.indexOf(step.stage) : stages.length;
  const top = el("div", "gq-top"), bar = el("div", "gq-seg");
  for (const [i, stage] of stages.entries()) {
    const all = steps.filter(x => x.stage === stage).length, done = steps.filter((x, k) => x.stage === stage && k < at).length, part = el("i");
    part.style.setProperty("--n", done / all * 100 + "%");
    bar.append(part);
  }
  top.append(homeButton("back", "‹ " + unit.name, () => openGrammar(unit)), bar);
  app.append(top);
  const next = () => {
    GRQ.at++;
    GRQ.state = {};
    if (GRQ.at === steps.length) {
      store.set(grammarSetKey(), {...grammarSets(), [`${unit.id}:${set}`]:today()});
      touchDay();
    }
    render();
    window.scrollTo(0, 0);
  };
  if (!step) {
    const n = grammarCount(unit), box = el("section", "gq-card"), picks = steps.filter(x => !x.stage).length;
    box.append(el("b", "gq-say", !grammarLeft(unit).length ? `${unit.name}, 다 끝냈어요` : `${unit.name} ${n}세트 끝냈어요`), el("p", null, `고르기 ${picks}문제 중 ${GRQ.right}개 맞았어요.` + (GRQ.noted ? ` 이번 세트에서 틀린 ${GRQ.noted}개는 오답 노트에 넣었어요.` : "")));
    const after = grammarLeft(unit).length ? unit : GRAMMAR.find(u => grammarLeft(u).length);
    app.append(box);
    if (after) app.append(homeButton("btn primary", after === unit ? "다음 세트 풀기" : `${after.name} 시작하기`, () => startGrammar(after)));
    app.append(homeButton("btn", `${unit.name} 설명 다시 보기`, () => openGrammar(unit)), homeButton("btn", "다른 문법 보기", () => go("gparse")));
    return;
  }
  app.append(el("p", "gq-stage", (stages.length > 1 ? `${now + 1}단계 · ` : "") + GRAMMAR_STAGES[step.stage]));
  if (step.stage === 0) {
    grammarQuestion(app, step.x, state, (picked, right) => {
      store.set(grammarKey(), {...grammarDone(), [step.x.id]:right ? 1 : 0});
      if (right) GRQ.right++;
      else grammarNoted(step.id, picked);
      state.picked = picked;
      render();
    });
    if (state.picked != null) app.append(homeButton("btn primary", "다음", next));
  } else {
    state.onDone ||= done => { if (done === "shown") grammarNoted(step.id, ""); };
    [, grammarAnswerStep, grammarMakeStep][step.stage](app, step, state, next);
  }
}
function grammarNoted(id, mine) {
  wrongAdd("g:" + id, mine);
  GRQ.noted++;
}
// A Part 1 answer with three mistakes: {shown|right|other,other|reason}. Tap a mistake, then choose the right words.
function grammarAnswerStep(app, {x, id}, state, next) {
  const parts = grammarParts(x);
  const wrong = parts.map((p, i) => i).filter(i => i % 2), found = state.found ||= {}, left = wrong.filter(i => !(i in found));
  const ask = el("p", "gq-ask", x.q), box = el("p", "gq-answer"), panel = el("section", "gq-card");
  ask.lang = box.lang = "en";
  const open = i => { state.open = i; state.order = i == null ? null : vqShuffle(parts[i].all); state.miss = i == null; state.last = null; render(); };
  const words = (text, act, on) => text.split(/(\s+)/).forEach(w => {
    if (!w) return;
    // A full stop stays on the line of the word before it.
    if (/^[.,?!]+$/.test(w) && box.lastChild?.tagName === "BUTTON") {
      const pair = el("span", "gq-pair"), word = box.lastChild;
      word.replaceWith(pair);
      return pair.append(word, w);
    }
    if (/^\s+$/.test(w)) return box.append(" ");
    const b = homeButton(on ? "on" : "", w, act);
    b.disabled = !left.length;
    box.append(b);
  });
  parts.forEach((p, i) => {
    if (!(i % 2)) return words(p, () => open(null));
    if (i in found) return box.append(el("ins", null, p.good));
    words(p.bad, () => open(i), state.open === i);
  });
  app.append(el("h2", "gq-title", left.length ? "틀린 곳 3개를 찾아 고치세요" : "이제 완벽한 답변이에요"), ask, box);
  panel.setAttribute("role", "status");
  if (state.open != null) {
    const options = el("div", "gq-options");
    options.lang = "en";
    for (const option of state.order) options.append(homeButton("", option, () => {
      found[state.open] = option === parts[state.open].good;
      if (!found[state.open]) grammarNoted(`${id}.${(state.open - 1) / 2}`, option);
      Object.assign(state, {last:state.open, open:null});
      render();
    }));
    panel.append(el("small", null, "어떻게 고칠까요?"), options);
  } else if (state.last != null) panel.append(el("b", null, (found[state.last] ? "맞았어요 · " : "정답은 ") + parts[state.last].good), el("p", null, parts[state.last].why));
  else panel.append(el("p", null, state.miss ? "그 단어는 맞아요. 다른 곳을 눌러 보세요." : "틀린 단어를 누르면 고칠 수 있어요."));
  app.append(panel);
  if (!left.length) app.append(homeButton("btn primary", "다음", next));
  else if (state.open == null) app.append(homeButton("btn", `모르겠어요 · ${wrong.length - left.length} / ${wrong.length} 찾음`, () => open(left[0])));
}
const grammarSentence = s => s[0].toUpperCase() + s.slice(1) + ".";
// A sentence from its Korean meaning, out of its own words and one that does not belong.
function grammarMakeStep(app, {x}, state, next) {
  const words = [...x.en.split(" "), x.x], put = state.put ||= [], order = state.order ||= vqShuffle(words.map((w, i) => i));
  app.append(el("h2", "gq-title", x.ko));
  if (state.done) {
    const box = el("section", "gq-card"), line = el("p", "gq-line", grammarSentence(state.done === "right" ? put.map(i => words[i]).join(" ") : x.en));
    line.lang = "en";
    box.append(el("b", "gq-say", state.done === "right" ? "맞았어요" : "정답은 이거예요"), line, grammarHear(grammarSentence(x.en)));
    app.append(box);
    if (next) app.append(homeButton("btn primary", "다음", next));
    return;
  }
  const line = el("div", "gq-line-up"), bank = el("div", "gq-words");
  line.lang = bank.lang = "en";
  for (const i of put) line.append(homeButton("", words[i], () => { put.splice(put.indexOf(i), 1); state.note = ""; render(); }));
  if (!put.length) line.append(el("p", null, "아래 단어를 순서대로 누르세요."));
  for (const i of order) {
    const b = homeButton("", words[i], () => { put.push(i); state.note = ""; render(); });
    if (put.includes(i)) { b.disabled = true; b.className = "used"; }
    bank.append(b);
  }
  const note = el("p", "gq-note", state.note || "안 쓰는 단어가 하나 섞여 있어요.");
  note.setAttribute("role", "status");
  const check = homeButton("btn primary", "확인", () => {
    const mine = put.map(i => words[i]).join(" ");
    if (mine === x.en || (x.alt || []).includes(mine)) state.done = "right";
    else if (state.tried) state.done = "shown";
    else { state.tried = true; state.note = "아직 아니에요. 한 번만 더 해 보세요."; }
    if (state.done) state.onDone?.(state.done);
    render();
  });
  check.disabled = !put.length;
  app.append(line, bank, note, check);
}
function grammarHear(text) {
  const b = homeButton("gq-hear", "▶ 발음 듣기", () => hearToggle(b, "▶ 발음 듣기", () => { const before = spAudio; speak(text); return spAudio !== before ? spAudio : null; }));
  return b;
}
// The corrected sentence, with the part that matters marked.
function grammarFull(q) {
  const p = el("p", "gq-line"), fix = grammarAnswer(q), [before, after] = q.s.split("___");
  p.lang = "en";
  if (grammarNone(fix)) p.append(before.trimEnd() + (/^[.?,]/.test(after) ? "" : " ") + after.trimStart());
  else p.append(before, el("mark", null, fix), after);
  return p;
}
// One question. `state.picked` is the answer already given; `brief` leaves the example out, as in the notes.
function grammarQuestion(app, q, state, answered, brief) {
  const box = el("section", "gq-card"), answer = grammarAnswer(q);
  app.append(box);
  if (state.picked != null) {
    const right = state.picked === answer, say = grammarNone(answer) ? "아무것도 안 넣어요" : answer;
    const head = el("b", "gq-say", (right ? "맞았어요 · " : "정답은 ") + say);
    head.setAttribute("role", "status");
    box.append(head, grammarFull(q));
    if (brief) return box.append(el("p", "gq-why", q.w));
    const example = el("div", "gq-ex"), text = el("p", null, q.e);
    text.lang = "en";
    example.append(el("small", null, "스피킹에서 이렇게 써요"), text);
    box.append(el("p", null, q.w), example);
    return;
  }
  const holder = el("div", "gq-options"), line = el("p", "gq-line"), [before, after] = q.s.split("___");
  holder.lang = line.lang = "en";
  line.append(before, el("u", null, " "), after);
  box.append(el("small", null, "표시된 자리에 알맞은 것을 고르세요"), line);
  state.order ||= vqShuffle(q.o);
  for (const option of state.order) holder.append(homeButton("", option, () => answered(option, option === answer)));
  box.append(holder);
}
