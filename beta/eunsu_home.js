/* ---------- 베타 홈: cookiehyun 의 bandup-app(integration/unified) 홈을 강은수 앱 기록에 맞게 옮긴 것 ---------- */
const homePaths = {
  reading: "M5 3h10l4 4v14H5z M14 3v5h5 M9 12h6 M9 16h5",
  bm: "M6 3h12v18l-6-4-6 4z",
  vocab: "M12 6Q6 3 2 5v14q4-2 10 1 6-3 10-1V5q-4-2-10 1v14",
  review: "M4 12a8 8 0 1 0 2.6-5.9 M4 4v4.5h4.5 M9 12.2l2.2 2.2 4-4.4",
  pod: "M12 3a3 3 0 0 1 3 3v5a3 3 0 0 1-6 0V6a3 3 0 0 1 3-3z M6 11a6 6 0 0 0 12 0 M12 17v4",
  next: "m9 6 6 6-6 6"
};
function homeIcon(key) {
  const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
  svg.setAttribute("viewBox", "0 0 24 24");
  svg.setAttribute("aria-hidden", "true");
  const path = document.createElementNS(svg.namespaceURI, "path");
  path.setAttribute("d", homePaths[key]);
  svg.append(path);
  return svg;
}
function homeButton(cls, text, action) {
  const button = el("button", cls, text);
  button.type = "button";
  button.onclick = action;
  return button;
}
function openMock() {
  MT = MH_OPEN = null;
  go("mock");
}
function openStudy(tab) {
  if (tab === "vocab") {
    vcState = vcOcr = null;
    vcAdd = false;
  }
  go(tab);
}
function mockHomeLabel() {
  const day = store.get(`bandup-mockday-${slug}`, {});
  return day.d === today() && day.n ? "✓ 오늘 완료 · 한 번 더" : "오늘의 모의고사  →";
}
function teacherComment(home) {
  if (!D.sendRec) return;
  const n = newComments();
  if (!n) {
    if (!MYREC) loadMyRec().then(() => { if (newComments() && view.tab === "home") render(); });
    return;
  }
  home.append(homeButton("btn bu-comment", "💬 선생님 코멘트가 도착했어요 (" + n + ")", () => {
    const seen = store.get(recSeenKey(), "");
    const last = (MYREC || []).filter(m => m.review && hasFb(m.review) && String(m.review.at) > seen)
      .sort((a, b) => String(b.review.at).localeCompare(String(a.review.at)))[0];
    MT = null;
    MH_OPEN = last ? last.m : null;
    go("mock");
  }));
}
function mockHero() {
  const box = el("section", "bu-hero");
  const wave = el("div", "bu-wave");
  wave.setAttribute("aria-hidden", "true");
  for (const h of [10,24,38,25,48,70,37,57,89,64,38,21,41,57,33,18,9]) {
    const bar = el("i");
    bar.style.height = h + "%";
    wave.append(bar);
  }
  box.append(wave, el("div", "bu-over", "IELTS SPEAKING"),
    el("h2", null, "Part 1 · 2 · 3"), el("div", "bu-duration", "약 12분"),
    homeButton("bu-start", mockHomeLabel(), openMock));
  return box;
}
function studyRow(list, tab, name, caption, count, action) {
  const row = homeButton("bu-row", null, action || (() => openStudy(tab)));
  const icon = el("span", "bu-icon bu-" + tab);
  icon.append(homeIcon(tab));
  const label = el("span", "bu-label");
  label.append(el("strong", null, name), el("small", null, caption));
  const value = el("span", "bu-total", count);
  row.append(icon, label, value, homeIcon("next"));
  list.append(row);
}
// 수업 앱(lessonApp): 선생님이 넣은 큐카드로 하는 오늘의 복습과 팟캐스트
function lessonRows(list) {
  const ids = dailyIds() || [], left = dailyLeft();
  if (ids.length) studyRow(list, "review", "오늘의 복습", "수업 큐카드와 단어", left ? (ids.length - left.length) + " / " + ids.length : "완료", () => {
    const extra = !left || !left.length;
    go("review", {extra, ids: reviewQueue(extra)});
  });
  if (D.noPod) return;
  const ep = todayPod(), url = ep ? ep.link.url : podUrl(podSel());
  studyRow(list, "pod", "오늘의 팟캐스트", ep ? ep.link.title : podSel().name, "", () => window.open(url, "_blank", "noopener"));
}
function baristaHero() {
  const box = el("section", "bu-hero"), done = store.get(`bandup-barista-${slug}`, {}).d === today();
  box.append(el("div", "bu-over", "BARISTA ENGLISH"), el("h2", null, "바리스타 영어"), el("div", "bu-duration", D.barista.title || ""),
    homeButton("bu-start", done ? "✓ 오늘 완료 · 한 번 더" : "오늘의 연습  →", () => { BR = {i: 0}; go("barista"); }));
  return box;
}
function renderHome(app) {
  statFlush(false);
  const home = el("div", "bu-home");
  const greet = el("div", "bu-greet");
  greet.append(el("h1", null, D.name ? D.name + "님, 반가워요" : "반가워요"));
  const g = PROFILE && PROFILE.goal, dd = g && g.x ? dday(g.x) : null;
  const goal = g ? [dd != null && dd >= 0 && (dd ? "시험 D-" + dd : "오늘 시험이에요"), goalTxt(g) && "목표 " + goalTxt(g)].filter(Boolean) : [];
  if (goal.length) greet.append(el("p", "goalline", goal.join(" · ")));
  greet.append(quoteBox());
  home.append(greet);
  if (!D.noMock) home.append(mockHero());
  if (D.barista) home.append(baristaHero());
  teacherComment(home);
  const study = el("section", "bu-study");
  const list = el("div", "bu-list");
  if (D.lessonApp) lessonRows(list);
  if (D.reading) studyRow(list, "reading", "리딩 연습", "True / False / Not Given", READING_COUNT + "문항");
  studyRow(list, "vocab", "내 단어장", "단어와 퀴즈", vocAll().length + "개");
  studyRow(list, "bm", "북마크", "내가 저장한 큐카드 · 아이디어", (svCount() + savedCardCount()) + "개");
  study.append(el("h2", null, "학습"), list);
  home.append(study);
  app.append(home);
  startIdiomTimer();
  noticeBox(app);
  const month = el("section", "sec");
  const n = streak();
  month.append(secHead("이번 달", n ? n + "일 연속" : ""), weekCard());
  app.append(month);
  app.append(homeButton("guidelink bu-settings", "내 목표와 시험 날짜 ›", () => go("studentgoal")));
  if (!(matchMedia("(display-mode: standalone)").matches || navigator.standalone)) {
    const help = el("a", "guidelink", "홈 화면에 앱으로 추가하는 법 ›");
    help.href = "guide/";
    app.append(help);
  }
}
