/* ---------- learning stats (opt-in; study results only, never recordings or text) ---------- */
const STK=()=>`bandup-stat-${slug}`, CSK=()=>`bandup-consent-${slug}`;
function statOn(){ return !!(D.form && D.form.url) && !D.demo && true; }
function statBuf(){ return Object.assign({c:{},sp:{ok:0,ng:[]},rec:0,since:today()}, store.get(STK(),{})); }
let statT=null;
function statKick(){ if(!statOn()) return; clearTimeout(statT); statT=setTimeout(()=>statFlush(false),45000); }
function statAdd(fn){ if(!statOn()) return; const b=statBuf(); fn(b); store.set(STK(),b); clearTimeout(statT); statT=setTimeout(()=>statFlush(false),45000); }
function statCard(id,ok){ statAdd(b=>{ const r=b.c[id]||[0,0]; r[ok?0:1]++; b.c[id]=r; }); }
function statSpell(w,typed,ok){ statAdd(b=>{ if(ok) b.sp.ok++; else if(b.sp.ng.length<60) b.sp.ng.push([w,String(typed||"").slice(0,40)]); }); }
function statFlush(force){
  if(!statOn()) return; const b=statBuf();
  /* 직접 담은 단어는 전부 보내요. 한 번에 보낼 수 있는 크기(약 64KB)를 넘으면 오래된 단어부터 뜻을 빼고 단어만 보내요. vocN = 실제 전체 개수 */
  const myv=store.get(`bandup-myvoc-${slug}`,[]); let voc=myv.map(x=>[x.w,x.ko||""]);
  { const fit=v=>{ const t=JSON.stringify(v); return t.length<=42000 && encodeURIComponent(t).length<=52000; };
    if(!fit(voc)){ const step=Math.max(20,Math.ceil(voc.length/20)); for(let k=0;k<voc.length && !fit(voc);k+=step){ for(let q=k;q<Math.min(voc.length,k+step);q++) voc[q]=[voc[q][0]]; }
      while(voc.length>50 && !fit(voc)) voc=voc.slice(Math.ceil(voc.length/10)); } }
  const snap={voc, vocN:myv.length, bm:cbmList().filter(id=>getCard(id)).slice(-60), bmt:cbmList().map(getCard).filter(Boolean).slice(-60).map(c=>[c.en,c.ko||""]), qbm:qbmList().map(x=>x.q).slice(-40), weak:Object.keys(marks).filter(id=>marks[id]==="again").slice(-60)};
  const sig=JSON.stringify(snap), changed=sig!==store.get(STK()+"-snap","");
  const n=Object.keys(b.c).length+b.sp.ok+b.sp.ng.length+b.rec+(changed?1:0); if(!n) return;
  const last=store.get(STK()+"-at",0); if(!force && Date.now()-last<60*1000) return;
  try{
    const u=new URL(D.form.url); const ids=[...u.searchParams.keys()].filter(k=>k.startsWith("entry."));
    const fd=new URLSearchParams(); const st=streak?streak():0;
    const payload={v:1,from:b.since,to:today(),c:b.c,sp:b.sp,rec:b.rec,streak:st,days:(days||[]).filter(d=>d>=addD(today(),-6)).length,...snap};
    fd.set(ids[0],slug); fd.set(ids[1],"stats"); fd.set(ids[2],JSON.stringify(payload));
    const to=D.form.url.split("/viewform")[0]+"/formResponse"; let sent=false;
    try{ sent=!!(navigator.sendBeacon && navigator.sendBeacon(to,fd)); }catch(_){ }
    if(!sent) fetch(to,{method:"POST",mode:"no-cors",body:fd,keepalive:true}).catch(()=>{});
    store.set(STK(),{c:{},sp:{ok:0,ng:[]},rec:0,since:today()}); store.set(STK()+"-at",Date.now()); store.set(STK()+"-snap",sig);
  }catch(_){}
}
document.addEventListener("visibilitychange",()=>{ if(document.hidden && D) statFlush(true); });
window.addEventListener("pagehide",()=>{ if(D) statFlush(true); });

/* ---------- tabs ---------- */
const ICONS={
  home:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 10.5 12 3l9 7.5"/><path d="M5 9.5V20h14V9.5"/></svg>',
  cards:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="7" width="14" height="13" rx="2"/><path d="M7 4h12a2 2 0 0 1 2 2v11"/></svg>',
  bm:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 3h12v18l-6-4-6 4z"/></svg>',
  review:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 12a9 9 0 1 0 3-6.7"/><path d="M3 4v5h5"/></svg>',
  wordsOld:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 5a2 2 0 0 1 2-2h13v15H6a2 2 0 0 0-2 2z"/><path d="M4 20a2 2 0 0 0 2 2h13v-4"/><path d="M8 7h7M8 11h5"/></svg>',
  words:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 14v-2a8 8 0 0 1 16 0v2"/><rect x="3" y="14" width="5" height="7" rx="2"/><rect x="16" y="14" width="5" height="7" rx="2"/></svg>',
  listen:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 14v-2a8 8 0 0 1 16 0v2"/><rect x="3" y="14" width="5" height="7" rx="2"/><rect x="16" y="14" width="5" height="7" rx="2"/></svg>',
  ideas:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 18h6M10 21h4"/><path d="M12 3a6 6 0 0 0-4 10.5c.8.8 1 1.5 1 2.5h6c0-1 .2-1.7 1-2.5A6 6 0 0 0 12 3z"/></svg>',
  jelly:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 17c0-6 3.6-11 8-11s8 5 8 11c0 1.7-1.3 3-3 3H7c-1.7 0-3-1.3-3-3z"/><circle cx="9.5" cy="13" r=".8" fill="currentColor"/><circle cx="14.5" cy="13" r=".8" fill="currentColor"/><path d="M10.5 16c.8.6 2.2.6 3 0"/></svg>',
  typing:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="2" y="6" width="20" height="12" rx="2"/><path d="M6 10h.01M10 10h.01M14 10h.01M18 10h.01M7 14h10"/></svg>',
  gparse:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="9" y="3" width="6" height="5" rx="1.5"/><rect x="3" y="16" width="6" height="5" rx="1.5"/><rect x="15" y="16" width="6" height="5" rx="1.5"/><path d="M12 8v4M6 16v-2a2 2 0 0 1 2-2h8a2 2 0 0 1 2 2v2"/></svg>',
  notes:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 3h9l4 4v14H6z"/><path d="M9 12h7M9 16h5"/></svg>'
};
function buildTabs(){
  const nav=$("#tabs nav"); nav.textContent="";
  const TABS= (typeof D!=="undefined" && D && D.jelly)? [["home","홈"],["jelly","젤리"],["cards","큐카드"]] : [["home","홈"],["cards","큐카드"],["ideas","아이디어"],["words","철자"]];
  if(typeof D!=="undefined" && D && D.noCards){ const i=TABS.findIndex(t=>t[0]==="cards"); if(i>=0) TABS.splice(i,1); }
  if(typeof D!=="undefined" && D && D.noIdeas){ const i=TABS.findIndex(t=>t[0]==="ideas"); if(i>=0) TABS.splice(i,1); }
  if(typeof D!=="undefined" && D && D.typing) TABS.push(["typing","필사"]);
  if(typeof D!=="undefined" && D && D.gparse) TABS.splice(Math.ceil(TABS.length/2),0,["gparse","문법"]); // 문법 분석기: 아래 메뉴 가운데
  nav.classList.toggle("three", TABS.length===3); nav.classList.toggle("five", TABS.length===5);
  for(const [k,label] of TABS){
    const b=el("button"); b.type="button"; b.dataset.tab=k; b.innerHTML=ICONS[k]; b.append(el("span",null,label));
    if(k==="review"){ const bd=el("span","badge"); bd.id="dueBadge"; b.append(bd); }
    b.onclick=()=>{ go(k); };
    nav.append(b);
  }
}
function go(tab, extra){ if(typeof endMock==="function") endMock(); if(tab!=="words" && typeof LD!=="undefined"){ LD=null; try{ speechSynthesis.cancel(); }catch(_){} } view={tab, ...(extra||{})}; flipped=false; picked=null; if(tab!=="cards") deckState=null; if(tab!=="review") reviewState=null; render(); window.scrollTo(0,0); }
function updateTabs(){
  document.querySelectorAll("#tabs button").forEach(b=>{ if(b.dataset.tab===view.tab) b.setAttribute("aria-current","page"); else b.removeAttribute("aria-current"); });
  const dl=(typeof dailyLeft==="function")? dailyLeft() : null; const n= dl? dl.length : Math.min(dueCards().length,DAILY), bd=$("#dueBadge"); if(bd){ bd.textContent=String(n); bd.hidden=!n; }
}

/* ---------- render ---------- */
function lessonBar(onClose, i, n){
  const w=el("div","lbar"); const x=el("button","lx","✕"); x.type="button"; x.setAttribute("aria-label","그만하고 나가기"); x.onclick=onClose;
  const bar=el("div","bar"); const bi=el("i"); bi.style.width=(n? i/n*100 : 0)+"%"; bar.append(bi);
  w.append(x, bar, el("span","lcount",`${Math.min(i+1,n)}/${n}`)); return w;
}
function pageHead(app, title, lead){ const h=el("div","phead"); h.append(el("h1",null,title)); if(lead) h.append(el("p","lead",lead)); app.append(h); }
let renderFails=0;
function render(){ try{ renderInner(); renderFails=0; }
  catch(e){ console.error(e); renderFails++; const app=$("#app"); app.textContent="";
    const p=el("div","panel"); p.append(el("b",null,"앗, 화면을 불러오다 문제가 생겼어요"), el("p","small muted","공부 기록은 그대로 있어요. 아래 버튼을 눌러 주세요."));
    const h=el("button","btn primary","홈으로"); h.type="button"; h.onclick=()=>{ if(renderFails>2){ location.reload(); return; } view={tab:"home"}; render(); };
    const r=el("button","btn","새로고침"); r.type="button"; r.onclick=()=>location.reload(); p.append(h,r); app.append(p); } }
function renderInner(){
  const app=$("#app"); app.textContent="";
  const needLogin = D.release && !cloudSess();
  const needOnboard = D.common && !(PROFILE && PROFILE.name);
  document.body.classList.toggle("onboard", needLogin || needOnboard || view.tab==="profile");
  if(studentToken && view.tab==="studentgoal"){ document.body.classList.add("onboard"); pubGoal(app); return; }
  if(needLogin){ renderGate(app); updateTabs(); return; }
  if(D.pub && (pubNeed() || pubAskGoal() || view.tab==="login" || view.tab==="pubgoal")){ document.body.classList.add("onboard"); if(pubNeed()) pubName(app); else if(view.tab==="login") pubLogin(app); else pubGoal(app); updateTabs(); return; }
  if(needOnboard || view.tab==="profile"){ renderProfile(app, !needOnboard); updateTabs(); return; }
  if(view.tab==="home") renderHome(app);
  if(view.tab==="cards") (D.mockCards? renderMockCards(app) : view.deck!=null? renderDeck(app) : renderDecks(app));
  if(view.tab==="review") renderReview(app);
  if(view.tab==="ideas") renderIdeas(app);
  if(view.tab==="words") renderWords(app);
  if(view.tab==="reading" && D.reading){ /* 리딩 True / False / Not Given 연습 */
    const bk=el("button","back rd-home","‹ 홈"); bk.type="button"; bk.onclick=()=>go("home"); app.append(bk);
    if(!readingPractice) readingPractice=createReadingPractice({ el, store, slug, touchDay,
      load: async()=>{ const r=await fetch("reading-214.json?v=2",{cache:"no-cache"}); if(!r.ok) throw new Error("Reading "+r.status); return r.json(); } });
    readingPractice.mount(app);
  }
  if(view.tab==="mock") renderMock(app);
  if(view.tab==="pubset" && D.pub) pubSet(app);
  if(view.tab==="bm") renderBmTab(app);
  if(view.tab==="barista") renderBarista(app);
  if(view.tab==="gparse") renderParser(app);
  if(view.tab==="idioms") renderIdioms(app);
  if(view.tab==="podpick") renderPodPick(app);
  if(view.tab==="vocab") renderVocab(app);
  if(view.tab==="transfer") renderTransfer(app);
  if(view.tab==="inbox") renderInbox(app);
  if(view.tab==="screens") renderScreens(app);
  if(view.tab==="yt") renderYt(app);
  if(view.tab==="jelly") renderJelly(app);
  if(view.tab==="grammar") renderGrammar(app);
  if(view.tab==="typing") renderTyping(app);
  updateTabs();
  document.body.classList.toggle("lesson", !!app.querySelector(".lbar"));
}

