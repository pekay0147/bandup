// One set a day: 5 spellings, 20 words, 3 reading questions, 1 listening unit and Speaking Part 1 (3 topics).
// Each step is read from the normal study records, so study done outside the set counts too.
const DAILY_READING = 3;
const DAILY_STEPS = {
  spell: {name:"철자", short:"철자", amount:() => "5개", tab:"words"},
  vocab: {name:"단어장", short:"단어", amount:() => "퀴즈 10개", tab:"vocab"},
  reading: {name:"리딩", short:"리딩", amount:() => dailyReadingGoal() + "문제", tab:"reading"},
  listening: {name:"리스닝", short:"리스닝", amount:() => "1세트", tab:"listening"},
  mock: {name:"스피킹", short:"스피킹", amount:() => "Part 1 · 주제 3개", tab:"mock"}
};
let dailyStep = null;                 // the step opened from the set, while its page is open
const dailyKey = () => `bandup-daily-${slug}`;   // {date: 1} for each day the whole set was finished
const localDay = time => {
  const d = new Date(time);
  return d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0");
};
// Members with a small daily reading allowance get a set they can finish.
const dailyReadingGoal = () => Math.min(DAILY_READING, entitlements?.readingDaily ?? DAILY_READING);
const dailyKeys = () => Object.keys(DAILY_STEPS).filter(key =>
  key === "reading" ? D.reading && dailyReadingGoal() > 0 : key === "mock" ? mockCap() > 0 : true);

// Today's result of one step: null, or the text to show beside it.
function dailyResult(key) {
  const day = today();
  if (key === "spell") {
    const s = store.get(`bandup-spell-${slug}`, {});
    return s.day === day && s.cnt > 0 ? (s.hit == null ? "완료" : `${s.hit} / ${s.cnt}`) : null;
  }
  if (key === "vocab") {
    const quiz = store.get(`bandup-dailyquiz-${slug}`, {});
    return quiz.d === day ? `${quiz.n} / ${quiz.of}` : null;
  }
  if (key === "reading") {
    const list = Object.values(store.get(`bandup-reading-${slug}`, {}) || {}).filter(x => x && localDay(x.at) === day);
    if (list.length < dailyReadingGoal()) return null;
    return list.every(x => typeof x.ok === "boolean") ? `${list.filter(x => x.ok).length} / ${list.length}` : "완료";
  }
  if (key === "listening") {
    const list = Object.values(listenResults()).filter(x => x.at === day);
    return list.length ? `${list.reduce((n, x) => n + x.n, 0)} / ${list.reduce((n, x) => n + x.of, 0)}` : null;
  }
  const mock = store.get(`bandup-mockday-${slug}`, {});
  return (mock.d === day && mock.n > 0) || (fullTestUnavailable() && !pubSaved()) ? "완료" : null;
}
function dailyState() {
  const steps = dailyKeys().map(key => ({key, ...DAILY_STEPS[key], result:dailyResult(key)}));
  const left = steps.filter(x => !x.result);
  return {steps, left, done:steps.length - left.length, next:left[0] || null};
}

function startDailyStep(key) {
  if (key === "spell" && !spAll().length) return go("words");
  dailyStep = key;
  if (key === "spell") startDaily(store.get(`bandup-spell-${slug}`, {}).ok);
  else if (key === "vocab") openEssential(dailyWordDay(), "quiz");
  else if (key === "listening") go("listening", {pick:true});
  else if (key === "mock") openMock();
  else go("reading");
}
// The next new day of words. When all 25 are finished, the one studied longest ago.
function dailyWordDay() {
  const done = essentialDone();
  return essentialNext() || +Object.keys(done).sort((a, b) => done[a] < done[b] ? -1 : done[a] > done[b] ? 1 : a - b)[0];
}
// The app decides what comes each day. Part 1 and Part 2 take turns, and Part 2 goes through its three kinds.
const dailyNumber = () => {
  const [y, m, d] = today().split("-").map(Number);
  return Math.round(Date.UTC(y, m - 1, d) / 864e5);
};
const dailyListenKind = (n=dailyNumber()) => n % 2 ? ["mc", "match", "map"][(n - 1) / 2 % 3] : "form";
const dailyListening = () => listenNext(listenOf(dailyListenKind()));
// The word quiz asks for the meaning one day and for the English the next.
const dailyQuizMode = () => dailyNumber() % 2 + 1;

// Runs after every page is drawn and every answer. Remembers the days the whole set was finished.
function dailyNote() {
  if (!D || !D.pub || !slug) return;
  if (dailyStep && view.tab !== DAILY_STEPS[dailyStep].tab) dailyStep = null;
  const all = store.get(dailyKey(), {});
  if (all[today()] || dailyState().next) return;
  all[today()] = 1;
  store.set(dailyKey(), all);
}
// The end of a step inside the set: try again, or go on to the next step.
function dailyEnd(label, retry) {
  const {steps, done, next} = dailyState(), box = el("div", "dy-end");
  box.append(el("p", null, `하루 20분 ${done} / ${steps.length}`),
    homeButton("btn primary", next ? `이어서 풀기 · ${next.short} ${next.amount()}` : "오늘 공부 끝 · 결과 보기", () => next ? startDailyStep(next.key) : go("daily")));
  if (retry) box.append(homeButton("btn", label, retry));
  return box;
}

const dailyCheck = () => homeIcon("ok", {ok:"m5 12.5 4.5 4.5L19 7.5"});
// Home: the subjects open the whole set, the button goes straight to the next one.
function dailyHero() {
  const {steps, done, next} = dailyState(), box = el("section", "bu-hero"), line = homeButton("bu-duration", null, () => go("daily"));
  steps.forEach((step, i) => line.append(i ? " · " : "", el("span", step.result ? next ? "done" : "" : step === next ? "next" : "", step.short)));
  line.setAttribute("aria-label", `하루 20분, ${steps.length}개 중 ${done}개 완료. ${steps.map(x => x.short).join(", ")}. 누르면 전체 보기`);
  box.append(voiceWave(), el("div", "bu-over", "IELTS DAILY"), el("h2", null, "하루 20분"), line,
    homeButton("bu-start", !next ? "✓ 오늘 공부 완료" : done ? next.short + " 이어서 하기  →" : "시작하기  →", () => go("daily")));  // the list of today's five comes first; a step starts from there
  return box;
}

function renderDaily(app) {
  const {steps, done, next} = dailyState(), now = new Date();
  app.append(homeButton("back", "‹ 홈", () => go("home")));
  pageHead(app, "하루 20분", `${now.getMonth() + 1}월 ${now.getDate()}일 ${"일월화수목금토"[now.getDay()]}요일`);
  const progress = el("div", "dy-progress"), label = el("div"), bar = el("div", "bar"), fill = el("i");
  label.append(el("b", null, `${done} / ${steps.length}`), el("span", null, next ? `다음은 ${next.short}` : "오늘 할 일을 다 했어요"));
  fill.style.width = done / steps.length * 100 + "%";
  bar.append(fill);
  progress.append(label, bar);
  const list = el("div", "dy-list");
  steps.forEach((step, i) => {
    // Only the next step can be opened, so the set is always done in order.
    const now = step === next, row = now ? homeButton("dy-step next", null, () => startDailyStep(step.key)) : el("div", "dy-step" + (step.result ? " done" : ""));
    const no = el("span", "dy-no"), text = el("span", "dy-text");
    no.append(step.result ? dailyCheck() : String(i + 1));
    text.append(el("strong", null, step.name), el("small", null, step.amount()));
    row.append(no, text, step.result ? el("span", "dy-result", step.result) : now ? el("span", "dy-start", done ? "이어서" : "시작") : "");
    list.append(row);
  });
  app.append(progress, list);
  if (next) app.append(el("p", "es-note", "매일 앱이 골라 줘요. 끝낸 것은 나갔다 와도 그대로 있어요."));
  const days = store.get(dailyKey(), {}), first = addD(today(), -now.getDay());
  const week = el("section", "dy-week"), grid = el("div");
  week.append(el("b", null, "이번 주에 다 끝낸 날"));
  [..."일월화수목금토"].forEach((name, i) => {
    const day = addD(first, i), cell = el("span", day === today() ? "today" : ""), dot = el("i");
    if (days[day]) { cell.classList.add("done"); dot.append(dailyCheck()); }
    cell.append(dot, name);
    cell.setAttribute("aria-label", name + "요일" + (days[day] ? " 완료" : ""));
    grid.append(cell);
  });
  week.append(grid);
  if (!next) week.append(el("small", null, "밤 12시가 지나면 새 세트가 열려요."));
  app.append(week);
}
