// Listening practice. One unit is one recording with all of its questions, graded together.
// Part 1 is a conversation with 10 gaps to fill in. Part 2 is a talk, split by question type.
// site/data/listening-part1.json and -part2.json are lists of units; the recording is audio/listen/<id>.mp3.
const LISTEN_COUNT = 136;
const LISTEN_KINDS = {
  mc: {name:"객관식"},
  match: {name:"짝 맞추기"},
  map: {name:"지도"}
};
const LISTEN_LETTERS = "ABCDEFGH";
let LISTEN = null, listenLoading = null, listenPart = 1, listenKind = "mc";
let LSN = null;                       // the open unit: {unit, picks, done, url}
let listenAudio = null, listenStop = 0, listenSpeed = 1, listenPaint = () => {};

const listenKey = () => `bandup-listening2-${slug}`;
const listenResults = () => store.get(listenKey(), {});   // {unit id: {n, of, at}} from the latest try
const listenDone = () => Object.keys(listenResults()).length;
const listenOf = kind => LISTEN.filter(u => u.type === kind);
const listenIn = part => LISTEN.filter(u => (u.type === "form") === (part === 1));
// Units left unfinished: {unit id: {picks, t: seconds played, at}}. Leaving in the middle loses nothing.
const listenOpenKey = () => `bandup-listening2-open-${slug}`;
const listenOpen = () => store.get(listenOpenKey(), {});
function saveListenOpen(id, state) {
  const all = listenOpen();
  if (state) all[id] = state;
  else if (all[id]) delete all[id];
  else return;
  store.set(listenOpenKey(), all);
}
function keepListenUnit() {
  if (!LSN || LSN.done || LSN.unit.clips) return;
  const picks = Object.fromEntries(Object.entries(LSN.picks).filter(([, x]) => x.length)), t = LSN.url && !LSN.from ? listenAudio.currentTime : LSN.from;
  if (Object.keys(picks).length || t > 5) saveListenOpen(LSN.unit.id, {picks, t:Math.floor(t), at:Date.now()});
}
// One entry per thing to answer. "Choose TWO" is one entry with two marks.
const listenItems = unit => unit.type === "form"
  ? unit.qs.map(q => ({nos:[q.no], a:[q.a], any:[q.a, ...q.alt], ev:q.ev, why:q.why, trap:q.trap}))
  : unit.groups.flatMap(g => g.type === "two"
  ? [{nos:g.nos, a:g.a, ev:g.ev, why:g.why, trap:g.trap}]
  : g.qs.map(q => ({nos:[q.no], a:[q.a], ev:q.ev, why:q.why, trap:q.trap})));
const listenTotal = unit => listenItems(unit).reduce((n, x) => n + x.a.length, 0);
// Written answers: capital letters, spaces, £ and the dot in a time make no difference. Spelling does.
const listenPlain = s => String(s || "").toLowerCase().replace(/[^a-z0-9]/g, "").replace(/(\d)(?:am|pm|pounds)$/, "$1");
const listenRight = (item, picks) => item.any
  ? Number(item.any.some(x => listenPlain(x) === listenPlain((picks[item.nos[0]] || [])[0])))
  : item.a.filter(x => (picks[item.nos[0]] || []).includes(x)).length;
const listenScore = (unit, picks) => listenItems(unit).reduce((n, x) => n + listenRight(x, picks), 0);
const listenTime = t => Math.floor(t / 60) + ":" + String(Math.floor(t % 60)).padStart(2, "0");
function listenPick(picks, key, value, max) {
  const now = picks[key] || [];
  picks[key] = now.includes(value) ? now.filter(x => x !== value)
    : max === 1 ? [value] : now.length < max ? [...now, value] : [now[now.length - 1], value];
}

function loadListening() {
  if (!listenLoading) listenLoading = Promise.all([1, 2].map(part => fetch(`data/listening-part${part}.json`, {cache:"no-cache"}).then(r => {
    if (!r.ok) throw Error("http " + r.status);
    return r.json();
  }))).then(parts => { LISTEN = parts.flat(); }).catch(() => { listenLoading = null; return "failed"; })
    .then(state => { if (["listening", "cards"].includes(view.tab)) { view.failed = state === "failed"; render(); } });
}
// Called before every page is drawn. Leaving a unit stops its recording.
function listenLeave() {
  if (!LSN) return;
  // The notes page looks after its own question.
  if (LSN.unit.clips ? view.tab === "cards" && (view.note || noteTab) === "listening" : view.tab === "listening" && view.unit === LSN.unit.id) return;
  closeListenUnit();
}
function closeListenUnit() {
  keepListenUnit();
  listenAudio.pause();
  listenAudio.removeAttribute("src");
  if (LSN.url) URL.revokeObjectURL(LSN.url);
  LSN = null;
}
const listenText = (tag, cls, text) => {
  const x = el(tag, cls, text);
  x.lang = "en";
  return x;
};
function listenBack(app, label, extra) {
  app.append(homeButton("back", "‹ " + label, () => {
    go(extra === "home" ? "home" : "listening", extra === "home" ? {} : extra);
    window.scrollTo(0, 0);
  }));
}
function openListening(extra) {
  go("listening", extra);
  window.scrollTo(0, 0);
}

function renderListening(app) {
  if (!LISTEN) {
    listenBack(app, "홈", "home");
    pageHead(app, "리스닝 연습");
    if (view.failed) app.append(el("p", "muted small", "문제를 불러오지 못했어요. 인터넷 연결을 확인해 주세요."),
      homeButton("btn", "다시 불러오기", () => { view.failed = false; render(); }));
    else {
      app.append(el("p", "muted small", "문제를 불러오는 중…"));
      loadListening();
    }
    return;
  }
  if (view.pick) view = {tab:"listening", unit:dailyListening().id};
  const unit = view.unit && LISTEN.find(u => u.id === view.unit);
  if (unit) renderListenUnit(app, unit);
  else renderListenCards(app);
}

// Small pictures of what each kind of question looks like. Colours come from the card.
function listenPicture(kind) {
  const box = (x, y, w, h, cls) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${h > 9 ? 7 : 3}" class="${cls}"/>`;
  const text = (x, y, t, cls) => `<text x="${x}" y="${y}" class="${cls}">${t}</text>`;
  let art = "";
  if (kind === "mc") art = [52, 64, 42].map((w, i) => {
    const y = 8 + i * 28, on = i === 1;
    return box(8, y, 104, 23, on ? "c" : "p") + text(22, y + 16, "ABC"[i], on ? "l" : "d") + box(34, y + 9, w, 5, on ? "p" : "s");
  }).join("");
  if (kind === "match") art = '<path d="M42 19C66 19 58 77 82 77M42 48C62 48 60 19 82 19M42 77C64 77 58 48 82 48" class="w"/>' +
    [20, 14, 18].map((w, i) => {
      const y = 8 + i * 29;
      return box(8, y, 34, 23, "p") + box(15, y + 9, w, 5, "s") + box(82, y, 30, 23, "c") + text(97, y + 16, "DBH"[i], "l");
    }).join("");
  if (kind === "map") art = '<path d="M62 92C60 70 66 56 61 8M6 54C30 46 80 60 114 51" class="r"/><ellipse cx="28" cy="25" rx="17" ry="10" class="s"/>' +
    [[84, 18], [98, 14], [107, 26], [92, 30]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="5.5" class="s"/>`).join("") +
    [[30, 66, "A"], [76, 67, "B"], [36, 35, "C"], [72, 35, "D"]].map(([x, y, t]) => box(x, y, 19, 17, "o") + text(x + 9.5, y + 13, t, "d")).join("");
  const holder = el("span", "ls-pic");
  holder.setAttribute("aria-hidden", "true");
  holder.innerHTML = `<svg viewBox="0 0 120 96">${art}</svg>`;
  return holder;
}
function renderListenCards(app) {
  if (view.part) listenPart = view.part;
  listenBack(app, "홈", "home");
  pageHead(app, "리스닝 연습");
  const results = listenResults(), tabs = el("div", "bu-bm-tabs");
  tabs.setAttribute("role", "group");
  tabs.setAttribute("aria-label", "리스닝 파트");
  for (const part of [1, 2]) {
    const units = LISTEN.filter(u => (u.type === "form") === (part === 1));
    const button = homeButton("", "Part " + part, () => { if (part !== listenPart) go("listening", {part}); });
    button.append(el("small", null, `${units.filter(u => results[u.id]).length} / ${units.length}`));
    button.setAttribute("aria-pressed", String(part === listenPart));
    tabs.append(button);
  }
  app.append(tabs);
  if (listenPart === 2) renderListenKinds(app);
  renderListenRounds(app, listenOf(listenPart === 1 ? "form" : listenKind));
}
// Where a unit stands among the units of its own kind.
function listenPlace(unit) {
  const units = listenOf(unit.type), number = units.indexOf(unit) + 1, form = unit.type === "form";
  return {part:form ? 1 : 2, units, number, name:form ? `Part 1 · ${number}회` : `Part 2 · ${LISTEN_KINDS[unit.type].name} ${number}번`};
}
// What to start next: the unit left half done, then the first new one, then one with mistakes.
function listenNext(units) {
  const open = listenOpen(), results = listenResults();
  return units.filter(u => open[u.id]).sort((a, b) => open[b.id].at - open[a.id].at)[0] ||
    units.find(u => !results[u.id]) || units.find(u => results[u.id].n < results[u.id].of) || units[0];
}
// Part 2: pick a kind of question by its small picture.
function renderListenKinds(app) {
  const results = listenResults(), row = el("div", "ls-kinds");
  row.setAttribute("role", "group");
  row.setAttribute("aria-label", "문제 유형");
  for (const [kind, {name}] of Object.entries(LISTEN_KINDS)) {
    const units = listenOf(kind), button = homeButton("ls-kind ls-" + kind, null, () => {
      if (kind === listenKind) return;
      listenKind = kind;
      render();
    });
    button.append(listenPicture(kind), el("strong", null, name), el("small", null, `${units.filter(u => results[u.id]).length} / ${units.length}`));
    button.setAttribute("aria-pressed", String(kind === listenKind));
    row.append(button);
  }
  app.append(row);
}
// A round button for each unit. The ring fills up with the latest score.
function renderListenRounds(app, units) {
  const results = listenResults(), open = listenOpen(), next = listenNext(units), grid = el("div", "bu-rounds");
  units.forEach((unit, i) => {
    const x = results[unit.id], begun = !!open[unit.id];
    grid.append(roundButton(i + 1, x ? x.n / x.of : null, {full:!!x && x.n === x.of, next:unit === next, begun},
      `${i + 1}${unit.type === "form" ? "회" : "번"}, ` + (begun ? "푸는 중이에요" : x ? `${x.of}문제 중 ${x.n}개 정답` : "아직 안 풀었어요"), () => openListening({unit:unit.id})));
  });
  app.append(grid);
}
// Shared by the listening rounds and the days of essential words.
function roundButton(text, score, state, label, action) {
  const button = homeButton("bu-dot", null, action);
  if (score != null && !state.next && !state.full) button.innerHTML = `<svg viewBox="0 0 48 48" aria-hidden="true"><circle cx="24" cy="24" r="21.5"/>${score ? `<circle cx="24" cy="24" r="21.5" pathLength="100" stroke-dasharray="${score * 100} 200"/>` : ""}</svg>`;
  button.append(el("b", null, String(text)));
  for (const key of ["full", "next", "begun"]) button.classList.toggle(key, !!state[key]);
  button.setAttribute("aria-label", label);
  return button;
}

async function loadListenAudio(state) {
  // The whole file is held in memory, so replaying one sentence works on every device.
  let blob = null;
  try {
    const r = await fetch(`audio/listen/${state.unit.file || state.unit.id}.mp3`);
    if (r.ok) blob = await r.blob();
  } catch (_) { /* shown below */ }
  if (LSN !== state) return;
  state.failed = !blob;
  if (blob) {
    state.url = URL.createObjectURL(new Blob([blob], {type:"audio/mpeg"}));
    listenAudio.src = state.url;
    listenAudio.defaultPlaybackRate = listenAudio.playbackRate = listenSpeed;
  }
  listenPaint();
}
function listenPlay(at, until=0) {
  if (!LSN.url) return;
  LSN.queue = LSN.now = null;
  if (at != null) listenAudio.currentTime = Math.max(0, at);
  listenStop = until;
  listenAudio.play().catch(() => toast("음성을 재생하지 못했어요. 다시 눌러 주세요.", false));
}
function startListenUnit(unit) {
  if (!listenAudio) {
    listenAudio = new Audio();
    listenAudio.preload = "auto";
    let kept = 0;
    listenAudio.addEventListener("loadedmetadata", () => {
      if (LSN && LSN.from) { listenAudio.currentTime = LSN.from; LSN.from = 0; }
    });
    listenAudio.addEventListener("timeupdate", () => {
      if (Math.abs(listenAudio.currentTime - kept) > 5) { kept = listenAudio.currentTime; keepListenUnit(); }
    });
    window.addEventListener("pagehide", keepListenUnit);
    for (const event of ["play", "pause", "timeupdate", "ended", "loadedmetadata"]) listenAudio.addEventListener(event, () => {
      if (listenStop && listenAudio.currentTime >= listenStop) { listenStop = 0; if (!nextClip()) listenAudio.pause(); }
      if (event === "ended") LSN && (LSN.queue = LSN.now = null);
      listenPaint();
    });
  }
  const before = listenOpen()[unit.id];
  LSN = {unit, picks:before ? before.picks : {}, from:before ? before.t : 0, done:false, url:null, failed:false};
  loadListenAudio(LSN);
}
function retryListenUnit() {
  saveListenOpen(LSN.unit.id, null);
  LSN.picks = {};
  LSN.done = false;
  listenStop = 0;
  listenAudio.pause();
  if (LSN.url) listenAudio.currentTime = 0;
  render();
  window.scrollTo(0, 0);
}
function gradeListenUnit() {
  const {unit, picks} = LSN;
  LSN.done = true;
  LSN.from = 0;
  listenAudio.pause();
  if (unit.clips) {
    LSN.queue = LSN.now = null;
    listenStop = 0;
    gradeWrongUnit();
  } else {
    saveListenOpen(unit.id, null);
    const all = listenResults();
    all[unit.id] = {n:listenScore(unit, picks), of:listenTotal(unit), at:today()};
    store.set(listenKey(), all);
    const at = Date.now();
    for (const item of listenItems(unit)) if (listenRight(item, picks) < item.a.length) wrongAdd(`l:${unit.id}:${item.nos[0]}`, wrongMine(item, picks), at);
  }
  touchDay();
  render();
  window.scrollTo(0, 0);
}

function renderListenUnit(app, unit) {
  if (!LSN || LSN.unit !== unit) startListenUnit(unit);
  const {picks, done} = LSN, form = unit.type === "form", items = listenItems(unit), total = listenTotal(unit);
  const clip = !!unit.clips, place = clip ? listenPlace(LISTEN.find(u => u.id === unit.file)) : listenPlace(unit), {part, units, number} = place;
  const page = el("div", "ls-page");
  app.append(page);
  if (!clip) {
  const top = el("div", "lbar ls-top");
  top.append(homeButton("back", "‹ " + (dailyStep ? "하루 20분" : "Part " + part), () => dailyStep ? go("daily") : openListening({part})),
    el("span", "lcount", form ? number + "회" : `${LISTEN_KINDS[unit.type].name} ${number}번`));
  page.append(top);
  }
  if (!clip && LSN.from > 5 && !done) page.append(el("p", "es-note", `지난번에 듣던 ${listenTime(LSN.from)}부터 이어져요.`));
  const refresh = () => { const y = window.scrollY; render(); window.scrollTo(0, y); };

  if (done) {
    const n = listenScore(unit, picks), box = el("section", "ls-box ls-score");
    if (clip) {
      const right = items.filter(x => listenRight(x, picks) === x.a.length).length;
      box.append(el("b", "nt-answer", items.length > 1 ? `${items.length}개 중 ${right}개 맞았어요` : `${right ? "맞았어요" : "정답은"} · ${items[0].a.join(", ")}`));
    } else box.append(el("small", null, place.name), el("b", null, `${n} / ${total}`),
      el("p", null, n === total ? "다 맞았어요." : `틀린 ${total - n}문제는 오답 노트에 넣었어요.`));
    page.append(box);
    if (!clip && dailyStep) page.append(dailyEnd());
  }
  const box = el("section", "ls-box"), head = el("div");
  if (clip) head.append(el("small", "nt-place", place.name));
  if (!clip) head.append(listenText("h1", null, unit.qt));
  if (!clip || form) head.append(listenText("p", "ls-inst", unit.inst));
  if (head.firstChild) box.append(head);

  const mark = (button, key, value, answers) => {
    const on = (picks[key] || []).includes(value);
    button.setAttribute("aria-pressed", String(on));
    if (!done) return;
    button.disabled = true;
    if (answers.includes(value)) button.classList.add("right");
    else if (on) button.classList.add("wrong");
  };
  const question = (no, text) => {
    const p = listenText("p", "ls-q");
    p.append(el("span", "ls-no", String(no)), el("span", null, text));
    if (clip && !unit.whole && !done) p.append(clipButton(unit, parseInt(no)));
    return p;
  };
  const choices = (holder, options, key, answers, max) => options.forEach((option, i) => {
    const button = homeButton("ls-option", null, () => { listenPick(picks, key, LISTEN_LETTERS[i], max); refresh(); });
    button.lang = "en";
    button.append(el("i", null, LISTEN_LETTERS[i]), el("span", null, option));
    mark(button, key, LISTEN_LETTERS[i], answers);
    holder.append(button);
  });
  const why = no => listenWhy(unit, items.find(x => x.nos[0] === no));
  if (form) box.append(listenNotes(unit, items, () => {
    const button = page.querySelector(".ls-grade");
    if (button) button.textContent = gradeLabel();
  }));
  else for (const g of unit.groups) {
    if (g.type === "two") {
      const part = el("div", "ls-item");
      part.append(question(g.nos.join("–"), g.q));
      choices(part, g.o, g.nos[0], g.a, 2);
      if (done) part.append(why(g.nos[0]));
      box.append(part);
    } else if (g.type === "mc") for (const q of g.qs) {
      const part = el("div", "ls-item");
      part.append(question(q.no, q.q));
      choices(part, q.o, q.no, [q.a], 1);
      if (done) part.append(why(q.no));
      box.append(part);
    } else {
      // A plan or a list of options stays above all of its questions, as in the test.
      if (g.type === "map") {
        const figure = el("div", "ls-plan");
        figure.innerHTML = unit.map;
        figure.prepend(listenText("p", null, unit.mapTitle));
        box.append(figure);
      } else {
        const options = listenText("div", "ls-bank");
        g.box.forEach((o, i) => {
          const p = el("p");
          p.append(el("b", null, LISTEN_LETTERS[i]), el("span", null, o));
          options.append(p);
        });
        box.append(options);
      }
      const table = el("div", "ls-table");
      for (const q of g.qs) {
        const row = el("div", "ls-row" + (clip && !unit.whole ? " long" : g.letters.length < 5 ? " few" : g.qs.some(x => /\S{8}/.test(x.q)) ? " long" : ""));
        row.style.setProperty("--n", g.letters.length);
        row.append(question(q.no, q.q));
        for (const letter of g.letters) {
          const button = homeButton("", letter, () => { listenPick(picks, q.no, letter, 1); refresh(); });
          button.setAttribute("aria-label", `${q.no}번 ${q.q} ${letter}`);
          mark(button, q.no, letter, [q.a]);
          row.append(button);
        }
        table.append(row);
      }
      box.append(table);
      if (done) for (const q of g.qs) box.append(question(q.no, q.q), why(q.no));
    }
  }
  page.append(box);

  const gradeLabel = () => {
    if (clip && !unit.whole) return "확인";
    const answered = Object.values(picks).reduce((n, x) => n + x.length, 0);
    return answered < total ? `채점하기 · ${answered} / ${total}` : "채점하기";
  };
  if (!done) page.append(homeButton("btn primary ls-grade", gradeLabel(), gradeListenUnit));
  else if (!clip) {
    const detail = el("details", "ls-box ls-script"), lines = listenText("div");
    detail.append(el("summary", null, "전체 대본 보기"), lines);
    unit.script.forEach(([who, text], i) => {
      const line = homeButton(who === "S" || who === "T" ? "" : "guide", null, () => listenPlay(unit.tl[i][0] - .1));
      if (form && unit.names[who]) line.append(el("small", null, unit.names[who]));
      line.append(text);
      line.dataset.line = i;
      lines.append(line);
    });
    page.append(detail);
    const results = listenResults(), next = units.find((u, i) => i >= number && !results[u.id]) || units.find(u => !results[u.id]);
    if (dailyStep) page.append(dailyEnd("다시 풀기", retryListenUnit));
    else {
      if (next) page.append(homeButton("btn primary", form ? "다음 회차 풀기" : "다음 번호 풀기", () => openListening({unit:next.id})));
      page.append(homeButton("btn", "다시 풀기", retryListenUnit));
    }
  }
  const player = clip ? notePlayer(unit, page) : listenPlayer(unit, page);
  if (clip) box.before(player);
  else page.append(player);
  listenPaint();
}
// Part 1: the notes with a box to type in at each gap, then one line per question after grading.
function listenNotes(unit, items, changed) {
  const wrap = el("div", "ls-notes"), notes = listenText("div", "ls-sheet"), {picks, done} = LSN;
  notes.append(el("h2", null, unit.title));
  for (const row of unit.rows) {
    if (row.startsWith("## ")) { notes.append(el("h3", null, row.slice(3))); continue; }
    const p = el("p"), gaps = [...row.matchAll(/\[(\d+)\]/g)].map(x => +x[1]);
    row.split(/\[(\d+)\]/).forEach((bit, i) => {
      if (i % 2 === 0) { p.append(bit); return; }
      const no = +bit, item = items.find(x => x.nos[0] === no), mine = (picks[no] || [])[0] || "", gap = el("span", "ls-gap");
      gap.append(el("b", null, bit));
      if (done) {
        const right = listenRight(item, picks);
        if (!right && mine) gap.append(el("s", null, mine));
        gap.append(el("span", right ? "right" : "wrong", right ? mine : item.a[0]));
      } else {
        const input = el("input");
        Object.assign(input, {type:"text", value:mine, autocomplete:"off", spellcheck:false, maxLength:40});
        for (const [k, v] of Object.entries({autocapitalize:"none", autocorrect:"off", enterkeyhint:"next", "aria-label":`${no}번 답`})) input.setAttribute(k, v);
        input.oninput = () => { const v = input.value.trim(); if (v) picks[no] = [v]; else delete picks[no]; changed(); };
        input.onchange = keepListenUnit;
        input.onkeydown = e => {
          if (e.key !== "Enter" || e.isComposing) return;
          const all = [...notes.querySelectorAll("input")], next = all[all.indexOf(input) + 1];
          if (next) next.focus(); else input.blur();
        };
        gap.append(input);
      }
      p.append(gap);
    });
    if (unit.clips && !unit.whole && !done && gaps.length) {
      // The button stands before the sentence, so the sentence reads without a break.
      const line = el("div", "nt-line");
      line.append(rowPlay(unit, gaps), p);
      notes.append(line);
    } else notes.append(p);
  }
  wrap.append(notes);
  if (done) for (const item of items) {
    const right = listenRight(item, picks), detail = el("details", "ls-detail"), head = el("summary");
    head.append(el("b", right ? "ls-good" : "ls-bad", right ? "맞음" : "틀림"), el("span", "ls-no", String(item.nos[0])), listenText("span", null, item.a[0]));
    // After grading every row stays folded, in practice and in the wrong-answer notes alike; a row opens when tapped.
    detail.append(head, listenWhy(unit, item));
    wrap.append(detail);
  }
  return wrap;
}
// The answer, the trap, the reason and the sentences that prove it.
function listenWhy(unit, item) {
  const box = el("div", "ls-why"), right = listenRight(item, LSN.picks), answer = "정답 " + item.a.join(", ");
  if (!item.any) box.append(el("b", right === item.a.length ? "ls-good" : "ls-bad",
    right === item.a.length ? "맞았어요" : right ? "하나만 맞았어요 · " + answer : answer));
  if (!unit.clips) {
    if (item.trap) box.append(el("span", "ls-trap", "함정 · " + item.trap));
    box.append(el("p", null, item.why));
  }
  const lines = unit.script.map((line, i) => [line, i]).filter(([line]) => line[2].some(n => item.nos.includes(n)));
  const quote = listenText("p", "ls-quote");
  for (const [[who, text]] of lines) {
    if (item.any) quote.append(el("small", null, unit.names[who]));
    let from = 0;
    const hits = item.ev.map(e => [text.indexOf(e), e]).filter(h => h[0] >= 0).sort((a, b) => a[0] - b[0]);
    for (const [at, e] of hits) {
      if (at < from) continue;
      quote.append(text.slice(from, at), el("mark", null, e));
      from = at + e.length;
    }
    quote.append(text.slice(from) + " ");
  }
  const again = homeButton("ls-again", "▶ 이 부분 다시 듣기", () => hearToggle(again, "▶ 이 부분 다시 듣기", () => {
    listenPlay(unit.tl[lines[0][1]][0] - .15, unit.tl[lines[lines.length - 1][1]][1] + .25);
    return LSN.url ? listenAudio : null;
  }));
  box.append(quote, again);
  return box;
}
const listenPlayIcon = state => `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${{
  pause:"M6 5h4v14H6zM14 5h4v14h-4z", retry:"M12 5V1L6.5 6.5 12 12V8a5 5 0 1 1-5 5H4a8 8 0 1 0 8-8z"}[state] || "M7 4.5v15l13-7.5z"}"/></svg>`;
function listenPlayer(unit, page) {
  const player = el("div", "ls-player"), inner = el("div"), row = el("div", "ls-controls");
  const seek = el("input"), time = el("span", "ls-time");
  Object.assign(seek, {type:"range", min:0, max:unit.len, step:.1, value:0});
  seek.setAttribute("aria-label", "재생 위치");
  seek.oninput = () => { listenStop = 0; if (LSN.url) listenAudio.currentTime = +seek.value; };
  const skip = n => () => {
    listenStop = 0;
    if (LSN.url) listenAudio.currentTime = Math.max(0, Math.min(unit.len, listenAudio.currentTime + n));
  };
  const play = homeButton("ls-play", null, () => {
    if (LSN.failed) { LSN.failed = false; listenPaint(); loadListenAudio(LSN); return; }
    if (listenAudio.paused) listenPlay(null); else { listenStop = 0; listenAudio.pause(); }
  });
  const speed = homeButton("ls-speed", null, () => {
    const all = [1, .85, .7];
    listenSpeed = all[(all.indexOf(listenSpeed) + 1) % all.length];
    listenAudio.defaultPlaybackRate = listenAudio.playbackRate = listenSpeed;
    listenPaint();
  });
  row.append(time, homeButton("", "‹ 5초", skip(-5)), play, homeButton("", "5초 ›", skip(5)), speed);
  inner.append(seek, row);
  player.append(inner);
  // Keep the player just above the phone keyboard while an answer is being typed.
  const screen = window.visualViewport;
  if (screen) {
    const place = () => {
      if (!player.isConnected) { screen.removeEventListener("resize", place); screen.removeEventListener("scroll", place); return; }
      const hidden = Math.max(0, window.innerHeight - screen.height - screen.offsetTop);
      player.style.bottom = hidden > 80 ? hidden + "px" : "";
      player.classList.toggle("typing", hidden > 80);
    };
    screen.addEventListener("resize", place);
    screen.addEventListener("scroll", place);
  }
  let shown = "";
  listenPaint = () => {
    if (!LSN || LSN.unit !== unit || !player.isConnected) return;
    const at = LSN.url ? listenAudio.currentTime : 0, state = LSN.failed ? "retry" : !LSN.url ? "wait" : listenAudio.paused ? "play" : "pause";
    seek.value = at;
    time.textContent = LSN.failed ? "음성을 못 불러왔어요" : listenTime(at) + " / " + listenTime(unit.len);
    speed.textContent = listenSpeed + "배";
    speed.setAttribute("aria-label", "재생 속도 " + listenSpeed + "배");
    if (shown !== state) {
      shown = state;
      play.disabled = state === "wait";
      play.setAttribute("aria-label", {retry:"다시 불러오기", wait:"불러오는 중", play:"재생", pause:"멈춤"}[state]);
      play.innerHTML = listenPlayIcon(state);
    }
    page.querySelectorAll("[data-line]").forEach(line => {
      const [a, b] = unit.tl[line.dataset.line];
      line.classList.toggle("now", at > 0 && at >= a && at < b);
    });
  };
  return player;
}
