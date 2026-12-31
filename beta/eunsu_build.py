"""강은수님 베타 앱(u/eunsu-c7g3/beta/) 만들기: 지금 app.js + 베타 전용 기능 (모의고사 큐카드, 내 목표와 D-day, 공통 예문 해설).
app.js 가 바뀌면 다시 돌려요: python3 beta/eunsu_build.py && sh bump.sh"""
import json
import os
from pathlib import Path
os.chdir(Path(__file__).resolve().parents[1])
s = open("app.js").read()

def r(a, b, n=1):
    global s
    assert s.count(a) == n, (s.count(a), a[:80]); s = s.replace(a, b)

# 1) 베타 전용 기능 켜기 (학생 파일은 그대로 두고 여기서만)
# 수업 앱은 data/lesson.json 의 공통 설정을 먼저 쓰고, 학생 파일에 따로 적은 값이 있으면 그 값이 이겨요 (사람마다 다르게 켜고 끄기)
r("    D=s; G=g||{};\n", "    if(window.BANDUP_BETA) Object.assign(s,window.BANDUP_BETA);\n    if(window.BANDUP_LESSON) for(const [k,v] of Object.entries(await fetch(\"data/lesson.json\",{cache:\"no-cache\"}).then(r=>r.json()))) if(!(k in s)) s[k]=v;\n    D=s; G=g||{};\n")
# 2) 문법: 공통 예문 6개는 앱에 넣은 해설로 보여 줘요 (data/grammar-ex.json)
r("function renderSentenceParser(app){\n", "let grBank=null;\nasync function grExample(text){\n  if(!grBank) grBank=await fetch(\"data/grammar-ex.json\",{cache:\"no-cache\"}).then(r=>r.ok? r.json():{}).catch(()=>({}));\n"
  "  const x=Object.values(grBank).find(e=>e.sentence===text); return x? structuredClone(x.analysis) : null;\n}\nfunction renderSentenceParser(app){\n")
r("    if(hit)return hit;\n    const send=", "    if(hit)return hit;\n    const own=await grExample(t);\n    if(own&&grValid(own,t))return own;\n    const send=")
# 3) 내 목표와 시험 D-day
r("(D.pubAsk || studentToken)", "(D.pubAsk || D.myGoal || studentToken)", 2)
r("((D.pubAsk||studentToken)", "((D.pubAsk||D.myGoal||studentToken)")
r("  if(studentToken) list.append(listRow(LIC.cloud,\"내 목표\",goalTxt(PROFILE.goal)", "  if(studentToken || D.myGoal) list.append(listRow(LIC.cloud,\"내 목표\",goalTxt(PROFILE&&PROFILE.goal)")
r("  if(studentToken && view.tab===\"studentgoal\")", "  if(D.myGoal && !PROFILE) PROFILE={name:D.name};\n  if((studentToken || D.myGoal) && view.tab===\"studentgoal\")")
r("pubInfo(); go(first?\"home\":\"pubset\"); return;", "pubInfo(); go(first||D.myGoal?\"home\":\"pubset\"); return;")
r("bk.onclick=()=>go(studentToken?\"home\":\"pubset\")", "bk.onclick=()=>go(studentToken||D.myGoal?\"home\":\"pubset\")")
r("sk.onclick=()=>save({skip:1});", "sk.onclick=()=>D.myGoal? go(\"home\") : save({skip:1});")
r("br.innerHTML=\"Band<span>up</span>\";", "br.innerHTML=\"Band<span>up</span>\"+(D.askCards? '<em class=\"betab\">베타</em>' : \"\");")
r('let view={tab:"home"};', 'let view={tab:/[?&]demo=1/.test(location.search)? "cards" : "home"};')
# 4) 모의고사 큐카드 (beta/eunsu_cards.js)
r("/* ---------- 라이팅 필사 타자", open("beta/eunsu_cards.js").read()+"/* ---------- 라이팅 필사 타자")
r('(D.mockCards? renderMockCards(app)', '(D.askCards && view.deck==null && !ACOLD? renderAskCards(app) : D.mockCards? renderMockCards(app)')
r('  if(view.tab==="cards") (D.askCards', '  if(view.tab!=="cards") ACOLD=false;\n  if(ACOLD && view.deck==null){ const b=el("button","linkbtn","‹ 모의고사 큐카드"); b.type="button"; b.onclick=()=>{ ACOLD=false; render(); }; app.append(b); }\n  if(view.tab==="cards") (D.askCards')
r('if(a&&it) a.fix={corrected:it.corrected||"",', 'if(a&&it) a.fix={corrected:it.corrected||"",better:it.better||"",good:it.good||"",upgrades:it.upgrades||[],')
r('fix:f? {corrected:f.corrected||"",', 'fix:f? {corrected:f.corrected||"",better:f.better||"",upgrades:f.upgrades||[],')
# 5) 아이디어 저장: Part 1, 2, 3 모두 (beta/eunsu_saved.js)
r("function renderP2Saved(app){", open("beta/eunsu_saved.js").read()+"function renderP2Saved(app){")
r('return renderP2Saved(app);', 'return renderSaved(app);')
r('`주제 ${p2Saved().length}개`', '`${svCount()}개`')
r('const b=el("button","qchk","✓"); b.type="button"; b.setAttribute("aria-pressed",String(on)); b.setAttribute("aria-label",(on?"연습 표시 해제: ":"연습했어요 표시: ")+q);\n    b.onclick=e=>{ e.stopPropagation(); toggle(q); touchDay(); render(); }; li.append(b, el("span",null,`${i+1}. ${q}`)); ul.append(li); });',
  'li.append(el("span",null,`${i+1}. ${q}`)); if(sv){ li.classList.add("sv"); li.append(starBtn(sv.on(q),q,()=>sv.tog(q))); } ul.append(li); });')
r('const on=isDone(q), li=el("li","qrow"+(on?" done":""));', 'const li=el("li","qrow");')
# Part 1
r('qList(tp.qs,q=>dn.has(p1Id(q)),q=>{ ideaToggle("p1",p1Id(q)); ideaSetLast("p1",i); })', 'qList(tp.qs,qsStar("p1",p1Id))')
r('const total=T.reduce((a,t)=>a+t.qs.length,0), done=T.reduce((a,t)=>a+cnt(t),0);\n  ideaHead(app,done,total,"문항"', 'const total=T.length, done=T.filter(t=>cnt(t)===t.qs.length).length;\n  if(ideaFilter.p1==="mid") ideaFilter.p1="all";\n  ideaHead(app,done,total,"주제"')
r('},"p1",true);', '},"p1");')
r('`${tp.en} · ${n===tot?"✓ ":""}${n}/${tot}`', '`${tp.en} · 질문 ${tot}개`')
r('card.id="p1t"+i; card.classList.add("p1sec");', 'topicChk(card,n===tot,tp.ko,()=>{ ideaTopic("p1",tp.qs.map(p1Id),n!==tot); ideaSetLast("p1",i); }); card.id="p1t"+i; card.classList.add("p1sec");')
# Part 3
r('qList(it.qs,q=>dn.has(p3Id(it.no,q)),q=>{ ideaToggle("p3",p3Id(it.no,q)); ideaSetLast("p3",it.no); })', 'qList(it.qs,qsStar("p3",q=>p3Id(it.no,q)))')
r('const total=I.reduce((a,t)=>a+t.qs.length,0), done=I.reduce((a,t)=>a+cnt(t),0);\n  ideaHead(app,done,total,"문항"', 'const total=I.length, done=I.filter(t=>cnt(t)===t.qs.length).length;\n  if(ideaFilter.p3==="mid") ideaFilter.p3="all";\n  ideaHead(app,done,total,"주제"')
r('},"p3",true);', '},"p3");')
r('`${n===tot?"✓ ":""}${n}/${tot}`));\n  const card=fold(key,hd,b=>{ b.append(qList(it.qs', '`질문 ${tot}개`));\n  const card=fold(key,hd,b=>{ b.append(qList(it.qs')
r('card.id="p3c-"+it.no;', 'topicChk(card,n===tot,it.topic,()=>{ ideaTopic("p3",it.qs.map(q=>p3Id(it.no,q)),n!==tot); ideaSetLast("p3",it.no); }); card.id="p3c-"+it.no;')
# Part 2
r('if(D.ideaProg){ const ck=el("button","btn p2chk"', 'if(0){ const ck=el("button","btn p2chk"')
r('(seen? "✓ " : "")+`#${it.no}`', '`#${it.no}`')
r('  card.id="p2c-"+it.no;', '  topicChk(card,seen,it.topic,()=>{ p2Tog(it.no); ideaSetLast("p2",it.no); }); card.id="p2c-"+it.no;')
r('function qList(qs,isDone,toggle){', 'function qList(qs,sv){')
r('  for(const it of P2X.items){\n', '  for(const it of P2X.items){\n    if(D.p2save){ app.append(p2xCard(it)); continue; }\n')
r('  const row=el("div","pchips ifilter");\n  for(const [k,l] of (mid?', '  if(part==="p1") p1Chips(app);\n  return; const row=el("div","pchips ifilter");\n  for(const [k,l] of (mid?')
r('ideaFilter.p1="all"; ideaSetLast("p1",i);', 'ideaFilter.p1="all"; p1Cat="all"; ideaSetLast("p1",i);')
r('if(openKey!==key && !ideaPass(ideaFilter.p1,n,tot)) return; shown++;', 'if(p1Cat!=="all" && p1CatOf(tp)!==p1Cat) return; shown++;')
r('.then(r=>r.ok? r.json():null).catch(()=>null)));\n    if(s.grammar)', '.then(r=>r.ok? r.json():null).catch(()=>null)));\n    if(P2) P2=JSON.parse(timName(JSON.stringify(P2)));\n    if(s.grammar)')
# 5-1) 선생님께 녹음 보내기 없음 (받아 둔 코멘트와 예전 첨삭은 계속 보여요). 모의고사 끝 화면은 버튼 두 개
r('canSend=D.sendRec && !m.server && aiOn();', 'canSend=D.lessonApp && D.sendRec && !m.server && aiOn();')
r('    if(D.sendRec && aiOn()) app.append(', '    if(D.lessonApp && D.sendRec && aiOn()) app.append(')
r('    if(D.sendRec && aiOn()){ const sd=', '    if(D.lessonApp && D.sendRec && aiOn()){ bm.classList.remove("primary"); e.append((()=>{ const sd=el("button","btn primary","🎙️ 선생님께 녹음 보내기"); sd.type="button"; sd.onclick=bm.onclick; return sd; })(),bm,home); }\n    else if(!one && !D.pub){ bm.classList.add("primary"); e.append(bm,home); }\n    else if(D.sendRec && aiOn()){ const sd=')
# 리딩은 운영 앱과 같은 214문항과 진도를 사용합니다.
# 6) 새 홈과 북마크 (cookiehyun 의 bandup-app 디자인). 파일이 없으면 예전 홈으로 만들어요.
NEWHOME = os.path.exists("beta/eunsu_home.js")
if NEWHOME:
    import re
    def rx(pat, val, n=1):
        global s
        s, k = re.subn(pat, lambda _: val, s, flags=re.M)
        assert k == n, (k, pat[:80])
    rx(r'^function renderHome\(app\)\{[\s\S]*?(?=^/\* ---------- IELTS mock test)', open("beta/eunsu_home.js").read()+"\n")
    rx(r'^function renderBmTab\(app\)\{[\s\S]*?(?=^function vocabPage\(se\))', open("beta/eunsu_bookmarks.js").read()+"\n")
    r('if(ideaPart==="sv") return card;', 'if(ideaPart==="sv" || view.tab==="bm") return card;')
    r('function renderAskCards(app){', 'function renderAskCards(app,savedOnly=false){')
    r('  pageHead(app,"큐카드","모의고사 Part 1에서 내가 답한 질문이에요.");', '  if(!savedOnly) pageHead(app,"큐카드","모의고사 Part 1에서 내가 답한 질문이에요.");')
    r('if(view.tab==="cards") render();', 'if(view.tab==="cards" || (view.tab==="bm" && view.saved==="cards")) render();', 3)
    r('  const all=acCards();', '  const ids=savedOnly? new Set(cbmList()) : null, all=ids? acCards().filter(c=>ids.has(mockBookmarkId(c))) : acCards();\n  if(savedOnly && !all.length){ app.append(el("p","muted small","이 기기에서 저장된 답변을 찾을 수 없어요.")); return; }')
    r('el("span","muted small",mhFmt(c.m))', 'askBookmark(c)')
    r('box.append(ta,controls,status,results);', 'const field=el("div","bu-grammar-input"), count=el("span","bu-grammar-count"); ta.maxLength=300; count.id="grammar-count"; ta.setAttribute("aria-describedby",count.id); field.append(ta,count); box.append(field,controls,status,results);')
    r('  const fit=()=>{ta.style.height="auto";', '  const fit=()=>{count.textContent="("+ta.value.length+"/"+ta.maxLength+")";count.classList.toggle("full",ta.value.length>=ta.maxLength);ta.style.height="auto";')
    r('if(ACDEMO || !(D.cards||[]).length) return;', 'if(savedOnly || ACDEMO || !(D.cards||[]).length) return;')
# 6-1) unified 앱에서 가져온 기능 (학생 파일에 "uni": true 인 사람만): 리스닝 연습, 필수 단어, 문법 공부(문법 탭), 오답 노트
#      beta/uni/ 의 파일은 bandup-app(integration/unified)의 pages/ 를 그대로 복사한 거예요. 고칠 때는 거기서 다시 복사해요.
UNI_CSS = ""
if os.path.exists("beta/uni/listening.js"):
    def U(name): return open("beta/uni/" + name).read()
    def swap(text, a, b, least=1):
        assert text.count(a) >= least, (text.count(a), a); return text.replace(a, b)
    wrong = U("wrong.js")
    # 수업 앱의 "cards" 탭은 수업 큐카드라서, 오답 노트는 "notes" 탭을 써요. 리딩 오답은 수업 앱 리딩과 방식이 달라서 아직 없어요.
    wrong = swap(wrong, 'go("cards"', 'go("notes"'); wrong = swap(wrong, 'view.tab !== "cards"', 'view.tab !== "notes"')
    wrong = swap(wrong, "D.reading", "D.uniReading", 3)
    # 스피킹 오답(모의고사 큐카드)은 그 기능이 켜진 앱에서만 보여요.
    wrong = swap(wrong, 'if (key === "reading" && !D.uniReading ||', 'if (key === "speaking" && !D.askCards) continue;\n    if (key === "reading" && !D.uniReading ||')
    wrong = swap(wrong, 'pageHead(app, "오답 노트");', 'app.append(homeButton("back", "‹ 홈", () => go("home")));\n  pageHead(app, "오답 노트");')
    listen = U("listening.js")
    listen = swap(listen, '["listening", "cards"]', '["listening", "notes"]'); listen = swap(listen, 'view.tab === "cards"', 'view.tab === "notes"')
    gram = U("grammar.js")
    gram = swap(gram, "function renderGrammar(app)", "function renderGrammarStudy(app)")
    gram = swap(gram, '["gparse", "cards"]', '["gparse", "notes"]')
    glue = open("beta/uni/glue.js").read()
    r("(function autoUpdate(){", "/* ---------- unified 앱에서 가져온 기능 (D.uni) ---------- */\n" + "\n".join([glue, U("study.js"), U("daily.js"), listen, wrong, U("essential.js"), gram]) + "\n(function autoUpdate(){")
    r('  if(view.tab==="vocab") renderVocab(app);', '  if(view.tab==="vocab") (D.uni? renderVocabBooks(app) : renderVocab(app));\n  if(D.uni){ if(view.tab==="listening") renderListening(app); if(view.tab==="notes") renderNotes(app); }')
    r('  if(view.tab==="gparse") renderParser(app);', '  if(view.tab==="gparse") (D.uni? renderGrammarStudy(app) : renderParser(app));')
    r('function go(tab, extra){ ', 'function go(tab, extra){ if(typeof listenLeave==="function") listenLeave(); ')
    r('  studyRow(list, "vocab", "내 단어장", "단어와 퀴즈", vocAll().length + "개");', '  if (D.uni) uniRows(list);\n  studyRow(list, "vocab", D.uni ? "단어장" : "내 단어장", D.uni ? "필수 단어 500 · 내 단어장" : "단어와 퀴즈", vocAll().length + "개");')
    UNI_CSS = "\n/* unified 앱에서 가져온 기능 */\n" + "".join(U(c + ".css") for c in ["study", "daily", "listening", "wrong", "essential", "grammar"] if os.path.exists("beta/uni/" + c + ".css")) + (U("glue.css") if os.path.exists("beta/uni/glue.css") else "")
open("beta/eunsu-app.js", "w").write("/* beta/eunsu_build.py 가 만든 파일이에요. 직접 고치지 마세요. */\n"+s)

CSS = """.accard{background:var(--surface);border:1px solid var(--line);border-radius:20px;padding:20px;min-height:300px;display:flex;flex-direction:column;gap:14px;cursor:pointer;margin-top:14px;transition:transform .15s ease-in;outline-offset:3px}
.accard.turn{transform:perspective(900px) rotateY(88deg)}.accard.land{animation:acland .18s ease-out}@keyframes acland{from{transform:perspective(900px) rotateY(-88deg)}to{transform:none}}
.actop{display:flex;justify-content:space-between;align-items:center;gap:10px}.acq{font-size:23px;line-height:1.45;font-weight:700;margin:auto 0;white-space:pre-line;overflow-wrap:anywhere}.acq.long{font-size:18px}
.acqs{font-weight:700;margin:0;line-height:1.5;white-space:pre-line}.achint{margin:0;text-align:center;color:var(--muted);font-size:13px}.isback .achint{margin-top:auto}
.acsec{display:grid;gap:6px}.acsec p{margin:0}.acbest{background:var(--blue-soft);border-radius:14px;padding:14px}.accard audio{width:100%}.acfix summary{cursor:pointer;color:var(--muted);font-weight:600;padding:8px 0}
.acw{display:inline;font:inherit;color:inherit;letter-spacing:inherit;line-height:inherit;background:none;border:0;padding:3px 0;margin:0;min-height:0;border-radius:0;cursor:pointer;text-align:left;-webkit-tap-highlight-color:transparent}
.acg{padding:3px 0}.acmk{background:#fff3a0;color:#1f1b3a}.acw.on,.acg.on{background:var(--blue);color:var(--on-color)}.acwords{line-height:1.75}.acwords.acqs{white-space:pre-line}.acinfo{cursor:default}.accard .achint{white-space:pre-line;line-height:1.6}
.qrow.sv{grid-template-columns:1fr 40px}.qstar{border:0;background:none;font-size:20px;line-height:1;width:40px;height:40px;margin:-7px 0;padding:0;color:var(--muted);cursor:pointer}.qstar.on{color:#f5b400}.qrow.done .qstar.on{color:#f5b400}
.hastchk{position:relative}.tchk{width:17px;height:17px;font-size:10px;position:absolute;left:14px;top:50%;transform:translateY(-50%);z-index:1}.tchk::before{content:"";position:absolute;inset:-13px}.idea.hastchk .idea-h{padding-left:43px}.idea.hastchk.open .tchk{top:20px;transform:none}.p2xstar.hastchk{padding-left:43px}.p2xstar .tchk{top:22px;transform:none}
.tdone .tchk{background:var(--mint);border-color:var(--mint);color:#fff}
#app:has(.modeseg.four){gap:9px!important}#app:has(.modeseg.four) .modeseg{margin-bottom:6px}#app:has(.modeseg.four) .pchips{margin:2px 0 3px}
.svh{margin:14px 0 2px;font-size:17px}.svh small{color:var(--muted);font-weight:600}.svbox{display:grid;gap:8px}.p2xstar{position:relative;padding-right:56px}.p2xstar .qstar{position:absolute;top:18px;right:10px}
.acdemo{display:flex;justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap;background:var(--sun-soft);border-radius:12px;padding:10px 14px;margin:0 0 14px;font-size:14px}
.acnav{display:grid;grid-template-columns:1fr auto 1fr;align-items:center;gap:14px;margin-top:14px}.acnav .btn{margin:0;width:100%}.acold{display:block;margin:18px auto 0}
"""
if NEWHOME: CSS += open("beta/eunsu_home.css").read()
CSS += UNI_CSS
h = open("u/eunsu-c7g3/index.html").read()
# 운영 앱도 수업 앱 코드를 쓰므로, 베타를 만들 때는 그 표시를 먼저 떼요
h = h.replace("window.BANDUP_LESSON=true;\n", "").replace('src="lesson-app.js', 'src="app.js').replace('<link rel="stylesheet" href="lesson-style.css">\n', "")
import re as _re; h = _re.sub(r'<link rel="stylesheet" href="lesson-style\.css\?v=\d+">\n', "", h)
for a, b in [('<base href="../../">', '<base href="../../../">'), ("<title>강은수님", "<title>[베타] 강은수님"),
             ('u/eunsu-c7g3/manifest.webmanifest', 'u/eunsu-c7g3/beta/manifest.webmanifest'), ('title" content="밴드업"', 'title" content="밴드업 베타"'),
             ("</head>", '<style>.betab{font:700 11px/1 inherit;font-style:normal;font-size:11px;letter-spacing:0;background:var(--blue-soft);color:var(--blue);border-radius:999px;padding:4px 8px;margin-left:8px;vertical-align:middle}\n'+CSS+'</style>\n</head>'),
             ('window.BANDUP_SLUG="eunsu-c7g3";', 'window.BANDUP_SLUG="eunsu-c7g3";\nwindow.BANDUP_BETA={myGoal:true,askCards:true};'), ('src="app.js', 'src="beta/eunsu-app.js')]:
    assert h.count(a) == 1, a; h = h.replace(a, b)
os.makedirs("u/eunsu-c7g3/beta", exist_ok=True); open("u/eunsu-c7g3/beta/index.html", "w").write(h)
w = open("u/eunsu-c7g3/manifest.webmanifest").read().replace("../../", "../../../").replace("./u/eunsu-c7g3/", "./u/eunsu-c7g3/beta/").replace('"밴드업 · 강은수"', '"밴드업 베타 · 강은수"').replace('"short_name": "밴드업"', '"short_name": "밴드업 베타"')
open("u/eunsu-c7g3/beta/manifest.webmanifest", "w").write(w)
# 7) 수업 앱: 같은 코드에 수업 설정 (lesson-app.js, lesson-style.css, group 이 "ielts" 인 학생의 시작 페이지)
if os.path.exists("data/lesson.json"):
    import glob, re
    open("lesson-app.js", "w").write(open("beta/eunsu-app.js").read())
    open("lesson-style.css", "w").write("/* beta/eunsu_build.py 가 만든 파일이에요. 직접 고치지 마세요. */\n"+CSS)
    LINE = 'window.BANDUP_LESSON=true;window.BANDUP_HOME={dailyIdiomKST:true,hideDailySpelling:true};window.BANDUP_VOCAB_CHOICES=true;window.BANDUP_HIDE_ADD_IN_FORM=true;window.BANDUP_SENTENCES=true;'
    for f in sorted(glob.glob("data/students/*.json")):
        d = json.load(open(f)); u = f"u/{d['slug']}/index.html"
        own = d["slug"] == "eunsu-c7g3"   # 강은수님 운영 앱: 같은 코드, 시작 페이지 설정은 그대로
        if (d.get("group") != "ielts" and not own) or not os.path.exists(u): continue
        h = open(u).read()
        if own:
            if "BANDUP_LESSON" not in h: h = h.replace('window.BANDUP_SLUG="eunsu-c7g3";\n', 'window.BANDUP_SLUG="eunsu-c7g3";\nwindow.BANDUP_LESSON=true;\n', 1)
        else: h = re.sub(r'<script>window\.BANDUP_SLUG="[^"]+";[^<]*</script>', f'<script>window.BANDUP_SLUG="{d["slug"]}";{LINE}</script>', h)
        h = re.sub(r'src="(?:lesson-)?app\.js', 'src="lesson-app.js', h)
        if "lesson-style.css" not in h: h = h.replace("</head>", '<link rel="stylesheet" href="lesson-style.css">\n</head>', 1)
        assert h.count("lesson-app.js") == 1 and h.count("lesson-style.css") == 1 and "BANDUP_LESSON" in h, u
        open(u, "w").write(h)
print("ok")
