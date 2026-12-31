// Notes on mistakes: reading, listening, grammar and the member's own speaking answers.
// Every wrong answer goes in by itself. It leaves when the member answers it correctly and chooses to take it out.
// {key: {mine, at}}. Keys: "r:<question id>", "l:<unit id>:<first question number>" and "g:<question id>".
const wrongKey = () => `bandup-wrong-${slug}`;
const wrongAll = () => store.get(wrongKey(), {});
let noteTab = "reading";
const NOTE_KINDS = {reading:"r", listening:"l", grammar:"g"};
function wrongAdd(key, mine, at=Date.now()) {
  store.set(wrongKey(), {...wrongAll(), [key]:{mine, at}});
}
// Takes notes out and returns them, so that a slip of the finger can be undone.
function wrongTake(keys) {
  const all = wrongAll(), taken = {};
  for (const key of keys) if (all[key]) { taken[key] = all[key]; delete all[key]; }
  store.set(wrongKey(), all);
  return taken;
}
const wrongReturn = taken => store.set(wrongKey(), {...wrongAll(), ...taken});
// Mistakes from one recording are studied together. A reading question has its own passage, so it stands alone.
const wrongSetId = key => key.startsWith("l:") ? key.slice(0, key.lastIndexOf(":")) : key;
function wrongSets(items) {
  const sets = new Map();
  for (const {key} of items) {
    const id = wrongSetId(key);
    if (!sets.has(id)) sets.set(id, []);
    sets.get(id).push(key);
  }
  return [...sets].map(([id, keys]) => ({id, keys}));
}
// Notes of one subject, the latest first. Questions from one try stay in order: 13, then 15.
function wrongList(kind) {
  return Object.entries(wrongAll()).filter(([key]) => key.startsWith(kind + ":"))
    .map(([key, note]) => ({key, ...note})).sort((a, b) => b.at - a.at || a.key.localeCompare(b.key, "en", {numeric:true}));
}
const noteSource = key => key.split(":");

function renderNotes(app) {
  if (view.note) noteTab = view.note;
  // Opened from the menu: start with a subject that has mistakes. A tab chosen by hand stays, even when it is empty.
  else if (noteTab !== "speaking" && !wrongList(NOTE_KINDS[noteTab]).length) {
    noteTab = Object.keys(NOTE_KINDS).find(tab => (tab !== "reading" || D.reading) && (tab !== "grammar" || D.gparse) && wrongList(NOTE_KINDS[tab]).length) || noteTab;
  }
  view.note = noteTab;
  if (noteTab === "reading" && !D.reading || noteTab === "grammar" && !D.gparse) noteTab = "listening";
  pageHead(app, "오답 노트");
  const tabs = el("div", "bu-bm-tabs");
  tabs.setAttribute("role", "group");
  tabs.setAttribute("aria-label", "오답 노트 종류");
  for (const [key, label, count] of [["reading", "리딩", wrongList("r").length], ["listening", "리스닝", wrongList("l").length], ["grammar", "문법", wrongList("g").length], ["speaking", "스피킹", MH && acCards().length]]) {
    if (key === "reading" && !D.reading || key === "grammar" && !D.gparse) continue;
    const button = homeButton("", label, () => {
      if (key === noteTab) return;
      ACK = null;
      ACBACK = false;
      ACERR = "";
      go("cards", {note:key});
    });
    if (count != null) button.append(el("small", null, String(count)));
    button.setAttribute("aria-pressed", String(key === noteTab));
    tabs.append(button);
  }
  app.append(tabs);
  if (noteTab === "speaking") renderAskCards(app);
  else if (noteTab === "reading") renderReadingNotes(app);
  else if (noteTab === "grammar") renderGrammarNotes(app);
  else renderListeningNotes(app);
}
function noteWait(app, retry) {
  if (view.failed) app.append(el("p", "muted small", "문제를 불러오지 못했어요. 인터넷 연결을 확인해 주세요."),
    homeButton("btn", "다시 불러오기", () => { view.failed = false; render(); }));
  else { app.append(el("p", "muted small", "문제를 불러오는 중…")); retry(); }
}
function renderReadingNotes(app) {
  const reading = readingTool();
  if (!reading.find) return noteWait(app, () => reading.prepare().then(() => "", () => "failed").then(state => {
    if (view.tab !== "cards" || noteTab !== "reading") return;
    view.failed = !!state;
    render();
  }));
  const question = key => reading.find(noteSource(key)[1]);
  noteStudy(app, "r", question, set => {
    const q = question(set.id);
    return [q.claim, q.pack.title];
  }, (host, set) => reading.note(host, question(set.id), view.held, (choice, right) => {
    view.held = {set, choice, right:right ? set.keys : []};
    render();
  }));
}
function renderGrammarNotes(app) {
  if (!GRAMMAR) return noteWait(app, loadGrammar);
  const find = key => grammarFind(noteSource(key)[1]);
  noteStudy(app, "g", find, set => {
    const {unit, stage, x} = find(set.id);
    return [stage === 2 ? x.ko : x.s.replace("___", "____"), `${unit.name} · ${GRAMMAR_STAGES[stage]}`];
  }, (host, set) => {
    const {unit, stage, ask, x} = find(set.id), state = view.held || (view.ask ||= {});
    host.append(el("p", "gq-stage", `${unit.name} · ${GRAMMAR_STAGES[stage]}`));
    if (stage === 2) {
      state.onDone = done => {
        view.held = Object.assign(state, {set, right:done === "right" ? set.keys : []});
        touchDay();
      };
      return grammarMakeStep(host, {x}, state);
    }
    if (ask) {
      const p = el("p", "gq-ask", ask);
      p.lang = "en";
      host.append(p);
    }
    grammarQuestion(host, x, state, (picked, right) => {
      view.held = {set, picked, right:right ? set.keys : []};
      touchDay();
      render();
    }, true);
  });
}
function renderListeningNotes(app) {
  if (!LISTEN) return noteWait(app, loadListening);
  noteStudy(app, "l", key => wrongUnit([key]), set => {
    const unit = wrongUnit(set.keys);
    return [unit.title || unit.mapTitle || unit.groups[0].q || unit.groups[0].qs[0].q, `${listenPlace(LISTEN.find(u => u.id === unit.file)).name} · ${unit.clips.map(x => x.nos.join("–") + "번").join(", ")}`];
  }, (host, set) => {
    const id = noteSource(set.id)[1];
    if (LSN && (LSN.unit.file !== id || LSN.done && !view.held)) closeListenUnit();
    // Changing between the wrong questions and all of them keeps the recording and the answers given so far.
    if (LSN && !LSN.done && LSN.unit.whole !== !!LSN.whole) LSN.unit = LSN.whole ? wholeUnit(id) : wrongUnit(set.keys);
    renderListenUnit(host, LSN ? LSN.unit : wrongUnit(set.keys));
  });
  if (LSN && !app.querySelector(".ls-page")) closeListenUnit();
}
// The page opens on a question, in a new order at every visit. The whole list has its own page.
let noteFirst = "";
function noteShuffle(ids, first) {
  const order = vqShuffle(ids.filter(id => id !== first));
  if (first) order.unshift(first);
  else if (order.length > 1 && order[0] === noteFirst) order.push(order.shift());
  noteFirst = order[0];
  return order;
}
function noteStudy(app, kind, find, describe, draw) {
  const {held, undo} = view, sets = wrongSets(wrongList(kind).filter(x => find(x.key)));
  if (undo) {
    const line = el("div", "nt-undo");
    line.setAttribute("role", "status");
    line.append(el("span", null, undo.list ? "삭제했어요." : "노트에서 뺐어요."), homeButton("", "되돌리기", () => { wrongReturn(undo.taken); go("cards", {note:noteTab, ...(undo.list ? {list:true} : {order:undo.order, at:undo.at})}); }));
    app.append(line);
  }
  if (!sets.length) {
    const box = el("div", "panel");
    box.append(el("p", null, undo && !undo.list ? "틀린 문제를 모두 끝냈어요." : "틀린 문제가 없어요."), el("p", "muted small", "문제를 풀다가 틀리면 여기에 자동으로 들어와요."));
    const [label, open] = {r:["리딩 문제 풀러 가기", () => go("reading")], l:["리스닝 문제 풀러 가기", () => go("listening")], g:["문법 문제 풀러 가기", () => go("gparse")]}[kind];
    box.append(homeButton("btn primary", label, open));
    app.append(box);
    return;
  }
  if (view.list) return noteRows(app, sets, describe);
  if (!view.order) { view.order = noteShuffle(sets.map(x => x.id)); view.at = 0; }
  const {order, at} = view, set = held?.set || sets.find(x => x.id === order[at]);
  // Past the last one, a new round starts in a new order.
  const show = (i, extra) => go("cards", {note:noteTab, ...(order[i] ? {order, at:i} : {}), ...extra});
  if (!set) return show(order.length);
  const top = el("div", "nt-top");
  const place = `${at + 1} / ${order.length}`;
  // A recording can hold several mistakes, so both numbers are shown.
  top.append(el("span", null, kind === "l" ? "" : place), homeButton("", "목록 보기", () => go("cards", {note:noteTab, list:true})));
  app.append(top);
  const host = el("div", "nt-page");
  app.append(host);
  draw(host, set);
  if (held?.added) app.append(el("p", "es-note", `새로 틀린 ${held.added}개도 노트에 넣었어요.`));
  if (held?.right.length) {
    const all = held.right.length === set.keys.length;
    app.append(homeButton("btn primary", all ? "이제 알아요, 빼기" : `맞힌 ${held.right.length}개 빼기`, () => {
      const undo = {taken:wrongTake(held.right), order, at}, rest = all ? order.filter(id => id !== set.id) : order, next = all ? at : at + 1;
      go("cards", {note:noteTab, undo, ...(rest[next] ? {order:rest, at:next} : {})});
    }), homeButton("btn", "한 번 더 볼래요", () => show(at + 1)));
  } else if (held) app.append(homeButton("btn primary", sets.length > 1 ? "다음 문제" : "다시 풀기", () => show(at + 1)));
  else if (sets.length > 1) {
    const move = el("div", "nt-move"), back = homeButton("", "‹ 이전", () => show(at - 1));
    back.disabled = !at;
    move.append(back, homeButton("", "다음 ›", () => show(at + 1)));
    app.append(move);
  }
}
// Every mistake, the latest first. A tap opens that question, and the others follow it.
function noteRows(app, sets, describe) {
  const top = el("div", "nt-top"), box = el("div", "panel nt-list"), ids = sets.map(x => x.id);
  top.append(el("span", null, noteTab === "listening" ? `음성 ${sets.length}개 · 틀린 문제 ${sets.reduce((n, x) => n + x.keys.length, 0)}개` : `문제 ${sets.length}개`), homeButton("", "랜덤으로 풀기", () => go("cards", {note:noteTab})));
  for (const set of sets) {
    const [text, place] = describe(set), row = homeButton("nt-row", null, () => go("cards", {note:noteTab, order:noteShuffle(ids, set.id), at:0}));
    const title = el("b", null, text), small = el("small", null, place);
    title.lang = "en";
    row.append(title, small);
    const item = el("div", "nt-item"), out = homeButton("nt-out", null, () => {
      const y = scrollY;
      go("cards", {note:noteTab, list:true, undo:{taken:wrongTake(set.keys), list:true}});
      window.scrollTo(0, y);
    });
    out.setAttribute("aria-label", text + " 삭제");
    out.append(homeIcon("x", {x:"M6 6l12 12 M18 6 6 18"}));
    item.append(row, out);
    box.append(item);
  }
  app.append(top, box);
}

// A listening unit cut down to the questions answered wrong, with the parts of the recording that answer them.
function wrongUnit(keys) {
  const unit = LISTEN.find(u => u.id === noteSource(keys[0])[1]), wanted = keys.map(key => +noteSource(key)[2]).sort((a, b) => a - b);
  if (!unit) return null;
  const small = {...unit, id:"note:" + keys.join(), keys, file:unit.id, whole:false};
  if (unit.type === "form") {
    small.qs = unit.qs.filter(q => wanted.includes(q.no));
    small.rows = [];
    let title = null;
    for (const row of unit.rows) {
      if (row.startsWith("## ")) { title = row; continue; }
      if (!wanted.some(no => row.includes(`[${no}]`))) continue;
      if (title) small.rows.push(title);
      title = null;
      small.rows.push(row.replace(/\[(\d+)\]/g, (all, n) => wanted.includes(+n) ? all : unit.qs.find(q => q.no === +n).a));
    }
  } else small.groups = unit.groups.map(g => g.type === "two" ? wanted.includes(g.nos[0]) && g : {...g, qs:g.qs.filter(q => wanted.includes(q.no))})
    .filter(g => g && (g.type === "two" || g.qs.length));
  small.clips = unitClips(unit, small);
  return small;
}
// The same unit with all of its questions, as in the test.
function wholeUnit(id) {
  const unit = LISTEN.find(u => u.id === id);
  return {...unit, id:"note:all:" + id, keys:listenItems(unit).map(x => `l:${id}:${x.nos[0]}`), file:id, whole:true, clips:unitClips(unit, unit)};
}
const unitClips = (unit, part) => listenItems(part).map(({nos}) => {
  const lines = unit.script.map((line, i) => i).filter(i => unit.script[i][2].includes(nos[0]));
  return {nos, from:lines[0], at:clipStart(unit, lines[0]), end:unit.tl[lines[lines.length - 1]][1] + .3};
});
const clipStart = (unit, line) => Math.max(0, unit.tl[line][0] - .2);
// Neighbouring parts are joined, so nothing is heard twice.
function clipQueue(clips) {
  const queue = [];
  for (const {nos, at, end} of clips) {
    const last = queue[queue.length - 1];
    if (last && at <= last.end + 1) { last.end = Math.max(last.end, end); last.nos = [...last.nos, ...nos]; }
    else queue.push({nos, at, end});
  }
  return queue;
}
function playClips(clips) {
  if (!LSN.url) return;
  LSN.queue = clipQueue(clips);
  nextClip();
  listenAudio.play().catch(() => toast("음성을 재생하지 못했어요. 다시 눌러 주세요.", false));
}
function nextClip() {
  const clip = LSN && LSN.queue && LSN.queue.shift();
  LSN && (LSN.now = clip || null);
  if (!clip) return false;
  listenAudio.currentTime = clip.at;
  listenStop = clip.end;
  return true;
}
// Between the wrong parts and the whole recording. The place in the whole recording is kept.
function noteWhole(on) {
  if (!!LSN.whole === on) return;
  if (!on) LSN.wholeAt = listenAudio.currentTime;
  listenAudio.pause();
  LSN.whole = on;
  LSN.queue = LSN.now = null;
  listenStop = 0;
  if (on && LSN.url) listenAudio.currentTime = LSN.wholeAt || 0;
}
// The player of the notes: the wrong parts in a row, one question at a time, or the whole recording.
function notePlayer(unit, page) {
  const box = el("div", "nt-player"), queue = clipQueue(unit.clips);
  const play = homeButton("ls-play", null, () => {
    if (LSN.failed) { LSN.failed = false; listenPaint(); loadListenAudio(LSN); }
    else if (!listenAudio.paused) listenAudio.pause();
    else if (LSN.whole) listenPlay(null);
    else if (LSN.now) listenAudio.play();
    else playClips(unit.clips);
  });
  const text = el("span"), title = el("strong");
  text.append(title);
  const modes = el("div", "nt-modes"), seek = el("input");
  for (const [on, label] of [[false, "틀린 문제만"], [true, "전체 풀기"]]) modes.append(homeButton("", label, () => { noteWhole(on); render(); }));
  modes.hidden = LSN.done;
  Object.assign(seek, {type:"range", min:0, max:unit.len, step:.1, value:0});
  seek.setAttribute("aria-label", "재생 위치");
  seek.oninput = () => { listenStop = 0; if (LSN.url) listenAudio.currentTime = +seek.value; };
  box.append(modes, play, text, seek);
  let shown = "";
  listenPaint = () => {
    if (!LSN || LSN.unit !== unit || !box.isConnected) return;
    const state = LSN.failed ? "retry" : !LSN.url ? "wait" : listenAudio.paused ? "play" : "pause", now = LSN.now?.nos || [];
    const whole = !!LSN.whole, at = whole && LSN.url ? listenAudio.currentTime : 0;
    [...modes.children].forEach((x, i) => x.setAttribute("aria-pressed", String(whole === !!i)));
    seek.hidden = !whole;
    seek.value = at;
    title.textContent = LSN.failed ? "음성을 못 불러왔어요" : whole ? listenTime(at) + " / " + listenTime(unit.len) : now.length ? `${now.join(", ")}번 부분이에요` : unit.clips.length > 1 ? "틀린 부분만 이어서" : "이 문제 부분만";
    page.querySelectorAll("[data-clip]").forEach(x => x.classList.toggle("on", state === "pause" && x.dataset.clip.split(" ").some(no => now.includes(+no))));
    if (shown === state) return;
    shown = state;
    play.disabled = state === "wait";
    play.setAttribute("aria-label", {retry:"다시 불러오기", wait:"불러오는 중", play:"재생", pause:"멈춤"}[state]);
    play.innerHTML = listenPlayIcon(state);
  };
  return box;
}
// Beside each question. On a map the way is often described earlier, so the part before it can be added.
function clipButton(unit, no) {
  const clip = unit.clips.find(x => x.nos.includes(no)), holder = el("span", "nt-listen"), name = clip.nos.join("–");
  const button = homeButton("nt-hear", "▶ 듣기", () => hearToggle(button, "▶ 듣기", () => { playClips([clip]); return LSN.url ? listenAudio : null; }));
  button.dataset.clip = clip.nos[0];
  button.setAttribute("aria-label", name + "번 부분 듣기");
  if (unit.type === "map" && clip.from) {
    const before = homeButton("nt-before", "앞부분부터", () => hearToggle(before, "앞부분부터", () => { playClips([{...clip, at:clipStart(unit, Math.max(0, clip.from - 3))}]); return LSN.url ? listenAudio : null; }));
    before.setAttribute("aria-label", name + "번 앞부분부터 듣기");
    holder.append(before);
  }
  holder.append(button);
  return holder;
}
function rowPlay(unit, gaps) {
  const button = homeButton("nt-rowplay", null, () => playClips(unit.clips.filter(x => gaps.includes(x.nos[0]))));
  button.innerHTML = listenPlayIcon("play");
  button.dataset.clip = gaps.join(" ");
  button.setAttribute("aria-label", gaps.join(", ") + "번 부분 듣기");
  return button;
}
function gradeWrongUnit() {
  const {unit, picks} = LSN;
  const id = "l:" + unit.file, mine = () => Object.keys(wrongAll()).filter(key => wrongSetId(key) === id), before = mine(), at = wrongAll()[before[0]]?.at;
  const right = [];
  for (const item of listenItems(unit)) {
    const key = id + ":" + item.nos[0], noted = before.includes(key);
    if (listenRight(item, picks) < item.a.length) { if (!noted) wrongAdd(key, wrongMine(item, picks), at); }
    else if (noted) right.push(key);
  }
  const keys = mine();
  view.held = {set:{id, keys}, right, added:keys.length - before.length};
}
const wrongMine = (item, picks) => (picks[item.nos[0]] || []).join(", ");
