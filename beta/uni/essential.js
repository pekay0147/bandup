// 500 essential words in file order, 20 a day. site/data/essential.json holds
// [word, part of speech, meaning, phrase, phrase in Korean].
const ESSENTIAL_SIZE = 20, ESSENTIAL_DAYS = 25;
const essentialKey = () => `bandup-essential-${slug}`;
let ESSENTIAL = null, essentialLoading = null;
let essentialHide = false;
const ESSENTIAL_QUIZ = 10;
let essentialPick = null;             // {day, words} asked in the open quiz

// {day: date finished}. A plain object so the existing record transfer merges it.
const essentialDone = () => store.get(essentialKey(), {});
const essentialCount = () => Object.keys(essentialDone()).length;
function essentialNext() {
  const done = essentialDone();
  for (let day = 1; day <= ESSENTIAL_DAYS; day++) if (!done[day]) return day;
  return null;
}
function essentialWords(day) {
  return ESSENTIAL.slice((day - 1) * ESSENTIAL_SIZE, day * ESSENTIAL_SIZE);
}
function loadEssential() {
  if (!essentialLoading) essentialLoading = Promise.all([
    fetch("data/essential.json", {cache:"no-cache"}).then(r => {
      if (!r.ok) throw Error("http " + r.status);
      return r.json();
    }),
    loadDict()
  ]).then(([rows]) => { ESSENTIAL = rows.map(([w, pos, ko, ex, exko]) => ({w, pos, ko, ex, exko})); })
    .catch(() => { essentialLoading = null; return "failed"; })
    .then(state => { if (view.tab === "vocab" && view.book !== "mine") { view.failed = state === "failed"; render(); } });
}
function openEssential(day, mode="list") {
  VQ = null;
  essentialHide = false;
  go("vocab", {book:"essential", day, mode});
}

// The vocabulary page: the shared 500 words and the member's own words.
function renderVocabBooks(app) {
  const {day} = view, mine = view.book === "mine";
  app.append(homeButton("back", dailyStep ? "‹ 하루 20분" : day ? "‹ 필수 단어" : "‹ 홈", () => {
    vcAdd = false;
    vcOcr = null;
    dailyStep ? go("daily") : day ? go("vocab", {book:"essential"}) : go("home");
  }));
  pageHead(app, day ? "Day " + day : "단어장");
  if (!day) {
    const tabs = el("div", "bu-bm-tabs");
    tabs.setAttribute("role", "group");
    tabs.setAttribute("aria-label", "단어장 종류");
    for (const [book, label, count] of [["essential", "필수 단어", 500], ["mine", "내 단어장", vocAll().length]]) {
      const button = homeButton("", label, () => {
        if ((book === "mine") === mine) return;
        vcAdd = false;
        vcOcr = vcState = VQ = null;
        go("vocab", {book});
      });
      button.append(el("small", null, String(count)));
      button.setAttribute("aria-pressed", String((book === "mine") === mine));
      tabs.append(button);
    }
    app.append(tabs);
  }
  if (mine) renderVocab(app);
  else renderEssential(app);
}
function renderEssential(app) {
  const {day} = view;
  if (!ESSENTIAL) {
    if (view.failed) {
      app.append(el("p", "muted small", "단어를 불러오지 못했어요. 인터넷 연결을 확인해 주세요."),
        homeButton("btn", "다시 불러오기", () => { view.failed = false; render(); }));
      return;
    }
    app.append(el("p", "muted small", "단어를 불러오는 중…"));
    loadEssential();
    return;
  }
  if (day) renderEssentialDay(app, day);
  else renderEssentialDays(app);
}

function renderEssentialDays(app) {
  const done = essentialDone(), count = essentialCount(), next = essentialNext();
  const progress = el("div", "bu-progress"), box = el("div");
  const label = el("span");
  label.append(el("b", null, String(count)), " / " + ESSENTIAL_DAYS + "일 완료");
  const bar = el("div", "bar"), fill = el("i");
  fill.style.width = count / ESSENTIAL_DAYS * 100 + "%";
  bar.append(fill);
  box.append(label, bar);
  progress.append(box);
  app.append(progress);
  if (next) app.append(homeButton("btn primary", `Day ${next} ${count ? "이어서 공부하기" : "시작하기"}`, () => openEssential(next)));
  else app.append(el("p", "es-note", "500개를 모두 끝냈어요. 날짜를 눌러 다시 볼 수 있어요."));
  const grid = el("div", "bu-rounds");
  for (let day = 1; day <= ESSENTIAL_DAYS; day++) {
    const button = roundButton(day, null, {full:!!done[day], next:day === next}, `Day ${day}${done[day] ? " 완료" : ""}`, () => openEssential(day));
    button.prepend(el("small", null, "Day"));
    grid.append(button);
  }
  app.append(grid);
}

// One line per word. The phrase, part of speech and save button open below it.
function essentialRow(word, id, saved) {
  const row = el("div", "es-row"), line = el("div", "es-line");
  const open = homeButton("es-open", null, () => {
    const on = body.hidden;
    body.hidden = !on;
    row.classList.toggle("open", on);
    open.setAttribute("aria-expanded", String(on));
    if (on) touchDay();
  });
  open.setAttribute("aria-expanded", "false");
  open.setAttribute("aria-controls", "es-" + id);
  open.append(el("b", null, word.w), el("span", "es-ko" + (essentialHide ? " cover" : ""), word.ko), homeIcon("next"));
  if (essentialHide) open.setAttribute("aria-label", word.w + " 뜻 보기");
  line.append(speakBtn(word.w), open);

  const body = el("div", "es-body");
  body.id = "es-" + id;
  body.hidden = true;
  const phrase = el("p", "es-ex");
  const stem = word.w.slice(0, /[ey]$/.test(word.w) ? -1 : undefined);
  const hit = word.ex.match(new RegExp("\\b" + stem + "[a-z]*", "i"));
  if (hit) phrase.append(word.ex.slice(0, hit.index), el("b", null, hit[0]), word.ex.slice(hit.index + hit[0].length));
  else phrase.textContent = word.ex;
  const add = homeButton("es-add", "", () => { vocAddKo(word.w, word.ko, word.ex, true); paint(true); });
  const paint = on => {
    add.textContent = on ? "담음" : "+ 내 단어장에 담기";
    add.disabled = on;
  };
  paint(saved);
  const foot = el("div", "es-foot");
  foot.append(el("small", null, word.pos), add);
  body.append(phrase, el("p", "es-exko", word.exko), foot);
  row.append(line, body);
  return row;
}

function renderEssentialDay(app, day) {
  const words = essentialWords(day);
  const tabs = el("div", "modeseg two");
  tabs.setAttribute("role", "tablist");
  for (const [mode, label] of [["list", "단어 보기"], ["quiz", "퀴즈"]]) {
    const button = homeButton("", null, () => openEssential(day, mode));
    button.setAttribute("role", "tab");
    button.setAttribute("aria-selected", String(view.mode === mode));
    button.append(el("b", null, label));
    tabs.append(button);
  }
  if (!dailyStep) app.append(tabs);
  if (view.mode === "quiz") return renderEssentialQuiz(app, day, words);

  const hide = homeButton("bu-todo", "뜻 가리기", () => { essentialHide = !essentialHide; render(); });
  hide.setAttribute("aria-pressed", String(essentialHide));
  app.append(hide);
  const saved = new Set(vocAll().map(x => String(x.w).toLowerCase()));
  const list = el("div", "es-list");
  words.forEach((word, i) => list.append(essentialRow(word, `${day}-${i}`, saved.has(word.w.toLowerCase()))));
  app.append(list, homeButton("btn primary", `퀴즈 ${ESSENTIAL_QUIZ}개 풀기`, () => openEssential(day, "quiz")));
}

// Reuse the vocabulary quiz with 10 random words of the day, drawn again for every new quiz.
// A day is finished once all of them, including retries, have been answered correctly.
function renderEssentialQuiz(app, day, words) {
  if (!VQ || essentialPick?.day !== day) essentialPick = {day, words:vqShuffle(words).slice(0, ESSENTIAL_QUIZ)};
  vocQuiz(app, essentialPick.words);
  if (!VQ || VQ.i < VQ.deck.length) return;
  const passed = !VQ.wrong.length;
  if (passed) {
    const done = essentialDone();
    if (!done[day] || dailyStep) { done[day] = today(); store.set(essentialKey(), done); }
  }
  // The daily set needs one full quiz. The first score of the day is kept.
  const quizKey = `bandup-dailyquiz-${slug}`;
  if (VQ.deck.length >= ESSENTIAL_QUIZ && store.get(quizKey, {}).d !== today())
    store.set(quizKey, {d:today(), n:VQ.score, of:VQ.deck.length});
  if (dailyStep) {
    app.querySelector(".vqres .acts").remove();
    app.append(dailyEnd(passed ? "다시 풀기" : "틀린 것만 다시 풀기", () => {
      VQ = passed ? null : {...VQ, deck:vqShuffle(VQ.wrong), i:0, score:0, wrong:[], picked:null, opts:null};
      render();
      window.scrollTo(0, 0);
    }));
    return;
  }
  const box = el("div", "es-result");
  box.append(el("p", null, passed ? `Day ${day} 완료!` : "틀린 단어까지 다 맞히면 완료돼요."));
  if (passed && day < ESSENTIAL_DAYS) box.append(homeButton("btn", `Day ${day + 1} 보기`, () => openEssential(day + 1)));
  app.append(box);
}
