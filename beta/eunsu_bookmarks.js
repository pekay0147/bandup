// A bookmark identifies a specific attempt, even if different tests use the same question.
const mockBookmarkId = card => "mock:" + card.k;
function savedCardCount() {
  return cbmList().filter(id => String(id).startsWith("mock:") || getCard(id)).length + qbmList().length;
}
function askBookmark(card) {
  const id = mockBookmarkId(card);
  const button = homeButton("cstar", null, e => {
    e.stopPropagation();
    toggleCbm(id);
    paint();
    if (view.tab === "bm") {
      ACBACK = false;
      ACERR = "";
      render();
    }
  });
  function paint() {
    const saved = isCbm(id);
    button.textContent = saved ? "★" : "☆";
    button.setAttribute("aria-pressed", String(saved));
    button.setAttribute("aria-label", saved ? "북마크 해제" : "북마크에 추가");
  }
  paint();
  return button;
}
function renderBmTab(app) {
  app.append(homeButton("back", "‹ 홈", () => go("home")));
  pageHead(app, "북마크");
  const tabs = el("div", "bu-bm-tabs");
  tabs.setAttribute("role", "group");
  tabs.setAttribute("aria-label", "북마크 종류");
  const active = view.saved || "ideas";
  const counts = [["ideas", "스피킹 아이디어", svCount()], ["cards", "큐카드", savedCardCount()]];
  for (const [key, label, count] of counts) {
    const button = homeButton("", label, () => {
      if (active === key) return;
      view.saved = key;
      openKey = null;
      ACBACK = false;
      ACERR = "";
      render();
    });
    button.append(el("small", null, String(count)));
    button.setAttribute("aria-pressed", String(active === key));
    tabs.append(button);
  }
  app.append(tabs);
  if (active === "ideas") return renderSaved(app);

  const ids = cbmList();
  if (ids.some(id => String(id).startsWith("mock:"))) renderAskCards(app, true);
  else if (!savedCardCount()) {
    const empty = el("div", "empty");
    empty.append(el("p", null, "큐카드의 ☆를 누르면 여기에 모여요."),
      homeButton("btn primary", "큐카드 보기", () => go("cards")));
    app.append(empty);
  }
  // Keep older saved decks and standalone questions accessible.
  const previous = ids.map(getCard).filter(Boolean);
  if (previous.length) inlineDeck(app, "bm", previous);
  const questions = qbmList();
  if (!questions.length) return;
  const panel = el("div", "panel");
  panel.append(secHead("모의고사 질문", questions.length + "개"));
  for (const it of questions) {
    const row = el("div", "qbmrow");
    const label = el("div");
    label.append(el("span", "from2", "Part " + it.part + " · " + (it.topic || "")), el("p", null, it.q));
    row.append(label, qbmBtn(it, () => render()));
    panel.append(row);
  }
  app.append(panel);
}
