/* beta/eunsu_build.py 가 만든 파일이에요. 직접 고치지 마세요. */
/* 밴드업 아이엘츠 — per-student IELTS speaking cue cards, spaced review and error notes.
   Data: data/students/<slug>.json + data/glossary.json. Progress lives in this phone's localStorage. */
(function(){
"use strict";
const TCOL = {"어휘":"#4457e8","단·복수":"#8b5cf6","주어-동사":"#3d5afe","동사·시제":"#0f9e8f","문장 구조":"#e07a2e","관사·전치사":"#d6437f",
  "품사":"#b88a00","단어 선택":"#2a9a55","발음·철자":"#7c7f99","표현":"#d99a00","잘한 표현":"#1d9a68"};
const INTERVALS=[0,1,3,7,14,30], MASTER=5, DAILY=10;
const $=s=>document.querySelector(s);
const el=(t,c,x)=>{const e=document.createElement(t); if(c) e.className=c; if(x!=null) e.textContent=x; return e;};
const today=()=>{const d=new Date();return d.getFullYear()+"-"+String(d.getMonth()+1).padStart(2,"0")+"-"+String(d.getDate()).padStart(2,"0");};
const addD=(s,n)=>{const [y,m,d]=s.split("-").map(Number);const t=new Date(y,m-1,d+n);return t.getFullYear()+"-"+String(t.getMonth()+1).padStart(2,"0")+"-"+String(t.getDate()).padStart(2,"0");};
const store={ get(k,f){ try{ const v=localStorage.getItem(k); return v==null? f : JSON.parse(v);}catch(_){ return f; } },
              set(k,v){ let j=null;
                if(k==="bandup-tr" && v && typeof v==="object"){ const ks=Object.keys(v); if(ks.length>1500) for(const x of ks.slice(0,ks.length-1200)) delete v[x]; } // 번역 캐시가 저장 공간을 다 먹지 않게
                try{ j=JSON.stringify(v); localStorage.setItem(k,j); }
                catch(_){ try{ if(j!=null && k!=="bandup-tr"){ localStorage.removeItem("bandup-tr"); localStorage.setItem(k,j); } }catch(__){} } // 공간이 꽉 차면 번역 캐시를 비우고 다시 저장
                if(window.__bsSet) window.__bsSet(k); } };

let NOTICE=null;
const GSTOP=new Set(["a", "about", "after", "all", "also", "am", "an", "and", "another", "any", "are", "aren't", "as", "at", "be", "been", "before", "being", "both", "but", "by", "can", "can't", "could", "did", "didn't", "do", "does", "doesn't", "don't", "done", "each", "eight", "either", "every", "first", "five", "for", "four", "from", "had", "has", "have", "having", "he", "he's", "her", "here", "hers", "him", "his", "how", "i", "i'd", "i'll", "i'm", "i've", "if", "in", "into", "is", "isn't", "it", "it's", "its", "just", "last", "let", "let's", "lets", "many", "may", "me", "might", "mine", "more", "most", "much", "must", "my", "neither", "nine", "no", "not", "of", "on", "one", "or", "other", "our", "over", "own", "quite", "really", "same", "second", "seven", "shall", "she", "she's", "should", "six", "so", "some", "such", "ten", "than", "that", "that's", "the", "their", "them", "then", "there", "there's", "these", "they", "they're", "this", "those", "three", "to", "too", "two", "up", "us", "very", "was", "wasn't", "we", "we're", "were", "weren't", "what", "what's", "when", "where", "which", "who", "whom", "why", "will", "with", "won't", "would", "yes", "you", "you're", "your", "yours"]);
let D=null, G={}, P1Q=null, P3=null, P2X=null, P2=null, LS=null, slug=null;
let srs={}, marks={}, days=[];
let view={tab:/[?&]demo=1/.test(location.search)? "cards" : "home"};   // home | cards(deck?) | review | notes
let deckState=null, reviewState=null, picked=null, flipped=false, noteFilter="전체", noteSession="all", cardMode="session", selSession=null, randCount=10, randKind="all";

const READING_COUNT = 214;
let readingPractice; // 리딩 연습 (학생 파일 "reading": true)
/* ---------- boot ---------- */
/* ---------- 학생 본인인증 ---------- */
// The public URL, an old bookmark and a cached profile never authorise a student.
// This key is intentionally outside the bandup-*-<slug> progress/backup namespace.
const ACCESS_KEY="bu.student.session.v1";
let studentToken="";
const sessionHeader=()=>studentToken? {"x-student-session":studentToken} : {};
async function accessRequest(action,fields={},token=studentToken){
  const controller=new AbortController(), timeout=setTimeout(()=>controller.abort(),15000);
  try{
    const r=await fetch(SB_URL+"/functions/v1/speak-fix/access",{
      method:"POST",cache:"no-store",signal:controller.signal,
      headers:{"Content-Type":"application/json",apikey:SB_KEY,Authorization:"Bearer "+SB_KEY,
               ...(token? {"x-student-session":token} : {})},
      body:JSON.stringify({action,...fields})
    });
    const j=await r.json();
    if(!r.ok || !j || j.error) throw new Error(j?.error||"unavailable");
    return j;
  }finally{ clearTimeout(timeout); }
}
function forgetStudent(){
  try{ if(store.get(ACCESS_KEY,"")===studentToken) localStorage.removeItem(ACCESS_KEY); }catch(_){}
}
async function signOut(){
  const token=studentToken;
  forgetStudent();
  document.body.classList.add("onboard");
  $("#app").textContent="로그아웃 중…";
  try{ await accessRequest("logout",{},token); }catch(_){}
  location.reload();
}
function studentLogin(message=""){
  const app=$("#app"), f=el("form","onb ob2 student-login");
  document.body.classList.add("onboard");
  document.title="본인인증 · 밴드업 아이엘츠";
  $("#who").textContent="";
  const title=el("div","access-title");
  title.append(el("h1",null,"본인인증"),el("p","muted","선생님께 등록한 이름과 받은 코드를 입력해 주세요."));
  f.append(obTop(1),title);
  function field(text,type,hint,max,autocomplete){
    const label=el("div","onb-f"), input=el("input"), caption=el("label",null,text);
    Object.assign(input,{type,placeholder:hint,maxLength:max,autocomplete,required:true,spellcheck:false,id:"student-"+type});
    caption.htmlFor=input.id;
    input.setAttribute("aria-label",text);
    label.append(caption,input); f.append(label);
    return input;
  }
  const name=field("이름","text","이름을 입력해 주세요",40,"username");
  const code=field("코드","password","발급받은 코드",32,"current-password");
  code.autocapitalize="off"; code.setAttribute("autocorrect","off");
  const show=el("button","access-show","보기"); show.type="button";
  show.setAttribute("aria-label","코드 보기"); show.setAttribute("aria-pressed","false");
  show.onclick=()=>{
    const visible=code.type==="password";
    code.type=visible?"text":"password"; show.textContent=visible?"숨기기":"보기";
    show.setAttribute("aria-pressed",String(visible));
  };
  const wrap=el("div","access-code"); code.replaceWith(wrap); wrap.append(code,show);
  const err=el("p","onb-err",message); err.hidden=!message; err.setAttribute("role","alert");
  const say=text=>{ err.hidden=false; err.textContent=text; };
  const next=el("button","btn primary","다음"); next.type="submit";
  const foot=el("div","obfoot"); foot.append(el("p","obtip","코드를 받지 못했거나 잊어버렸다면 선생님께 문의해 주세요."),next);
  f.append(err,foot);
  f.addEventListener("input",()=>{ err.hidden=true; });
  f.onsubmit=async e=>{
    e.preventDefault();
    if(next.disabled) return;
    if(!name.value.trim()){ name.focus(); return say("이름을 입력해 주세요."); }
    if(!code.value.trim()){ code.focus(); return say("코드를 입력해 주세요."); }
    next.disabled=name.disabled=code.disabled=true; next.textContent="확인 중…"; err.hidden=true;
    try{
      const result=await accessRequest("login",{name:name.value.trim(),code:code.value},"");
      if(!/^[A-Z2-9]{52}$/.test(result.token)) throw new Error("unavailable");
      code.value="";
      await studentReady(result,result.token);
    }catch(e){
      say(e.message==="invalid"?"이름과 코드를 확인해 주세요.":e.message==="rate_limit"?
        "여러 번 틀렸어요. 10분 뒤에 다시 시도해 주세요.":"인증 서버에 연결하지 못했어요. 잠시 후 다시 시도해 주세요.");
    }finally{ next.disabled=name.disabled=code.disabled=false; next.textContent="다음"; }
  };
  app.replaceChildren(f);
}
async function studentReady(result,token){
  if(!/^[A-Z2-9]{52}$/.test(token) || typeof result.slug!=="string" || !/^bu-[a-f0-9]{32}$/.test(result.slug) ||
     !result.name || !Object.hasOwn(result,"goal")) throw new Error("unavailable");
  studentToken=token;
  store.set(ACCESS_KEY,token);
  slug=result.slug;
  PROFILE={name:result.name,goal:missingGoal(result.goal)?null:result.goal};
  if(!PROFILE.goal){
    const app=$("#app"); app.replaceChildren(); document.body.classList.add("onboard");
    document.title="목표 설정 · 밴드업 아이엘츠";
    pubGoal(app); window.scrollTo(0,0); return;
  }
  await openStudent();
}
async function boot(){
  // The Instagram URL has its own entry. Keep all previous link and bookmark rules intact.
  if(window.BANDUP_START===true) return startSharedApp();
  slug=window.BANDUP_SLUG || (location.hash||"").replace(/^#/,"") || new URLSearchParams(location.search).get("s") || store.get("bandup-slug",null) || window.BANDUP_DEFAULT || null;
  // old links (…/bandup/#slug) move to the student's own page, so 'Add to Home Screen' keeps the student
  if(!window.BANDUP_SLUG && !window.BANDUP_DEFAULT && slug && /^[a-z0-9-]{3,40}$/.test(slug) && /\/bandup\/(index\.html)?$/.test(location.pathname)){
    location.replace(`u/${slug}/`); return;
  }
  if(slug && !/^[a-z0-9-]{3,40}$/.test(slug)) slug=null;
  const app=$("#app");
  if(!slug){ app.textContent=""; const e=el("div","empty"); e.append(el("h2",null,"내 카드를 찾지 못했어요"), el("p",null,"홈 화면에 예전 아이콘이 있다면 길게 눌러 삭제한 뒤, 선생님께 받은 새 링크를 Safari(또는 Chrome)로 열어 '홈 화면에 추가'를 다시 해 주세요. 한 번만 하면 다음부터는 아이콘만 누르면 바로 열려요.")); app.append(e); return; }
  return openStudent();
}
async function startSharedApp(){
  document.body.classList.add("onboard");
  document.title="밴드업 아이엘츠";
  $(".brand").innerHTML="Band<span>up</span>";
  $("#app").textContent="로그인 확인 중…";
  const saved=store.get(ACCESS_KEY,"");
  if(!saved) return studentLogin();
  try{
    const result=await accessRequest("session",{},saved);
    await studentReady(result,saved);
  }catch(e){
    if(e.message==="expired"){
      try{ localStorage.removeItem(ACCESS_KEY); }catch(_){}
      return studentLogin("로그인이 만료됐어요. 이름과 코드로 다시 인증해 주세요.");
    }
    const retry=el("button","btn primary","다시 시도"); retry.type="button"; retry.onclick=()=>boot();
    $("#app").replaceChildren(el("p","muted","인증 서버에 연결하지 못했어요. 인터넷 연결을 확인해 주세요."),retry);
  }
}
window.addEventListener("storage",e=>{
  if(studentToken && (e.key===ACCESS_KEY || e.key===null) && store.get(ACCESS_KEY,"")!==studentToken) location.reload();
});
async function verifyStudent(){
  if(!studentToken || document.hidden) return;
  try{
    const j=await accessRequest("session",{slug});
    if(j.slug!==slug){ forgetStudent(); location.reload(); }
  }catch(e){ if(e.message==="expired"){ forgetStudent(); location.reload(); } }
}
window.addEventListener("pageshow",e=>{ if(e.persisted) verifyStudent(); });
document.addEventListener("visibilitychange",verifyStudent);

async function openStudent(){
  const app=$("#app");
  app.replaceChildren(el("div","loading","카드를 불러오는 중…"));
  try{
    const source=studentToken?"data/starter.json":`data/students/${slug}.json`;
    const [s,g]=await Promise.all([fetch(source,{cache:"no-cache"}).then(r=>{ if(!r.ok) throw new Error(r.status); return r.json(); }),
                                   fetch("data/glossary.json",{cache:"no-cache"}).then(r=>r.ok? r.json():{}).catch(()=>({}))]);
    if(studentToken){
      if(s.slug!=="starter") throw new Error("wrong content");
      s.slug=slug; s.name=PROFILE.name;
    }
    if(window.BANDUP_BETA) Object.assign(s,window.BANDUP_BETA);
    if(window.BANDUP_LESSON) for(const [k,v] of Object.entries(await fetch("data/lesson.json",{cache:"no-cache"}).then(r=>r.json()))) if(!(k in s)) s[k]=v;
    D=s; G=g||{};
    if(s.pub && !s.pubOpen) s.cloud=true;
    if(s.rvCards) D.cards.push(...s.rvCards);
    { const TR=store.get("bandup-tr",{}); for(const w of store.get(`bandup-myvoc-${s.slug}`,[])){ if(!w.ex || !/[A-Za-z]/.test(w.ex)) continue; D.cards.push({id:"rvm-"+w.t, kind:"ko", type:"표현", sessions:[], plabel:"단어장 복습 · "+w.w, en:w.ex, hint:w.w, ko: TR[w.ex] || `'${w.ko||w.w}' 표현을 넣어 영어로 말해 보세요`, gram:`<em>${String(w.w).replace(/[<>&]/g,"")}</em> = ${String(w.ko||"").replace(/[<>&]/g,"")}`}); }
      const miss=D.cards.filter(c=>c.id.startsWith("rvm-") && !TR[c.en]); if(miss.length) setTimeout(()=>dyTranslate(miss),1500); }
    [P2,LS,P1Q,P3,P2X]=await Promise.all(["data/part2.json","data/listening.json","data/part1q.json","data/part3.json","data/part2x.json"].map(u=>fetch(u,{cache:"no-cache"}).then(r=>r.ok? r.json():null).catch(()=>null)));
    if(P2) P2=JSON.parse(timName(JSON.stringify(P2)));
    if(s.grammar) await grLoad();
    NOTICE=await fetch("data/notice.json",{cache:"no-cache"}).then(r=>r.ok? r.json():null).catch(()=>null);
  }catch(e){ app.textContent=""; const x=el("div","empty"); x.append(el("h2",null,"카드를 불러오지 못했어요"), el("p",null,"인터넷 연결을 확인하고 다시 열어 주세요. 계속 안 되면 선생님께 링크를 다시 받아 주세요.")); app.append(x); return; }
  if(D.pub){ pubFrom(); await pubAuthReturn(); }
  if(!studentToken) store.set("bandup-slug",slug);
  srs=store.get(`bandup-srs-${slug}`,{}); marks=store.get(`bandup-marks-${slug}`,{}); days=store.get(`bandup-days-${slug}`,[]);
  if(!studentToken) PROFILE=store.get(`bandup-profile-${slug}`,null);
  if(D.pub && PROFILE && PROFILE.name) D.name=PROFILE.name;
  if(D.pub) pubVisit();
  document.title= !D.name? "밴드업 아이엘츠" : `${D.name}님 · 밴드업 아이엘츠`;
  $("#who").textContent=new Date().toLocaleDateString("ko-KR",{month:"long",day:"numeric",weekday:"long"}); const br=document.querySelector(".brand"); if(br) br.innerHTML="Band<span>up</span>"+(D.askCards? '<em class="betab">베타</em>' : "");

  if (D.reading && new URLSearchParams(location.search).get("tab")==="reading") view.tab="reading";
  buildTabs(); render(); startBackground();
}
function save(){ store.set(`bandup-srs-${slug}`,srs); store.set(`bandup-marks-${slug}`,marks); store.set(`bandup-days-${slug}`,days); }
function touchDay(){ const t=today(); if(!days.includes(t)){ days.push(t); days=days.slice(-120); save(); } }
function streak(){ let n=0, d=today(); const set=new Set(days); if(!set.has(d)) d=addD(d,-1); while(set.has(d)){ n++; d=addD(d,-1); } return n; }

/* ---------- card helpers ---------- */
const typeOf=c=> c.kind==="ko" && !c.type ? "표현" : c.type;
const col=c=>TCOL[typeOf(c)]||"#4457e8";
const rep=c=>(c.sessions||[]).length>1;
const sessLabel=c=>c.plabel? c.plabel : c.type==="내 문장"? "내 문장" : c.vtopic? c.vtopic : (()=>{ const se=D.sessions.find(x=>x.no===(c.sessions||[])[0]); return se&&se.link&&se.link.src? se.link.src+" · "+(se.link.date||"") : se&&se.label? se.label : (c.sessions||[]).join("·")+"회차"; })();
const VCARDS={};
const getCard=id=>D.cards.find(c=>c.id===id) || VCARDS[id];
const isWriting=c=>!(c.type==="발음·철자" && /발음/.test(c.ko||""));
function dueCards(){ const t=today(); return D.cards.filter(c=>{ if(!isWriting(c)) return false; const s=srs[c.id]||{}; return (s.box||0)<MASTER && (s.due||t)<=t; }); }
function grade(c,ok){
  const t=today(), s=srs[c.id]||{box:0,reviews:0,correct:0};
  const box=ok? Math.min(MASTER,(s.box||0)+1) : 0;
  let gap=INTERVALS[Math.min(box,INTERVALS.length-1)]; if(rep(c)) gap=Math.max(1,Math.ceil(gap/2));
  srs[c.id]={box,due: ok? addD(t,gap) : addD(t,1), reviews:(s.reviews||0)+1, correct:(s.correct||0)+(ok?1:0), last:t};
  touchDay(); save(); statCard(c.id,ok);
}

/* ---------- learning stats (opt-in; study results only, never recordings or text) ---------- */
const STK=()=>`bandup-stat-${slug}`, CSK=()=>`bandup-consent-${slug}`;
function statOn(){ return !!(D.form && D.form.url); }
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
  typing:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="2" y="6" width="20" height="12" rx="2"/><path d="M6 10h.01M10 10h.01M14 10h.01M18 10h.01M7 14h10"/></svg>',
  gparse:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="9" y="3" width="6" height="5" rx="1.5"/><rect x="3" y="16" width="6" height="5" rx="1.5"/><rect x="15" y="16" width="6" height="5" rx="1.5"/><path d="M12 8v4M6 16v-2a2 2 0 0 1 2-2h8a2 2 0 0 1 2 2v2"/></svg>',
  notes:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 3h9l4 4v14H6z"/><path d="M9 12h7M9 16h5"/></svg>'
};
function buildTabs(){
  const nav=$("#tabs nav"); nav.textContent="";
  const TABS= [["home","홈"],["cards","큐카드"],["ideas","아이디어"],["words","철자"]];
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
function go(tab, extra){ if(typeof listenLeave==="function") listenLeave(); if(typeof endMock==="function") endMock(); if(tab!=="words" && typeof LD!=="undefined"){ LD=null; try{ speechSynthesis.cancel(); }catch(_){} } view={tab, ...(extra||{})}; flipped=false; picked=null; if(tab!=="cards") deckState=null; if(tab!=="review") reviewState=null; render(); window.scrollTo(0,0); }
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
  document.body.classList.remove("onboard");
  if(D.myGoal && !PROFILE) PROFILE={name:D.name};
  if((studentToken || D.myGoal) && view.tab==="studentgoal"){ document.body.classList.add("onboard"); pubGoal(app); return; }
  if(D.pub && (pubNeed() || pubAskGoal() || view.tab==="login" || view.tab==="pubgoal")){ document.body.classList.add("onboard"); if(pubNeed()) pubName(app); else if(view.tab==="login") pubLogin(app); else pubGoal(app); updateTabs(); return; }
  if(view.tab==="home") renderHome(app);
  if(view.tab!=="cards") ACOLD=false;
  if(ACOLD && view.deck==null){ const b=el("button","linkbtn","‹ 모의고사 큐카드"); b.type="button"; b.onclick=()=>{ ACOLD=false; render(); }; app.append(b); }
  if(view.tab==="cards") (D.askCards && view.deck==null && !ACOLD? renderAskCards(app) : D.mockCards? renderMockCards(app) : view.deck!=null? renderDeck(app) : renderDecks(app));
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
  if(view.tab==="gparse") (D.uni? renderGrammarStudy(app) : renderParser(app));
  if(view.tab==="idioms") renderIdioms(app);
  if(view.tab==="vocab") (D.uni? renderVocabBooks(app) : renderVocab(app));
  if(D.uni){ if(view.tab==="listening") renderListening(app); if(view.tab==="notes") renderNotes(app); }
  if(view.tab==="transfer") renderTransfer(app);
  if(view.tab==="inbox") renderInbox(app);
  if(view.tab==="screens") renderScreens(app);
  if(view.tab==="yt") renderYt(app);
  if(view.tab==="grammar") renderGrammar(app);
  if(view.tab==="typing") renderTyping(app);
  updateTabs();
  document.body.classList.toggle("lesson", !!app.querySelector(".lbar"));
}

/* ---------- 문법 지도 (학생 파일에 "grammar": true 인 학생만) ----------
   내용: data/grammar.json (server/build_grammar.py 로 만들어요). 예문의 덩어리를 누르면 문장 성분이 색으로 나뉘고 그 성분 페이지로 이어져요. */
let GR=null;
const GR_ROLE={S:["주어","subj"],FS:["가짜 주어","subj-to"],RS:["진짜 주어","subj-to"],V:["동사","verb"],O:["목적어","obj"],IO:["간접목적어","obj-two"],DO:["직접목적어","obj-two"],C:["보어","comp-subj"],OC:["목적격 보어","comp-obj"],M:["수식어","mod"]};
function grLoad(){ if(GR) return Promise.resolve(GR);
  return fetch("data/grammar.json",{cache:"no-cache"}).then(r=>r.ok? r.json():null).catch(()=>null).then(j=>{ if(!j || !j.nodes) return null;
    j.par={}; for(const [id,n] of Object.entries(j.nodes)){ (n.kids||[]).forEach(k=>{ j.par[k]=id; }); n.id=id; try{ n.re= n.m? new RegExp(n.m,"im") : null; }catch(_){ n.re=null; } }
    return (GR=j); }); }
const grText=c=>String(c.en||"")+"\n"+String(c.gram||"").replace(/<[^>]+>/g,"");
function grFor(c){ if(!GR || !c) return []; const t=grText(c); return Object.values(GR.nodes).filter(n=>n.re && n.re.test(t)).slice(0,3); } // 이 카드와 이어지는 문법 페이지
/* 예문 한 줄: "{S:I} {V:like} {O:coffee}." → 덩어리를 누르면 성분 이름이 나오고 그 페이지로 갈 수 있어요 */
function grSentence(mark, ko, nav, open){
  const box=el("div","grex"+(open?" open":"")), line=el("p","grline"), info=el("div","grinfo"); let cur=null; info.hidden=true;
  const re=/\{([A-Z]+)(?:>([a-z0-9-]+))?:([^}]+)\}/g; let m, last=0;
  const pick=(b,role,to,text)=>{ box.classList.add("open"); line.querySelectorAll(".grc").forEach(x=>x.classList.toggle("on",x===b)); cur=b;
    info.textContent=""; info.hidden=false; const R=GR_ROLE[role]||["",""], tn=GR.nodes[to||R[1]];
    const lab=el("span","grtag",R[0]); lab.dataset.r=role; info.append(lab, el("span","grsay",text));
    if(tn){ const go=el("button","grgo",`${tn.t} 자세히 ›`); go.type="button"; go.onclick=e=>{ e.stopPropagation(); nav(tn.id); }; info.append(go); } };
  while((m=re.exec(mark))){ if(m.index>last) line.append(document.createTextNode(mark.slice(last,m.index)));
    const [all,role,to,text]=m; const b=el("button","grc"); b.type="button"; b.dataset.r=role; b.append(el("span",null,text), el("small",null,(GR_ROLE[role]||[""])[0]));
    b.onclick=e=>{ e.stopPropagation(); pick(b,role,to,text); }; line.append(b); last=m.index+all.length; }
  if(last<mark.length){ const rest=mark.slice(last), lb=line.lastElementChild; if(lb && /^[.,!?]+$/.test(rest)) lb.firstChild.append(rest); else line.append(document.createTextNode(rest)); } // 마침표가 혼자 다음 줄로 떨어지지 않게
  box.append(line); if(ko) box.append(el("p","grko",ko)); box.append(info); return box;
}
/* 문법 지도 화면: 전체 구조를 접지 않고 한 장에 다 보여 줘요. 왼쪽 줄 = 주어·목적어·보어·수식어, 오른쪽 줄 = 동사.
   가지를 누르면 지도는 그대로 두고 아래 창에서 내용이 열려요. 한 번 본 가지는 옅게 칠해져요. */
const GR_COMP={subj:"S",verb:"V",obj:"O",comp:"C",mod:"M"};
const grHome=id=>{ for(const c of GR.nodes[GR.root].kids) for(const g of (GR.nodes[c].groups||[])){ if(g[1].includes(id)) return {c,g,h:null}; const h=g[1].find(k=>(GR.nodes[k].hub||[]).includes(id)); if(h) return {c,g,h}; } return null; }; // 이 가지가 어느 성분 · 어느 묶음 · 어느 품사 안에 있는지
/* 책 방식의 칸 하나: 규칙 한 줄 → 예문 · 틀린 말 · 낱말 목록 · 나란히 비교 */
function grSec([title,rule,rows]){ const w=el("div","grsec"); const h=(tag,cls,html)=>{ const e=el(tag,cls); e.innerHTML=html; return e; };
  if(rule) w.append(h("p","grrule",rule));
  for(const r of rows){
    if(r[0]==="e"){ const d=el("div","gre"); d.append(h("p","en",r[1])); if(r[2]) d.append(el("p","ko",r[2])); w.append(d); }
    else if(r[0]==="x"){ const d=el("div","grx"); d.append(h("p","no",r[1])); if(r[2]) d.append(el("p","ko",r[2])); w.append(d); }
    else if(r[0]==="l"){ const d=el("div","grl"); r[1].split(" · ").forEach(t=>d.append(h("span",null,t))); w.append(d); }
    else if(r[0]==="c"){ const t=el("div","grcmp"); t.append(el("b",null,r[1]), el("b",null,r[2])); r[3].forEach(([a,b])=>t.append(h("span",null,a), h("span",null,b))); w.append(t); } }
  return w; }
function grItems(n,nav){ const txt=h=>{ const p=el("p","grtxt"); p.innerHTML=h; return p; };
  if(n.sec) return n.sec.map((sc,i)=>({k:"s"+i, t:sc[0], make:()=>grSec(sc)}));
  if(n.f) return n.f.map(([t,note,exs],i)=>({k:"f"+i, t, make:()=>{ const w=el("div","grfx"); exs.forEach(([mk,ko])=>w.append(grSentence(mk,ko,nav,true))); if(note) w.append(el("p","grnote",note)); return w; }}));
  return (n.body||[]).map((t,i)=>({k:"p"+i, t:(n.pt||[])[i]||`포인트 ${i+1}`, make:()=>txt(t)})); }
const grSeen=()=>store.get(`bandup-grseen-${slug}`,[]);
let grMark=null; // 지도가 떠 있을 때: 열린 가지를 지도에 표시하는 함수
/* 가지 내용: 누른 동그라미 자리에서 화면 가득 확대돼서 열려요 */
function grSheet(id, from){
  const st=[], ov=el("div","grov"), box=el("div","grsheet"); ov.append(box); let open=null, cur=id;
  const calm=window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches;
  const origin=()=>{ const t= from && document.body.contains(from)? from : (cur && document.querySelector(`.grone [data-n="${cur}"]`)); if(!t) return "50% 40%"; const r=t.getBoundingClientRect(); return `${r.left+r.width/2}px ${r.top+r.height/2}px`; };
  const close=()=>{ document.removeEventListener("keydown",key); document.body.classList.remove("grlock"); if(grMark) grMark(null);
    if(calm){ ov.remove(); return; } from=null; ov.style.transformOrigin=origin(); ov.classList.remove("in"); ov.classList.add("out"); setTimeout(()=>ov.remove(),200); };
  const key=e=>{ if(e.key==="Escape") close(); };
  const go2=to=>{ const tn=GR.nodes[to]; if(!tn) return; if(tn.hub || !grHome(to)){ close(); if(grMark) grMark(to); return; } st.push(cur); open=null; draw(to); ov.scrollTop=0; };
  const draw=c=>{ cur=c; const n=GR.nodes[c], h=grHome(c); box.textContent=""; ov.dataset.r= h? GR_COMP[h.c] : "S";
    const seen=grSeen(); if(!seen.includes(c)){ seen.push(c); store.set(`bandup-grseen-${slug}`,seen); } if(grMark) grMark(c);
    const top=el("div","grtop"); const bk=el("button","back","‹ 뒤로"); bk.type="button"; bk.hidden=!st.length; bk.onclick=()=>{ open=null; draw(st.pop()); };
    const x=el("button","lx","✕"); x.type="button"; x.setAttribute("aria-label","닫기"); x.onclick=close; top.append(bk,x);
    const body=el("div","grin"); if(h) body.append(el("p","grwhere",[GR.nodes[h.c].t, h.h? GR.nodes[h.h].t : h.g[0]].join(" › ")));
    body.append(el("h2","grh",n.t)); if(!n.sec && !n.f) body.append(el("p","grldef",n.d));
    grItems(n,go2).forEach(it=>{ const sc=el("section","grpg"); sc.append(el("h3",null,it.t), it.make()); body.append(sc); });
    if(n.more && n.more.length){ const w=el("div","grmore"); n.more.forEach(m=>{ const b=el("button","grchip","→ "+(GR.nodes[m].k||GR.nodes[m].t)); b.type="button"; b.onclick=()=>go2(m); w.append(b); }); body.append(el("b","grsub","여기서 이어져요"), w); }
    box.append(top,body); };
  ov.style.transformOrigin=origin(); document.addEventListener("keydown",key); document.body.classList.add("grlock"); document.body.append(ov); draw(id); if(!calm) ov.classList.add("in");
}
let grAt={c:null,g:null,h:null,l:null,i:null}; // 마인드맵에서 지금 보고 있는 곳: 성분, 묶음 번호
/* 마인드맵: 가운데 동그라미와 그 둘레의 동그라미들. 둘레 것을 누르면 그것이 가운데로 오고 다음 단계가 둘러싸요. */
/* 마인드맵 한 장. sats 중 kids 가 있는 것은 누르면 그것이 위로 돌아가고, 그 바깥으로 세 번째 원이 펼쳐져요. */
function grRing(center, sats, tone, opt){
  opt=opt||{}; const NS="http://www.w3.org/2000/svg", st=el("div","grmm"); if(tone) st.dataset.r=tone; const N=sats.length, R= N>=10? 40 : N>=7? 38.5 : 37;
  st.classList.add(N>=10? "n3" : N>=7? "n2" : "n1");
  const svg=document.createElementNS(NS,"svg"); svg.setAttribute("viewBox","0 0 100 100"); svg.setAttribute("aria-hidden","true"); st.append(svg);
  const calm=window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches;
  const lines=[], btns=[];
  sats.forEach((s,i)=>{ const ln=document.createElementNS(NS,"line"); ln.setAttribute("x1","50"); ln.setAttribute("y1","50"); if(s.grp) ln.setAttribute("stroke-dasharray","1.2 1.2"); svg.append(ln); lines.push(ln);
    const b=el("button","grsat"+(s.on?" on":"")+(s.grp?" grp":"")+(s.hub?" hub":"")+(s.seen?" seen":"")+(s.kids?" bloom":"")); b.type="button"; b.style.animationDelay=(i*30)+"ms"; if(s.tone) b.dataset.r=s.tone; if(s.id) b.dataset.n=s.id;
    b.append(el("b",null,s.t)); if(s.sub) b.append(el("small",null,s.sub)); if(s.kids) b.setAttribute("aria-expanded","false");
    b.onclick=()=>{ if(s.kids) toggle(i); else s.go(b); }; st.append(b); btns.push(b); });
  let off=0, open=-1; const outer=[];
  const place=o=>{ off=o; sats.forEach((s,i)=>{ const a=(-90+360/N*i+o)*Math.PI/180, x=50+R*Math.cos(a), y=50+R*Math.sin(a); btns[i].style.left=x+"%"; btns[i].style.top=y+"%"; lines[i].setAttribute("x2",x.toFixed(2)); lines[i].setAttribute("y2",y.toFixed(2)); }); };
  const want=i=>{ if(i<0) return 0; let o=-360/N*i; o=((o%360)+540)%360-180; return o; }; // 이 가지가 맨 위(12시)에 오도록 돌리는 각도
  const clearOuter=()=>{ outer.splice(0).forEach(e=>e.remove()); };
  const room=on=>{ const set=()=>{ st.style.marginTop= on? Math.round(st.offsetWidth*.27)+"px" : ""; }; if(st.offsetWidth) set(); else requestAnimationFrame(set); }; // 펼친 가지가 들어갈 자리를 위에 만들어요
  const bloom=i=>{ clearOuter(); btns.forEach((b,j)=>{ b.classList.toggle("open",j===i); b.classList.toggle("dim",i>=0 && j!==i); if(sats[j].kids) b.setAttribute("aria-expanded",String(j===i)); });
    st.classList.toggle("bloomed",i>=0); room(i>=0); if(i<0) return;
    const kids=sats[i].kids, M=kids.length, sx=50, sy=50-R, D=30, span= M<=3? 110 : 140;
    kids.forEach((k,j)=>{ const t=(-90-span/2+span/(M-1||1)*j)*Math.PI/180, x=sx+D*Math.cos(t), y=sy+D*Math.sin(t);
      const ln=document.createElementNS(NS,"line"); ln.setAttribute("x1",sx); ln.setAttribute("y1",sy); ln.setAttribute("x2",x.toFixed(2)); ln.setAttribute("y2",y.toFixed(2)); ln.setAttribute("class","grol"); svg.append(ln); outer.push(ln);
      const b=el("button","grsat grout"+(k.seen?" seen":"")); b.type="button"; b.style.left=x+"%"; b.style.top=y+"%"; b.style.animationDelay=(j*40)+"ms"; if(k.id) b.dataset.n=k.id;
      b.append(el("b",null,k.t)); b.onclick=()=>k.go(b); st.append(b); outer.push(b); }); };
  const toggle=i=>{ const to= open===i? -1 : i; open=to; if(opt.onBloom) opt.onBloom(to); clearOuter(); btns.forEach(b=>b.classList.remove("open","dim")); st.classList.toggle("bloomed",to>=0); room(to>=0);
    const from=off, goal=want(to); let d=goal-from; if(d>180) d-=360; if(d<-180) d+=360;
    if(calm || !d){ place(from+d); bloom(to); return; }
    const t0=performance.now(), T=380, ease=x=>1-Math.pow(1-x,3);
    const step=now=>{ const p=Math.min(1,(now-t0)/T); place(from+d*ease(p)); if(p<1) requestAnimationFrame(step); else bloom(to); }; requestAnimationFrame(step); };
  const c=el(center.go? "button":"div","grctr"); if(center.go){ c.type="button"; c.onclick=center.go; c.setAttribute("aria-label",center.t+" · 한 단계 위로"); }
  if(center.up) c.append(el("small",null,center.up)); c.append(el("b",null,center.t)); st.append(c);
  const o0= opt.open!=null && opt.open>=0 && sats[opt.open] && sats[opt.open].kids? opt.open : -1; open=o0; place(want(o0)); if(o0>=0){ st.classList.add("bloomed","still"); bloom(o0); }
  return st;
}
function renderGrammar(app){
  if(!GR){ app.append(el("div","loading","문법 지도를 불러오는 중…")); grLoad().then(j=>{ if(j) render(); else { app.textContent=""; app.append(el("p","muted","문법 지도를 불러오지 못했어요. 인터넷 연결을 확인해 주세요.")); } }); return; }
  const back=el("button","back","‹ 홈"); back.type="button"; app.append(back);
  const head=el("div","phead"); app.append(head);
  const map=el("div","grone"); app.append(map);
  const comps=GR.nodes[GR.root].kids, calm=window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches;
  const ringG=(c,k)=>{ const gs=GR.nodes[c].groups, gi=gs.findIndex(g=>g[1].includes(k)); return (gi===0 || gs[gi][1].length===1)? null : gi; }; // 성분 바로 둘레에 있으면 null, 묶음 안이면 묶음 번호
  const nav=to=>{ const tn=GR.nodes[to]; if(!tn) return; const h=grHome(to);
    if(h) grAt={c:h.c, g:ringG(h.c, h.h||to), h: tn.hub? to : h.h, l:null, i:null};
    else if(comps.includes(to)) grAt={c:to,g:null,h:null,l:null,i:null}; else return;
    draw(); window.scrollTo(0,0); };
  const draw=(keep)=>{ map.textContent=""; head.textContent=""; const seen=new Set(grSeen()); const c=grAt.c, n=c && GR.nodes[c], g= n && grAt.g!=null? n.groups[grAt.g] : null, hb= grAt.h && GR.nodes[grAt.h], lf= grAt.l && GR.nodes[grAt.l];
    const upName= lf? (hb? hb.t : g? (g[2]||g[0]) : n.t) : hb? (g? (g[2]||g[0]) : n.t) : g? n.t : c? "뼈대" : null;
    const up= lf? (()=>{ grAt={...grAt,l:null,i:null}; draw(); }) : hb? (()=>{ grAt={...grAt,h:null}; draw(); }) : g? (()=>{ grAt={c,g:null,h:null,l:null,i:null}; draw(); }) : c? (()=>{ grAt={c:null,g:null,h:null,l:null,i:null}; draw(); }) : null;
    back.textContent= !c? "‹ 홈" : upName==="뼈대"? "‹ 문장 뼈대" : "‹ "+upName; back.onclick= up || (()=>go("home"));
    head.append(el("h1",null,"문법 지도"), el("p","lead", !c? "문장은 다섯 가지 성분으로 이루어져요." : (g||hb||lf)? [n.t, g && (g[2]||g[0]), hb && hb.t, lf && (lf.k||lf.t)].filter(Boolean).join(" › ") : `${n.t} · ${n.s}`));
    const sat=k=>{ const kn=GR.nodes[k]; if(kn.hub){ const done=kn.hub.filter(x=>seen.has(x)).length; return {id:k, t:kn.k||kn.t, sub: done? `${done}/${kn.hub.length}` : String(kn.hub.length), hub:true, go:()=>{ grAt={...grAt,h:k,l:null,i:null}; draw(); }}; }
      return {id:k, t:kn.k||kn.t, seen:seen.has(k), go:b=>grSheet(k,b)}; };
    if(!c){ map.append(grRing({t:"문장 뼈대"}, comps.map(k=>({t:GR.nodes[k].t, tone:GR_COMP[k], go:()=>{ grAt={c:k,g:null,h:null,l:null,i:null}; draw(); }})))); return; }
    if(hb){ map.append(grRing({t:hb.t, up:"‹ "+upName, go:up}, hb.hub.map(sat), GR_COMP[c]), el("p","grhint",`${hb.t}에서 배우는 문법이에요.`)); return; }
    if(g){ map.append(grRing({t:g[2]||g[0], up:"‹ "+n.t, go:up}, g[1].map(sat), GR_COMP[c])); return; }
    const sats=[]; n.groups.forEach((gr,i)=>{ if(i===0 || gr[1].length===1) gr[1].forEach(k=>sats.push(sat(k)));
      else { const done=gr[1].filter(k=>seen.has(k)).length; const o={t:gr[2]||gr[0], grp:true, sub: done? `${done}/${gr[1].length}` : String(gr[1].length), go:()=>{ grAt={c,g:i,h:null,l:null,i:null}; draw(); }};
        if(gr[3]) o.kids=gr[1].map(sat); sats.push(o); } });
    const bi= grAt.b!=null? sats.findIndex(x=>x.kids && x.t===grAt.b) : -1;
    map.append(grRing({t:n.t, up:"‹ 뼈대", go:up}, sats, GR_COMP[c], {open:bi, onBloom:j=>{ grAt.b= j>=0? sats[j].t : null; }}), el("p","grhint", sats.some(x=>x.kids)? "점선 동그라미 안에는 더 많은 가지가 있어요. + 표시는 누르면 그 자리에서 펼쳐져요." : "점선 동그라미 안에는 더 많은 가지가 들어 있어요."));
  };
  draw();
  grMark=id=>{ if(!document.body.contains(map)){ grMark=null; return; } if(!id){ draw(); return; } const tn=GR.nodes[id]; if(tn && (tn.hub || comps.includes(id))) nav(id); };
}
function grChips(c){ const ns=grFor(c).filter(n=>grHome(n.id)); if(!ns.length) return null; const w=el("div","grlinks"); w.append(el("span",null,"문법 지도"));
  ns.forEach(n=>{ const b=el("button","grchip",(n.k||n.t)+" ›"); b.type="button"; b.onclick=e=>{ e.stopPropagation(); grSheet(n.id,b); }; w.append(b); }); return w; }

/* ---------- 홈 ---------- */
const LIC={
  reading:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 6c-3-2-6-2-10-1v14c4-1 7-1 10 1 3-2 6-2 10-1V5c-4-1-7-1-10 1v14"/><path d="M5.5 9h3m7 0h3m-13 4h3"/></svg>',
  gram:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="9" y="3" width="6" height="5" rx="1.2"/><rect x="3" y="16" width="6" height="5" rx="1.2"/><rect x="15" y="16" width="6" height="5" rx="1.2"/><path d="M12 8v4M6 16v-2.5a1.5 1.5 0 0 1 1.5-1.5h9a1.5 1.5 0 0 1 1.5 1.5V16"/></svg>',
  cloud:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M7 18h10a4 4 0 0 0 .6-7.96A6 6 0 0 0 6.2 9.1 4.5 4.5 0 0 0 7 18z"/></svg>',
  spell:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 19l4-12 4 12M5.5 15h5"/><path d="M14 13l2.5 2.5L21 10"/></svg>',
  voc:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 5.5A2.5 2.5 0 0 1 6.5 3H20v15H6.5A2.5 2.5 0 0 0 4 20.5z"/><path d="M4 20.5A2.5 2.5 0 0 0 6.5 23H20v-5"/><path d="M9 8h7M9 11.5h5"/></svg>',
  mock:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="4" y="3" width="16" height="18" rx="2"/><path d="M8 8h8M8 12h8M8 16h5"/></svg>',
  bm:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 3.5l2.6 5.3 5.8.8-4.2 4.1 1 5.8L12 16.8l-5.2 2.7 1-5.8-4.2-4.1 5.8-.8z"/></svg>'
};
const BADGES=[3,7,14,30,50,100];
function secHead(title, right){ const h=el("div","sec-h"); h.append(el("b",null,title)); if(right) h.append(el("span",null,right)); return h; }
function listRow(icon, title, sub, onClick, href){
  const r=el(href? "a":"button","lrow2"); if(href){ r.href=href; r.target="_blank"; r.rel="noopener"; } else { r.type="button"; r.onclick=onClick; }
  const ic=el("span","lic"); ic.innerHTML=icon; const t=el("span","lt"); t.append(el("b",null,title), el("span",null,sub));
  r.append(ic,t,el("span","lchev","›")); return r;
}
function sendNotice(id,a){
  if(!(D.form && D.form.url)) return;
  try{ const u=new URL(D.form.url); const ids=[...u.searchParams.keys()].filter(k=>k.startsWith("entry."));
    const fd=new URLSearchParams(); fd.set(ids[0],slug); fd.set(ids[1],"notice"); fd.set(ids[2],JSON.stringify({id,ans:a,at:today()}));
    const to=D.form.url.split("/viewform")[0]+"/formResponse"; let sent=false;
    try{ sent=!!(navigator.sendBeacon && navigator.sendBeacon(to,fd)); }catch(_){ }
    if(!sent) fetch(to,{method:"POST",mode:"no-cors",body:fd,keepalive:true}).catch(()=>{});
  }catch(_){ }
}
function noticeBox(app){
  const N=NOTICE; if(!N || !N.id) return;
  if(N.to && N.to!=="all" && !(N.to||[]).includes(slug)) return;
  if(N.until && today()>N.until) return;
  const k=`bandup-notice-${slug}-${N.id}`; if(store.get(k,null)) return;
  const b=el("section","notice"); b.append(el("b",null,N.title||"선생님 공지"));
  if(N.text) b.append(el("p",null,N.text));
  const row=el("div","notice-r");
  const ans=(a,label)=>{ store.set(k,a); sendNotice(N.id,a); render(); };
  (N.buttons||[["yes","확인했어요"]]).forEach(([v,l],i)=>{ const bt=el("button","btn"+(i===0?" primary":""),l); bt.type="button";
    bt.onclick=()=>ans(v,l); row.append(bt); });
  b.append(row); app.append(b);
}
function studyGuide(app){
  if(D.noGuide || (D.group==="ielts" && !D.showGuide)) return; // 학생 파일에 "noGuide": true 면 숨김
  const steps=[
    [D.dailyFrom==="sessions"? "오늘의 복습으로 배운 문장 복습하기" : "오늘의 복습으로 일상 영어 공부하기", D.dailyFrom==="sessions"? "지금까지 배운 스피킹 매트릭스 문장 중 매일 10개를 랜덤으로 소리 내 말해 봐요" : "매일 바뀌는 생활 영어 문장 10개를 소리 내 말해 봐요",()=>{ go("review",{extra:false}); }],
    ["그 외","시간이 더 있으면 골라서 해요. 철자 탭에서 단어 듣고 쓰기, 아이디어 탭에서 Part 1·2·3 질문별 단어와 답변 재료 보기, 내 단어장 외우기, 오늘의 복습까지!",null,null,[["철자",()=>go("words")],["아이디어",()=>go("ideas")],["내 단어장",()=>{ vcState=null; vcAdd=false; vcOcr=null; go("vocab"); }],["오늘의 복습",()=>{ const due=dueCards().length; go("review",{extra:!due, ids:reviewQueue(!due)}); }]]]];
  const sec=el("section","sec sguide"); sec.append(secHead("오늘의 공부 순서","위에서부터 차례대로"));
  const box=el("div","box list2");
  steps.forEach(([title,sub,fn,href,chips],i)=>{
    if(chips){ const r=el("div","lrow2 sg-row sg-more"); const t=el("span","lt"); t.append(el("b",null,title), el("span",null,sub));
      const cr=el("span","sg-chips"); chips.forEach(([lab,f])=>{ const c=el("button","sg-chip",lab); c.type="button"; c.onclick=f; cr.append(c); }); t.append(cr);
      r.append(el("span","sg-n",String(i+1)),t); box.append(r); return; }
    const r=el(href? "a":"button","lrow2 sg-row"); if(href){ r.href=href; r.target="_blank"; r.rel="noopener"; } else { r.type="button"; r.onclick=fn; }
    const t=el("span","lt"); t.append(el("b",null,title), el("span",null,sub));
    r.append(el("span","sg-n",String(i+1)),t,el("span","lchev","›")); box.append(r); });
  sec.append(box); app.append(sec);
}
let deferredInstall=null;
window.addEventListener("beforeinstallprompt",e=>{ e.preventDefault(); deferredInstall=e; const h=document.querySelector(".instbar"); if(!h && typeof render==="function" && document.querySelector(".guidelink")) render(); });
window.addEventListener("appinstalled",()=>{ deferredInstall=null; const h=document.querySelector(".instbar"); if(h) h.remove(); });
function installBar(app){
  if((window.matchMedia&&matchMedia("(display-mode: standalone)").matches) || navigator.standalone || D.noInstall) return;
  const ua=navigator.userAgent||"";
  if(/KAKAOTALK/i.test(ua)){ const b=el("div","instbar"); b.append(el("span",null,"카카오톡 안에서는 앱 설치가 안 돼요. 브라우저로 열어서 설치해 주세요."));
    const a=el("a","instbtn","브라우저로 열기"); a.href="kakaotalk://web/openExternal?url="+encodeURIComponent(location.href); b.append(a); app.append(b); return; }
  if(deferredInstall){ const b=el("div","instbar"); b.append(el("span",null,"밴드업을 홈 화면에 앱으로 설치할 수 있어요."));
    const a=el("button","instbtn","앱 설치하기"); a.type="button"; a.onclick=async()=>{ const ev=deferredInstall; if(!ev) return; ev.prompt(); try{ await ev.userChoice; }catch(_){} deferredInstall=null; b.remove(); }; b.append(a); app.append(b); }
}

/* ── 문법 분석기 (학생 파일에 "gparse": true 인 앱만) ── */
let GMR={text:"",A:null,msg:"",err:false,busy:false};
/* 색은 성분마다 고정: 주어 보라, 동사 주황, 간접목적어 초록, 목적어·직접목적어 청록, 보어 분홍, 수식어·접속사 회색 */
const GR_ROLES = { S:"주어", V:"동사", IO:"간접목적어", DO:"직접목적어", O:"목적어", C:"주격 보어", OC:"목적격 보어", M:"수식어", CONJ:"접속사" };
const GR_PHRASES = "한 단어|명사구|동사구|형용사구|부사구|전치사구|to부정사구|동명사구|분사구|명사절|부사절|관계절|병렬구조".split("|");
const GR_POS = "명사|고유명사|대명사|동사|조동사|형용사|부사|전치사|접속사|관사|한정사|소유한정사|관계대명사|관계부사|의문사|부정사 표지|동명사|현재분사|과거분사|불변화사|감탄사|수사".split("|");
const GR_COL={S:"S",V:"V",IO:"IO",DO:"DO",O:"DO",C:"C",OC:"C",M:"M",CONJ:"M"};
const GR_SAMPLE={ko:"그 젊은 선생님은 어제 학생들에게 어려운 시험을 냈어요.",chunks:[
 {text:"The young teacher",ko:"그 젊은 선생님은",role:"S",role_ko:"주어",phrase_ko:"명사구",words:[{w:"The",pos_ko:"관사",note:"teacher를 특정해요"},{w:"young",pos_ko:"형용사",note:"teacher를 꾸며요"},{w:"teacher",pos_ko:"명사",head:true,note:"주어의 중심 단어예요"}]},
 {text:"gave",ko:"주었다",role:"V",role_ko:"동사",phrase_ko:"한 단어",words:[{w:"gave",pos_ko:"동사",head:true,note:"give의 과거형, 목적어 두 개를 받아요"}]},
 {text:"her students",ko:"그녀의 학생들에게",role:"IO",role_ko:"간접목적어",phrase_ko:"명사구",words:[{w:"her",pos_ko:"소유한정사",note:"누구의 학생인지 알려 줘요"},{w:"students",pos_ko:"명사",head:true,note:"받는 사람이에요"}]},
 {text:"a difficult test",ko:"어려운 시험을",role:"DO",role_ko:"직접목적어",phrase_ko:"명사구",words:[{w:"a",pos_ko:"관사",note:"하나의 test"},{w:"difficult",pos_ko:"형용사",note:"test를 꾸며요"},{w:"test",pos_ko:"명사",head:true,note:"주어진 것이에요"}]},
 {text:"yesterday",ko:"어제",role:"M",role_ko:"수식어",phrase_ko:"한 단어",words:[{w:"yesterday",pos_ko:"부사",head:true,note:"동사 gave를 꾸며요 (언제)"}]}]};
const grTokens = s => (s.replace(/’/g, "'").replace(/(n't|'(?:m|s|re|ve|ll|d))\b/gi, " $1")
  .match(/'?[\p{L}\p{N}]+(?:['-][\p{L}\p{N}]+)*/gu) ?? []).join(" ");
function grValid(A,text){
  if(typeof A?.ko!=="string" || !A.ko.trim() || !Array.isArray(A.chunks) || !A.chunks.length) return false;
  if(!/[가-힣]/.test(A.ko)) return false; // 해석이 영어 그대로 오면 버려요
  return A.chunks.every(c=>{
    if(typeof c?.text!=="string" || typeof c.role!=="string" || !Object.hasOwn(GR_ROLES,c.role) ||
       !GR_PHRASES.includes(c.phrase_ko) || !Array.isArray(c.words) || !c.words.length ||
       (c.words.length===1)!==(c.phrase_ko==="한 단어")) return false;
    const head=c.words.find(w=>w?.head===true);
    if(!head || (c.role==="V" && (!["한 단어","동사구"].includes(c.phrase_ko) ||
       !["동사","조동사","현재분사","과거분사"].includes(head.pos_ko))) ||
       (c.role==="CONJ" && !["접속사","부사"].includes(head.pos_ko))) return false;
    return c.words.every(w=>typeof w?.w==="string" && grTokens(w.w) && !/\s/.test(w.w) && GR_POS.includes(w.pos_ko) &&
      (w.head===undefined || typeof w.head==="boolean") && (w.note==null || typeof w.note==="string")) &&
      c.words.filter(w=>w.head).length===1 && grTokens(c.text)===grTokens(c.words.map(w=>w.w).join(" "));
  }) && grTokens(A.chunks.map(c=>c.text).join(" "))===grTokens(text) && (A.loose===true || grOneVerb(A)); // loose: 절 나누기만 확실하지 않은 답
}
// 연결어로 절을 나눠요. "When she left, I cried"처럼 연결어가 앞에 오면 두 번째 주어에서 나눠요.
function grClauses(chunks){
  const clauses=[];
  let clause=[], leading=false;
  for(const c of chunks){
    if(c.role==="CONJ" || (leading && c.role==="S" && clause.some(x=>x.role==="S") && clause.some(x=>x.role==="V"))){
      if(clause.length) clauses.push(clause);
      leading=c===chunks[0] && c.role==="CONJ";
      clause=[];
    }
    if(c.role!=="CONJ") clause.push(c);
  }
  if(clause.length) clauses.push(clause);
  return clauses;
}
function grOneVerb(A){
  return grClauses(A.chunks).every(clause=>{
    const sv=clause.filter(c=>c.role==="S" || c.role==="V");
    const inverted=sv.map(c=>c.role).join("")==="VSV" && sv[0].words.some(w=>w.head && w.pos_ko==="조동사");
    const has=r=>clause.some(c=>c.role===r);
    if((has("O") && (has("IO") || has("DO"))) || (has("IO") && !has("DO"))) return false; // 목적어가 주절 밖(분사구문 안 등)에서 새어 나온 분석
    return ["S","O","DO","IO"].every(r=>clause.filter(c=>c.role===r).length<=1) &&
      (inverted || sv.filter(c=>c.role==="V").length<=1);
  });
}
function grLabels(chunks){
  const labels=chunks.map(c=>({...c,label:GR_ROLES[c.role]}));
  const pairs=grClauses(labels).filter(cl=>cl.some(c=>c.role==="S") && cl.some(c=>c.role==="V"));
  if(pairs.length>1) pairs.forEach((cl,i)=>{
    for(const c of cl) if(c.role==="S" || c.role==="V") c.label+=i+1;
  });
  return labels;
}
/* 화면에 보일 덩어리 글자: 원래 문장에서 쉼표·마침표까지 그대로 가져와요 (AI 답에는 문장부호가 빠져 있어요) */
function grPunct(A,text){
  const an=/[\p{L}\p{N}]/u, cnt=s=>[...String(s)].filter(ch=>an.test(ch)).length;
  if(A.chunks.reduce((n,c)=>n+cnt(c.text),0)!==cnt(text)) return;
  const T=[...text]; let i=0;
  A.chunks.forEach(c=>{ let need=cnt(c.text), st=-1, en=-1;
    while(i<T.length && need>0){ if(an.test(T[i])){ if(st<0) st=i; en=i; need--; } i++; }
    if(st<0) return;
    while(i<T.length && !/\s/.test(T[i]) && !an.test(T[i])){ en=i; i++; } // 바로 붙은 , . ! ? " 등
    c.show=T.slice(st,en+1).join(""); });
}
/* 덩어리 안의 작은 묶음(parts): AI가 준 묶음이 단어 수와 맞을 때만 써요. 안 맞으면 예전처럼 단어를 바로 보여 줘요. */
function grParts(c){
  const P=c.parts, n=c.words.length; if(!Array.isArray(P) || P.length<2 || P.length>=n) return null;
  let at=0; const out=[];
  for(const p of P){ const k=p&&p.n; if(!Number.isInteger(k) || k<1 || at+k>n) return null;
    const ws=c.words.slice(at,at+k), text=ws.map(w=>w.w).join(" ").replace(/ (n't|'\w+)/g,"$1");
    out.push({from:at,n:k,ws,text,ko:typeof p.ko==="string"?p.ko:"",single:k===1,head:ws.some(w=>w.head),
      label:k===1? ws[0].pos_ko : [typeof p.phrase_ko==="string"?p.phrase_ko:"", typeof p.func_ko==="string"?p.func_ko:""].filter(Boolean).join(" · ")||"묶음"}); at+=k; }
  return at===n? out : null;
}
function grDraw(host, A, note){
  // 아래 설명은 개별 단어를 선택했을 때만 보여 줘요.
  const clearNote=()=>{ note.textContent=""; note.hidden=true; };
  clearNote();
  const NS="http://www.w3.org/2000/svg", FF=getComputedStyle(document.body).fontFamily||"sans-serif";
  const S=(n,a,p,t)=>{ const e=document.createElementNS(NS,n); for(const k in a) e.setAttribute(k,a[k]); if(t!=null) e.textContent=t; p.appendChild(e); return e; };
  const cv=document.createElement("canvas").getContext("2d"), mw=(t,f)=>{ cv.font=f+" "+FF; return cv.measureText(String(t)).width; };
  const T=(p,cls,x,y,t,fill)=>{ const e=S("text",{class:cls,x,y,"text-anchor":"middle","dominant-baseline":"central"},p,t); if(fill) e.style.fill=fill; return e; };
  const key=(g,fn)=>{ g.onclick=fn; g.onkeydown=e=>{ if(e.key==="Enter"||e.key===" "){ e.preventDefault(); fn(e); } }; };
  /* 글자를 78%까지 줄여 보고, 그래도 넘치면 다음 줄로. 긴 덩어리는 덩어리 안에서도 줄을 바꿔요. */
  host.textContent=""; const sets=[], GAP=6, SY=178, LH=40, PH=44, PAD=8, LS=24, VG=8, cw0=Math.max(280,host.clientWidth||680), avail=cw0/0.78, TW=avail-44, BW=avail-20-PAD*2;
  const wrapT=(t,f,max)=>{ const out=[]; let cur=""; for(const w of String(t).split(" ")){ const n=cur?cur+" "+w:w; if(cur && mw(n,f)>max){ out.push(cur); cur=w; } else cur=n; } if(cur) out.push(cur); return out; };
  /* 칸들을 max 너비 안에서 여러 줄로 놓아요 */
  const flow=(ws,max)=>{ const lines=[]; let L=[], x=0; ws.forEach((w,idx)=>{ if(L.length && x+w>max){ lines.push({it:L,w:x-6}); L=[]; x=0; } L.push({idx,x,w}); x+=w+6; }); if(L.length) lines.push({it:L,w:x-6});
    const W=Math.max(...lines.map(l=>l.w)); lines.forEach(l=>{ const off=(W-l.w)/2; l.it.forEach(b=>{ b.x+=off; }); }); return {lines,W,n:lines.length}; };
  const bh=(F,h)=>F.n*h+(F.n-1)*VG;
  const plan=C=>{ const tl=C.map(c=>wrapT(c.show||c.text,"600 17px",TW));
    const cw=C.map((c,i)=>Math.max(Math.max(...tl[i].map(t=>mw(t,"600 17px")))+24,mw(c.label,"700 14px")+10,mw(c.ko||"","12px")+10)), tot=cw.reduce((a,b)=>a+b,0)+GAP*(C.length-1);
    const lay=C.map((c,i)=>{ const lws=c.words.map(w=>Math.max(60,mw(w.w,"600 14.5px")+22,mw(w.pos_ko,"12px")+18)), pw=mw(c.phrase_ko,"700 11.5px")+20;
      const parts=grParts(c), pws=parts? parts.map(p=>Math.min(BW,Math.max(64,mw(p.text,"600 14.5px")+22,mw((p.single?"":"＋ ")+p.label,"12px")+18))) : null;
      const F1=flow(parts?pws:lws,BW), F2=parts? parts.map(p=>p.single?null:flow(lws.slice(p.from,p.from+p.n),BW)) : null;
      return {lws,pw,parts,pws,F1,F2,fw:Math.max(F1.W+PAD*2,pw+16,...(F2? F2.filter(Boolean).map(f=>f.W+PAD*2) : [])),up:i%2===0,lines:tl[i]}; });
    const cxs=[]; let xx=0; cw.forEach(w=>{ cxs.push(xx+w/2); xx+=w+GAP; });
    const rowW=Math.max(tot,...lay.map(L=>L.fw)); lay.forEach((L,i)=>{ L.left=Math.max(0,Math.min(cxs[i]-L.fw/2,rowW-L.fw)); });
    return {C,cw,cxs,lay,tot,lo:-10,hi:rowW+10,X:(Math.max(...tl.map(l=>l.length))-1)*LS}; };
  const rows=[]; let cur=[];
  grLabels(A.chunks).forEach(c=>{ const t=plan(cur.concat([c])); if(cur.length && t.tot>avail-20){ rows.push(plan(cur)); cur=[c]; } else cur=cur.concat([c]); });
  if(cur.length) rows.push(plan(cur));
  const sc=Math.min(1, cw0/Math.max(...rows.map(R=>R.hi-R.lo))); // 모든 줄을 같은 비율로 줄여요 (옆으로 밀지 않게)
  rows.forEach(R=>{ const W=R.hi-R.lo, X=R.X, svg=document.createElementNS(NS,"svg"), OP=new Map(), EXT=[], SET=[]; svg.setAttribute("role","img"); svg.setAttribute("aria-label","문장 분석 그림");
    /* 접혀 있을 땐 문장 줄만큼만 자리를 차지해서 줄끼리 바로 이어져요. 펼친 쪽(위·아래)과 펼친 만큼만 늘어나요. */
    const fit=()=>{ let y0=SY-8, y1=SY+82+X; OP.forEach((lv,i)=>{ const e=EXT[i](lv); y0=Math.min(y0,e[0]); y1=Math.max(y1,e[1]); });
      svg.setAttribute("viewBox",`${R.lo} ${y0} ${W} ${y1-y0}`); svg.style.width=(W*sc)+"px"; svg.style.maxWidth="100%"; svg.style.height="auto"; };
    fit(); host.appendChild(svg);
    const deep=S("g",{},svg), front=S("g",{},svg);
    R.C.forEach((c,i)=>{ const k=GR_COL[c.role], bg=`var(--g${k}-b)`, fg=`var(--g${k}-t)`, L=R.lay[i], w=R.cw[i], cx=R.cxs[i], P=L.parts, F1=L.F1, up=L.up;
      const RH=P?PH:LH, H1=bh(F1,RH), lT=up?106-H1:306+X, e0=up?SY-2:SY+76+X, l0=up?lT+H1:lT, mid=(e0+l0)/2;
      const bw=F1.W+PAD*2, bx=L.left+(L.fw-bw)/2, bcx=bx+bw/2, dy=up?10:-10;
      const g=S("g",{class:"gzbr"},deep), band=S("g",{class:"gzband"},g), under=S("g",{},g);
      S("rect",{x:bx,y:lT-PAD,width:bw,height:H1+PAD*2,rx:14,fill:bg,"fill-opacity":.45,stroke:fg,"stroke-opacity":.35,"stroke-width":1,"stroke-dasharray":"3 4"},band);
      const pos=[]; F1.lines.forEach((ln,r)=>ln.it.forEach(b=>{ pos[b.idx]={x:bx+PAD+b.x,y:lT+r*(RH+VG),w:b.w}; }));
      const link=(par,cls,x0,y0,x1,y1,hd)=>{ const m=(y0+y1)/2; S("path",{class:cls,pathLength:1,d:`M${x0} ${y0} C${x0} ${m} ${x1} ${m} ${x1} ${y1}`,fill:"none",stroke:fg,"stroke-width":hd?2:1.25,"stroke-opacity":hd?.9:.5,"stroke-linecap":"round"},par); };
      if(F1.n>1) link(under,"gzln",cx,e0,bcx,up?lT+H1+PAD:lT-PAD,true); // 여러 줄이면 묶음 띠까지만 한 줄로 이어요
      const say=wd=>ev=>{ if(ev) ev.stopPropagation(); note.hidden=false; note.textContent=`${wd.w}${wd.ko?" ("+wd.ko+")":""} — ${wd.pos_ko}${wd.head?" · 핵심 단어":""}${wd.note?": "+wd.note:""}`; };
      const leafAt=(par,cls,x,y,lw,wd,j)=>{ const leaf=S("g",{class:cls,tabindex:0,role:"button"},par); leaf.style.setProperty("--d",(140+Math.min(j,8)*70)+"ms"); leaf.style.setProperty("--dy",dy+"px");
        S("rect",{x,y,width:lw,height:LH,rx:10,fill:wd.head?bg:"var(--surface)",stroke:fg,"stroke-opacity":wd.head?.9:.3,"stroke-width":wd.head?1.5:1},leaf);
        T(leaf,"gzlw",x+lw/2,y+13,wd.w,wd.head?fg:null); T(leaf,"gzlp",x+lw/2,y+29,wd.pos_ko,wd.head?fg:null); key(leaf,say(wd)); return leaf; };
      const subs=[]; let cur2=null;
      const closeSubs=()=>{ subs.forEach(s=>{ s.g2.classList.remove("open"); s.lb.textContent="＋ "+s.label; }); cur2=null; };
      if(!P) c.words.forEach((wd,j)=>{ const p=pos[j]; if(F1.n===1) link(under,"gzln",cx,e0,p.x+p.w/2,l0,wd.head); leafAt(g,"gzleaf",p.x,p.y,p.w,wd,j); });
      else P.forEach((pt,j)=>{ /* 두 단계: 먼저 작은 묶음, 묶음을 누르면 그 안의 단어 (한 번에 한 묶음만) */
          const p=pos[j], pc=p.x+p.w/2;
          if(F1.n===1) link(under,"gzln",cx,e0,pc,l0,pt.head);
          let sub=null;
          if(!pt.single){ const g2=S("g",{class:"gzbr2"},under), F2=L.F2[j], H2=bh(F2,LH), T2=up?lT-56-H2:lT+H1+58;
            const x2=Math.max(L.left+PAD,Math.min(pc-F2.W/2,L.left+L.fw-PAD-F2.W)), from=up?p.y:p.y+PH, to=up?T2+H2:T2;
            if(F2.n>1){ S("rect",{class:"gzband2",x:x2-PAD,y:T2-PAD,width:F2.W+PAD*2,height:H2+PAD*2,rx:14,fill:bg,"fill-opacity":.3,stroke:fg,"stroke-opacity":.3,"stroke-width":1,"stroke-dasharray":"3 4"},g2);
              link(g2,"gzln2",pc,from,x2+F2.W/2,up?T2+H2+PAD:T2-PAD,true); }
            F2.lines.forEach((ln,r)=>ln.it.forEach(b=>{ const wd=pt.ws[b.idx], lx=x2+b.x;
              if(F2.n===1) link(g2,"gzln2",pc,from,lx+b.w/2,to,wd.head);
              leafAt(g2,"gzleaf2",lx,T2+r*(LH+VG),b.w,wd,b.idx); }));
            sub={g2,label:pt.label,ext:up?T2-PAD-6:T2+H2+PAD+6}; subs.push(sub); }
          const box=S("g",{class:"gzleaf gzpart",tabindex:0,role:"button"},g); box.style.setProperty("--d",(140+j*70)+"ms"); box.style.setProperty("--dy",dy+"px");
          S("rect",{x:p.x,y:p.y,width:p.w,height:PH,rx:10,fill:pt.head?bg:"var(--surface)",stroke:fg,"stroke-opacity":pt.single?.3:.8,"stroke-width":pt.single?1:1.5},box);
          let tx=pt.text; if(mw(tx,"600 14.5px")>p.w-16){ while(tx.length>4 && mw(tx+"…","600 14.5px")>p.w-16) tx=tx.slice(0,-1); tx+="…"; }
          T(box,"gzlw",pc,p.y+15,tx,pt.head?fg:null); const lb=T(box,"gzlp",pc,p.y+32,(pt.single?"":"＋ ")+pt.label,pt.head?fg:null);
          if(pt.single) key(box,say(pt.ws[0]));
          else{ sub.lb=lb; key(box,ev=>{ if(ev) ev.stopPropagation(); const o=cur2!==sub; closeSubs(); if(o){ sub.g2.classList.add("open"); lb.textContent="－ "+pt.label; cur2=sub; }
            if(OP.has(i)){ OP.set(i,cur2?2:1); fit(); } clearNote(); }); } });
      EXT[i]=lv=>[up?(lv===2&&cur2?cur2.ext:lT-34):SY-8, up?SY+82+X:(lv===2&&cur2?cur2.ext:lT+H1+40)];
      const py=up?lT-PAD-13:lT+H1+PAD+13; /* 구 이름표는 띠 바깥에 둬서 칸과 안 겹치게 */
      S("rect",{x:bcx-L.pw/2,y:py-10,width:L.pw,height:20,rx:10,fill:"var(--surface)",stroke:fg,"stroke-opacity":.5,"stroke-width":1},band); T(band,"gzpl",bcx,py,c.phrase_ko,fg);
      const p=S("g",{class:"gzph",tabindex:0,role:"button"},front);
      S("rect",{x:cx-w/2,y:SY,width:w,height:76+X,fill:"transparent"},p); // 이름·뜻을 눌러도 펼쳐지게
      S("rect",{class:"gzhl",x:cx-w/2,y:SY,width:w,height:34+X,rx:8,fill:bg,stroke:fg,"stroke-width":1.5,"stroke-opacity":0},p);
      L.lines.forEach((t,q)=>T(p,"gzsent",cx,SY+17+X/2+(q-(L.lines.length-1)/2)*LS,t,fg)); T(p,"gzrk",cx,SY+48+X,c.label,fg); if(c.ko) T(p,"gzko",cx,SY+66+X,c.ko);
      const set=o=>{ if(o) R.lay.forEach((M,j)=>{ if(j!==i && OP.has(j) && M.up===up && M.left<L.left+L.fw+12 && L.left<M.left+M.fw+12) SET[j](false); }); // 같은 쪽에서 겹치는 건 닫아요
        clearNote();
        g.classList.toggle("open",o); p.classList.toggle("on",o);
        if(o) OP.set(i,1); else{ OP.delete(i); closeSubs(); }
        fit(); }; sets.push(set); SET[i]=set;
      key(p,()=>set(!g.classList.contains("open"))); }); });
  return sets;
}
// 학생별로 최근 분석을 기기에만 보관해요. 저장 공간이 부족해도 현재 페이지에서는 재사용해요.
let grCache;
/* 분석 API와 검증기는 요청 한 건에 문장 하나만 처리한다. */
function grSentences(raw){
  const out=[];
  for(const paragraph of raw.trim().split(/\n\s*\n|\r?\n(?=\s*["“(]?[A-Z])/)){
    const s=paragraph.replace(/\s+/g," ").trim();
    if(!s) continue;
    let from=0;
    for(const m of s.matchAll(/[.!?]+["'”’)\]]*(?=\s|$)/g)){
      const end=m.index+m[0].length, left=s.slice(from,end).trim(), rest=s.slice(end).trimStart();
      if(!rest)break;
      if(m[0]==="."){
        if(/\b(?:Mr|Mrs|Ms|Dr|Prof|Rev|Sr|Jr|St|Mt|No|Fig|vs|e\.g|i\.e)\.$/i.test(left))continue;
        if(/(?:^|\s)[A-Z]\.$/.test(left)&&/^[A-Z]/.test(rest))continue;
        if(/\b(?:[A-Za-z]\.){2,}$/.test(left)&&!/^(?:I|It|She|He|We|You|They|The|This|That|There|Then|But|However|When|What|How|Why|Do|Is|Are)\b/.test(rest))continue;
      }
      if((/["”’]$/.test(left)||m[0].startsWith("..."))&&/^[a-z]/.test(rest))continue;
      if(grTokens(left)){out.push(left);from=end;}
    }
    const tail=s.slice(from).trim();if(tail)out.push(tail);
  }
  return out;
}
// 종속접속사는 뒤 절에 남겨야 조건·시간이 해석에도 반영된다. 임의의 단어에서 자르지 않는다.
function grClausePair(text){
  const fits=t=>t.length<=300 && grTokens(t).split(" ").length>=2;
  const pairs=[];
  for(const m of text.matchAll(/\s+(?=(?:even though|as soon as|unless|whenever|whereas|although|because|while|until|when|before|after|since|if|but|and|or)\s+)/gi)){
    const a=text.slice(0,m.index), b=text.slice(m.index).trimStart();
    if(!fits(a)||!fits(b)||grTokens(b).split(" ").length<3)continue;
    if(/^(?:and|or|but|after|before|since)\s/i.test(b)&&!/^\w+\s+(?:i|you|he|she|it|we|they|there|this|that|the|a|an|my|your|his|her|our|their)\b/i.test(b))continue;
    pairs.push({a,b,weight:Math.abs(a.length-b.length)+(/^(and|or|but)\b/i.test(b)?text.length:0)});
  }
  if(!pairs.length)return null;
  const {a,b}=pairs.sort((x,y)=>x.weight-y.weight)[0];
  return [a,b];
}
// 목적어가 없는 연결동사 문장에서 형용사를 보충하는 to부정사를 목적격 보어로 표시하지 않는다.
// 원문과 저장된 응답은 그대로 두고, 분석 그림의 상위 묶음만 정리한다.
function grDisplayChunks(chunks){
  const join=new Set();
  for(const clause of grClauses(chunks)){
    if(clause.some(c=>["O","IO","DO"].includes(c.role)))continue;
    for(let i=1;i<clause.length;i++){
      const adj=clause[i-1],inf=clause[i];
      if(adj.role!=="C"||inf.role!=="OC"||!adj.words.some(w=>w.head&&w.pos_ko==="형용사"))continue;
      if(inf.words[0]?.w.toLowerCase()!=="to"||!inf.words.slice(1).some(w=>w.pos_ko==="동사"))continue;
      if(!clause.slice(0,i-1).some(c=>c.role==="V"&&c.words.some(w=>/^(?:am|is|are|was|were|be|been|being|'m|'s|'re|feel|feels|felt|seem|seems|seemed|appear|appears|appeared|become|becomes|became|look|looks|looked|remain|remains|remained)$/i.test(w.w))))continue;
      join.add(inf);
    }
  }
  const out=[];
  for(const c of chunks){
    if(!join.has(c)){out.push({...c});continue;}
    const adj=out[out.length-1];
    adj.parts=[
      {n:adj.words.length,phrase_ko:adj.phrase_ko,func_ko:"보어",ko:adj.ko},
      {n:c.words.length,phrase_ko:"to부정사구",func_ko:"형용사 보충",ko:c.ko}
    ];
    adj.text+=" "+c.text;
    adj.phrase_ko="형용사구";
    adj.words=adj.words.concat(c.words.map((w,i)=>({...w,head:false,
      pos_ko:i===0?"부정사 표지":w.pos_ko,
      note:i===0?"형용사의 내용을 보충하는 to부정사를 이끌어요.":w.note})));
    adj.ko=[adj.ko,c.ko].filter(Boolean).join(" · ");
  }
  return out;
}
// 두 문법 화면에서 같은 원인에는 같은 안내를 보여 줘요.
function grErrorMessage(code,seconds){
  switch(code){
    case "parse_rate_limit": case "http 429":
      if(Number.isInteger(seconds)&&seconds>0&&seconds<=86400){
        const wait=seconds<60?seconds+"초":Math.ceil(seconds/60)+"분";
        return "AI 분석 요청 한도에 도달했어요. "+wait+" 후에 다시 시도해 주세요.";
      }
      return "AI 분석 요청 한도에 도달했어요. 잠시 후 다시 시도해 주세요.";
    case "parse_daily_limit": return "오늘 밴드업 전체의 문법 분석 한도를 다 썼어요. 내일 다시 시도해 주세요.";
    case "daily_limit": return "오늘 사용할 수 있는 문법 분석 횟수를 다 썼어요. 내일 다시 시도해 주세요.";
    case "invalid_analysis": return "AI가 원문에 맞는 분석 결과를 완성하지 못했어요. 다시 시도하거나 문장을 나눠 보세요.";
    case "parse_too_large": return "한 번에 분석하기엔 문장이 길어요. 짧게 나눠서 시도해 주세요.";
    case "too_long_text": return "한 문장이 300자를 넘어요. 문장을 더 짧게 나눠 주세요.";
    case "bad_text": case "no_text": return "분석할 영어 문장을 입력해 주세요.";
    case "busy": return "문법 분석을 마치지 못했어요. 잠시 후 다시 시도해 주세요.";
    case "failed": case "parse_unavailable": case "server_not_ready": case "not_found":
    case "http 404": case "http 500": case "http 502": case "http 503": case "http 504":
      return "문법 분석 서버에 연결할 수 없어요. 잠시 후 다시 시도해 주세요.";
    default: return aiErrMsg(new Error(code));
  }
}
const grBatch={text:"",rows:[],job:null,paint:null};
// 공통 화면은 한 번에 한 문장만 보내고 분당 한도에 막힌 문장에서 한 번만 재개해요.
async function grSequentialRequest(send,job,active,report){
  const pause=async seconds=>{
    const until=Date.now()+seconds*1000;
    while(active()&&Date.now()<until){
      const left=until-Date.now();
      report("AI 요청 한도에 도달했어요. "+Math.ceil(left/1000)+"초 후 이 문장부터 이어서 분석해요.");
      await new Promise(ok=>setTimeout(ok,Math.min(1000,left)));
    }
  };
  if(job.sent)await new Promise(ok=>setTimeout(ok,700));
  for(let attempt=0;attempt<2;attempt++){
    if(!active())throw new Error("cancelled");
    job.sent=true;
    report("분석하는 중…");
    try{return await send();}
    catch(e){
      if(attempt||!["parse_rate_limit","http 429"].includes(e?.message))throw e;
      const delay=Number.isInteger(e.retryAfter)&&e.retryAfter>0?e.retryAfter:60;
      if(delay>60)throw e;
      await pause(delay);
    }
  }
}
let grBank=null;
async function grExample(text){
  if(!grBank) grBank=await fetch("data/grammar-ex.json",{cache:"no-cache"}).then(r=>r.ok? r.json():{}).catch(()=>({}));
  const x=Object.values(grBank).find(e=>e.sentence===text); return x? structuredClone(x.analysis) : null;
}
function renderSentenceParser(app){
  const state=grBatch, key="bandup-parse-"+slug+"-v5";
  const shared=window.BANDUP_START===true;
  if(!grCache){const old=store.get(key,[]);grCache=Array.isArray(old)?old:[];}
  const cached=t=>grCache.find(item=>item?.text===t&&grValid(item.A,t))?.A;
  const read=async t=>{
    const hit=cached(t);
    if(hit)return hit;
    const own=await grExample(t);
    if(own&&grValid(own,t))return own;
    const send=()=>aiPost("parse",JSON.stringify({s:slug,text:t}),"application/json",aiBase()||aiRemote());
    const job=state.job;
    const A=aiMock()?GR_SAMPLE:shared?await grSequentialRequest(send,job,
      ()=>state.job===job&&box.isConnected,
      msg=>{job.msg=job.prefix+msg;status.textContent=job.msg;status.hidden=false;}):await send();
    if(!grValid(A,t)) throw new Error("invalid_analysis");
    if(!aiMock()){
      grCache=[{text:t,A},...grCache.filter(o=>o?.text!==t)].slice(0,100);
      try{localStorage.setItem(key,JSON.stringify(grCache));}catch(_){}
    }
    return A;
  };
  const box=el("section","sec gpz");box.append(secHead("문법 분석기","문장성분 · 품사"));
  const ta=el("textarea","gpzin");ta.placeholder="영어 문장을 입력하세요. 여러 문장도 한 번에 넣을 수 있어요.";
  ta.setAttribute("aria-label","분석할 영어 문장");ta.rows=3;ta.value=state.text;
  const button=(label,fn,primary=false)=>{
    const b=el("button","btn"+(primary?" primary":""),label);b.type="button";b.onclick=fn;return b;
  };
  const controls=el("div","gpzrow"),goB=button("분석하기",()=>start(),true);
  const stopB=button("중지",()=>{
    if(!state.job)return;
    for(const r of state.rows)if(!r.fix&&!r.error&&!(r.pair||[r]).every(p=>p.A))r.started=false;
    state.job=null;paint();
  });
  const status=el("p","small muted"), results=el("div","gpzresults");
  status.setAttribute("role","status");controls.append(goB);const field=el("div","bu-grammar-input"), count=el("span","bu-grammar-count"); ta.maxLength=300; count.id="grammar-count"; ta.setAttribute("aria-describedby",count.id); field.append(ta,count); box.append(field,controls,status,results);app.append(box);
  if(shared)controls.append(stopB);
  const fit=()=>{count.textContent="("+ta.value.length+"/"+ta.maxLength+")";count.classList.toggle("full",ta.value.length>=ta.maxLength);ta.style.height="auto";ta.style.height=Math.min(230,Math.max(102,ta.scrollHeight+3))+"px";};
  fit();
  function diagram(host,t,A){
    const display={...A,chunks:grDisplayChunks(A.chunks)};
    grPunct(display,t);
    const wrap=el("div","gpzscroll"),note=el("p","muted small gpznote","");
    host.append(el("p","muted small",A.ko),wrap,note);grDraw(wrap,display,note);
  }
  const norm=t=>String(t).toLowerCase().replace(/[^a-z0-9]+/g," ").trim();
  let finished=new WeakMap();
  function paint(){
    if(!box.isConnected)return;
    const rows=state.rows, job=state.job;
    goB.disabled=!!job;
    stopB.hidden=!job;
    status.textContent=job?.msg||"";
    status.hidden=!status.textContent;
    if(!rows.length)results.replaceChildren();
    if(!rows.length&&!ta.value.trim())diagram(results,"The young teacher gave her students a difficult test yesterday.",GR_SAMPLE);
    rows.forEach((r,i)=>{
      const done=!r.fix&&(r.pair||[r]).every(piece=>piece.A);
      let panel=done&&finished.get(r);
      if(panel)return;
      panel=el("div","gpzitem");
      const previous=results.children[i];
      if(previous)previous.replaceWith(panel);else results.append(panel);
      if(done)finished.set(r,panel);
      if(rows.length>1){
        panel.style.cssText="min-width:0;overflow-wrap:anywhere;padding:14px 0 4px;border-top:1px solid var(--line)";
        panel.append(el("b","small","문장 "+(i+1)),el("p",null,r.text));
      }
      if(r.pair)panel.append(el("b","small muted","절별 분석"));
      if(r.fix){
        const f=r.fix, fx=el("div","gpzfix"),actions=el("div","gpzrow");
        const yes=button("고쳐서 분석하기",()=>{
          r.text=f.corrected.trim();r.skip=true;r.fix=null;r.A=null;
          ta.value=state.text=rows.map(o=>o.text).join(" ");fit();start([r]);
        },true);
        yes.disabled=!!job;
        const no=button("그대로 분석하기",()=>{r.fix=null;touchDay();paint();});
        actions.append(yes,no);
        fx.append(el("b",null,"문법이 틀린 곳이 있어요. 고쳐서 분석할까요?"),el("p","small",typeof f.why==="string"?f.why:""),el("p","gpzto",f.corrected.trim()),actions);
        panel.append(fx);return;
      }
      for(const piece of r.pair||[r]){
        if(piece.A)diagram(panel,piece.text,piece.A);
        else if(piece.error){
          if(r.pair)panel.append(el("p",null,piece.text));
          const err=el("p","small gpzerr",grErrorMessage(piece.error,piece.retryAfter));err.setAttribute("role","alert");panel.append(err);
        }
      }
      if(!job&&(r.pair||[r]).some(o=>o.error&&!["daily_limit","parse_daily_limit","full","not_student","too_long_text","bad_text","need_login"].includes(o.error))){
        const actions=el("div","gpzrow");actions.append(button("다시 분석하기",()=>start([r])));panel.append(actions);
      }
    });
    if(rows.length)while(results.children.length>rows.length)results.lastElementChild.remove();
    const pending=rows.filter(r=>!r.started);
    if(!job&&pending.length){
      const more=el("div","gpzrow");
      const next=shared?pending:pending.slice(0,3);
      more.append(button("다음 "+next.length+"문장 분석하기",()=>start(next),true));results.append(more);
    }
  }
  state.paint=paint;
  const clear=()=>{state.text=ta.value;state.rows=[];state.job=null;fit();paint();};
  async function start(retry){
    if(state.job)return;
    if(!retry){
      state.text=ta.value;
      const texts=grSentences(ta.value);
      if(!texts.length){status.hidden=false;status.textContent="문장을 먼저 넣어 주세요.";ta.focus();return;}
      state.rows=texts.map(text=>({text}));
    }
    const queue=retry||(shared?state.rows:state.rows.slice(0,3)), job={msg:"",prefix:"",sent:false};state.job=job;
    const active=()=>state.job===job&&box.isConnected;
    const fallback=e=>["invalid_analysis","parse_too_large"].includes(e?.message);
    const stop=e=>["daily_limit","parse_daily_limit","not_student","full","need_login","server_not_ready",
      "parse_rate_limit","parse_unavailable","busy","failed","http 429","http 500","http 502","http 503","http 504"].includes(e?.message);
    try{
      for(const r of queue){
        if(!active())return;
        const prefix=state.rows.length>1?(state.rows.indexOf(r)+1)+" / "+state.rows.length+" · ":"";
        job.prefix=prefix;
        r.started=true;r.error="";
        job.msg=prefix+"분석하는 중…";state.paint();
        if(!/[a-z]/i.test(r.text)){r.error="bad_text";continue;}
        const pair=grClausePair(r.text);
        if(!r.pair&&!cached(r.text)&&pair&&r.text.length>300)r.pair=pair.map(text=>({text}));
        if(!r.pair){
          if(r.text.length>300){r.error="too_long_text";continue;}
          try{
            const A=await read(r.text);if(!active())return;
            r.A=A;
            const f=A.fix;
            if(!r.skip&&typeof f?.corrected==="string"&&f.corrected.trim()&&f.corrected.trim().length<=300&&norm(f.corrected)!==norm(r.text))r.fix=f;
            else touchDay();
            continue;
          }catch(e){
            if(!active())return;
            if(!pair||!fallback(e)){r.error=e.message||"failed";r.retryAfter=e.retryAfter;if(stop(e))break;continue;}
            r.pair=pair.map(text=>({text}));
          }
        }
        // 각 절은 원문의 연속된 구간이다. 절 일부를 독립 문장으로 고치지 않는다.
        for(const piece of r.pair){
          if(!active())return;
          if(piece.A)continue;
          piece.error="";job.msg=prefix+"절별로 분석하는 중…";state.paint();
          try{
            const A=await read(piece.text);if(!active())return;
            piece.A=A;touchDay();
          }catch(e){
            if(!active())return;
            piece.error=e.message||"failed";piece.retryAfter=e.retryAfter;
            if(stop(e))return;
          }
        }
      }
    }finally{if(active()){state.job=null;state.paint();}}
  }
  ta.oninput=clear;
  ta.onkeydown=e=>{if(e.key==="Enter"&&!e.shiftKey&&!e.isComposing){e.preventDefault();start();}};
  let resize, width=box.clientWidth;
  const redraw=()=>{
    if(!box.isConnected){removeEventListener("resize",redraw);return;}
    if(box.clientWidth===width)return;
    clearTimeout(resize);resize=setTimeout(()=>{
      if(!box.isConnected||box.clientWidth===width)return;
      width=box.clientWidth;finished=new WeakMap();fit();paint();
    },180);
  };
  addEventListener("resize",redraw);paint();
}

function renderParser(app){
  if(!D.gparse){ go("home"); return; }
  if(window.BANDUP_START===true||window.BANDUP_SENTENCES===true){ renderSentenceParser(app); return; }
  const box=el("section","sec gpz"); box.append(secHead("문법 분석기","문장성분 · 품사"));
  const ta=el("textarea","gpzin"); ta.placeholder="The young teacher gave her students a difficult test yesterday."; ta.value=GMR.text; ta.rows=2;
  const row=el("div","gpzrow"), goB=el("button","btn primary","분석하기"); goB.type="button"; row.append(goB);
  const msg=el("p","small "+(GMR.err?"gpzerr":"muted"),GMR.msg||"");
  const ko=el("p","muted small"), wrap=el("div","gpzscroll"), note=el("p","muted small gpznote","");
  const fx=el("div","gpzfix"); fx.hidden=true;
  box.append(ta,row,msg,fx,ko,wrap,note); app.append(box);
  const norm=t=>String(t).toLowerCase().replace(/[^a-z0-9]+/g," ").trim();
  let shown=null; const show=A=>{ shown=A; ko.textContent=A.ko||""; grDraw(wrap,A,note); };
  let rz=0; const onRz=()=>{ if(!document.body.contains(wrap)){ removeEventListener("resize",onRz); return; } clearTimeout(rz); rz=setTimeout(()=>{ if(shown) show(shown); },200); }; addEventListener("resize",onRz);
  if(GMR.A) show(GMR.A);
  else if(!GMR.text.trim()) show(GR_SAMPLE);
  const say=(t,err)=>{ GMR.msg=t; GMR.err=!!err; msg.textContent=t; msg.className="small "+(err?"gpzerr":"muted"); };
  const clearResult=()=>{ GMR.A=shown=null; fx.hidden=true; note.hidden=true; ko.textContent=wrap.textContent=note.textContent=""; };
  ta.oninput=()=>{ GMR.text=ta.value; clearResult(); say(""); if(!ta.value.trim()) show(GR_SAMPLE); };
  const inputText=()=>GMR.text.replace(/\s+/g," ").trim();
  const run=async skipFix=>{ GMR.text=ta.value; const t=inputText();
    if(GMR.busy) return;
    clearResult();
    if(!t){ say("문장을 먼저 넣어 주세요.",true); ta.focus(); return; }
    if(t.length>300){ say("문장이 너무 길어요. 한 문장만 넣어 주세요 (300자까지).",true); return; }
    GMR.busy=true; goB.disabled=true; say("분석하는 중…");
    try{
      const key="bandup-parse-"+slug+"-v5", mock=aiMock();
      if(!grCache){
        const saved=store.get(key,[]);
        grCache=Array.isArray(saved)?saved:[];
      }
      const cached=!mock && grCache.find(item=>item?.text===t && grValid(item.A,t));
      const A=mock?GR_SAMPLE:cached?cached.A:await aiPost("parse",JSON.stringify({s:slug,text:t}),"application/json",aiBase()||aiRemote());
      if(inputText()!==t) return;
      if(!grValid(A,t)){ say(grErrorMessage("invalid_analysis"),true); return; }
      if(!mock && !cached){
        grCache.unshift({text:t,A});
        grCache.length=Math.min(grCache.length,100);
        try{ localStorage.setItem(key,JSON.stringify(grCache)); }catch(_){}
      }
      grPunct(A,t);
      const f=A.fix;
      if(skipFix!==true && f && typeof f.corrected==="string" && f.corrected.trim() && f.corrected.trim().length<=300 && norm(f.corrected)!==norm(t)){ // 틀린 문장이면 먼저 물어봐요
        say(""); fx.textContent=""; const yes=el("button","btn primary","고쳐서 분석하기"), no=el("button","btn","그대로 분석하기"), r2=el("div","gpzrow"); yes.type=no.type="button"; r2.append(yes,no);
        fx.append(el("b",null,"문법이 틀린 곳이 있어요. 고쳐서 분석할까요?"), el("p","small",typeof f.why==="string"? f.why:""), el("p","gpzto",f.corrected.trim()), r2); fx.hidden=false;
        yes.onclick=()=>{ ta.value=GMR.text=f.corrected.trim(); run(true); }; no.onclick=()=>{ fx.hidden=true; GMR.A=A; show(A); };
        return; }
      GMR.A=A; show(A); say(""); touchDay();
    }catch(e){ if(inputText()!==t) return; say(grErrorMessage(e?.message,e?.retryAfter),true); }
    finally{ GMR.busy=false; goB.disabled=false; } };
  goB.onclick=()=>run(); ta.onkeydown=e=>{ if(e.key==="Enter"&&!e.shiftKey){ e.preventDefault(); run(); } };
}
let BR=null;
function renderBarista(app){
  const B=D.barista; if(!B){ go("home"); return; } if(!BR) BR={i:0};
  const P=B.parts, N=P.length, i=Math.max(0,Math.min(N-1,BR.i)), p=P[i], last=i===N-1;
  const back=el("button","back","‹ 홈"); back.type="button"; back.onclick=()=>go("home"); app.append(back);
  const hd=el("div"); hd.style.cssText="display:flex;justify-content:space-between;align-items:baseline;margin:6px 2px 10px"; hd.append(el("b",null,"☕ "+(B.title||"바리스타 영어")), el("span","muted small",`${i+1} / ${N}`)); app.append(hd);
  const pr=el("div"); pr.style.cssText="display:flex;gap:4px;margin:0 2px 12px"; for(let k=0;k<N;k++){ const d=el("i"); d.style.cssText="flex:1;height:3px;border-radius:2px;background:"+(k<=i? "currentColor":"rgba(128,128,128,.25)"); pr.append(d); } app.append(pr);
  const wrap=el("div"); wrap.style.cssText="position:relative;margin:0 auto;width:100%;max-width:min(420px,calc((100vh - 345px)*720/1166));aspect-ratio:720/1166;border-radius:20px;overflow:hidden;background:#fdf6e9;box-shadow:0 10px 30px -14px rgba(0,0,0,.35);cursor:pointer;-webkit-tap-highlight-color:transparent";
  const v=document.createElement("video"); v.src=B.base+p.f; v.poster=B.base+p.f.replace(/\.mp4$/,".jpg"); v.playsInline=true; v.setAttribute("playsinline",""); v.preload="auto"; v.style.cssText="width:100%;height:100%;object-fit:cover;display:block";
  const hint=el("div",null, last? "끝! 탭하면 완료돼요" : "탭하면 다음 문장 ›"); hint.style.cssText="position:absolute;left:50%;bottom:14px;transform:translateX(-50%);padding:8px 16px;border-radius:999px;background:rgba(20,20,20,.78);color:#fff;font-size:13px;font-weight:600;white-space:nowrap;opacity:0;transition:opacity .25s;pointer-events:none";
  wrap.append(v,hint); app.append(wrap);
  const done=()=>{ store.set(`bandup-barista-${slug}`,{d:today()}); touchDay(); BR=null; toast("오늘의 바리스타 연습 완료! ☕",true); go("home"); };
  const next=()=>{ if(last){ done(); return; } BR.i=i+1; render(); window.scrollTo(0,0); };
  wrap.onclick=next;
  v.onended=()=>{ hint.style.opacity="1"; };
  const pl=v.play(); if(pl && pl.catch) pl.catch(()=>{ hint.textContent="▶ 탭해서 재생"; hint.style.opacity="1"; wrap.onclick=()=>{ hint.style.opacity="0"; hint.textContent= last? "끝! 탭하면 완료돼요" : "탭하면 다음 문장 ›"; v.play(); wrap.onclick=next; }; });
  if(!last){ const pre=document.createElement("link"); pre.rel="preload"; pre.as="video"; pre.href=B.base+P[i+1].f; app.append(pre); }
  const row=el("div"); row.style.cssText="display:flex;gap:8px;margin:14px auto 0;max-width:420px";
  const mk=(t,fn,dis)=>{ const b=el("button","btn",t); b.type="button"; b.style.flex="1"; b.disabled=!!dis; b.onclick=fn; return b; };
  row.append(mk("‹ 이전",()=>{ BR.i=i-1; render(); },i===0), mk("↻ 다시 듣기",()=>{ hint.style.opacity="0"; v.currentTime=0; v.play(); }), mk(last? "완료 ✓":"다음 ›",next));
  app.append(row);
  if(p.en){ const t=el("p",null,p.en); t.style.cssText="margin:14px auto 0;max-width:420px;font-size:15px;line-height:1.5;text-align:center"; app.append(t); if(p.ko){ const k=el("p","muted small",p.ko); k.style.cssText="margin:4px auto 0;max-width:420px;text-align:center"; app.append(k); } }
}
/* ---------- 베타 홈: cookiehyun 의 bandup-app(integration/unified) 홈을 강은수 앱 기록에 맞게 옮긴 것 ---------- */
const homePaths = {
  reading: "M5 3h10l4 4v14H5z M14 3v5h5 M9 12h6 M9 16h5",
  bm: "M6 3h12v18l-6-4-6 4z",
  vocab: "M12 6Q6 3 2 5v14q4-2 10 1 6-3 10-1V5q-4-2-10 1v14",
  review: "M4 12a8 8 0 1 0 2.6-5.9 M4 4v4.5h4.5 M9 12.2l2.2 2.2 4-4.4",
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
// 수업 앱(lessonApp): 선생님이 넣은 큐카드로 하는 오늘의 복습
function lessonRows(list) {
  const ids = dailyIds() || [], left = dailyLeft();
  if (ids.length) studyRow(list, "review", "오늘의 복습", "수업 큐카드와 단어", left ? (ids.length - left.length) + " / " + ids.length : "완료", () => {
    const extra = !left || !left.length;
    go("review", {extra, ids: reviewQueue(extra)});
  });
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
  if (D.uni) uniRows(list);
  studyRow(list, "vocab", D.uni ? "단어장" : "내 단어장", D.uni ? "필수 단어 500 · 내 단어장" : "단어와 퀴즈", vocAll().length + "개");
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

/* ---------- IELTS mock test (Part 1 → 2 → 3, random) ---------- */
let MT=null, mtTimer=null;
const qbmKey=()=>`bandup-qbm-${slug}`;
const qbmList=()=>store.get(qbmKey(),[]);
const isQbm=q=>qbmList().some(x=>x.q===q);
function toggleQbm(item){ let l=qbmList(); if(l.some(x=>x.q===item.q)) l=l.filter(x=>x.q!==item.q); else l=[...l,{part:item.part,topic:item.topic,q:item.q}]; store.set(qbmKey(),l); statKick(); }
function qbmBtn(item, onChange){ const b=el("button","cstar"); b.type="button"; const set=()=>{ const on=isQbm(item.q); b.textContent=on? "★" : "☆"; b.setAttribute("aria-pressed",String(on)); b.setAttribute("aria-label", on? "모아두기 해제" : "질문 모아두기"); }; set(); b.onclick=e=>{ e.stopPropagation(); toggleQbm(item); set(); if(onChange) onChange(); }; return b; }
let todayQShift=0;
let calOpen=false;
function weekCard(){
  const w=el("button","box weekcard calcard"+(calOpen?" open":"")); w.type="button"; w.setAttribute("aria-expanded",String(calOpen));
  const set=new Set(days); const now=new Date(); const y=now.getFullYear(), m=now.getMonth(), td=now.getDate(); const t0=new Date(y,m,td);
  const isoOf=d=>`${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,"0")}-${String(d.getDate()).padStart(2,"0")}`;
  const hd=el("div","cal-hd"); hd.append(el("b",null,`${y}년 ${m+1}월`)); const cnt=[...set].filter(s=>s.startsWith(`${y}-${String(m+1).padStart(2,"0")}-`)).length;
  const EX=((D.pubAsk||D.myGoal||studentToken)&&PROFILE&&PROFILE.goal&&PROFILE.goal.x)||""; const exN=dday(EX);
  const rt=el("span",null,`이번 달 ${cnt}일 공부`); rt.append(el("i","cal-chev",calOpen?"▴":"▾"));
  if(exN!=null && exN>=0){ const hl=el("div","cal-hl"); hl.append(el("b",null,`${y}년 ${m+1}월`), el("em","cal-dday", exN? `시험 D-${exN}` : "오늘 시험!")); hd.textContent=""; hd.append(hl, rt); } else hd.append(rt);
  w.append(hd);
  const g=el("div","cal-grid");
  ["일","월","화","수","목","금","토"].forEach(n=>g.append(el("span","cal-wd",n)));
  const cell=d=>{ const iso=isoOf(d); const c=el("span","cal-d"+(set.has(iso)?" done":"")+(d.getTime()===t0.getTime()?" today":"")+(d>t0?" future":"")+(d.getMonth()!==m?" other":"")+(iso===EX?" exam":""),String(d.getDate())); if(iso===EX) c.title="시험"; return c; };
  if(calOpen){ const first=new Date(y,m,1).getDay(), last=new Date(y,m+1,0).getDate();
    for(let i=0;i<first;i++) g.append(el("span","cal-d empty"));
    for(let d=1;d<=last;d++) g.append(cell(new Date(y,m,d))); }
  else { const s=new Date(t0); s.setDate(td-t0.getDay()); for(let k=0;k<7;k++){ const d=new Date(s); d.setDate(s.getDate()+k); g.append(cell(d)); } }
  w.append(g);
  /* 시험이 다음 달 이후면 펼쳤을 때 시험 있는 달도 아래에 보여줘요 */
  if((D.pubAsk || D.myGoal || studentToken) && calOpen && exN>0 && EX.slice(0,7)!==isoOf(t0).slice(0,7)){ const [ey,em]=EX.split("-").map(Number), g2=el("div","cal-grid"); w.append(el("b","cal-next",`${ey}년 ${em}월`));
    for(let i=0,n=new Date(ey,em-1,1).getDay();i<n;i++) g2.append(el("span","cal-d empty")); for(let d=1,n=new Date(ey,em,0).getDate();d<=n;d++){ const iso=`${ey}-${String(em).padStart(2,"0")}-${String(d).padStart(2,"0")}`, c=el("span","cal-d future"+(iso===EX?" exam":""),String(d)); if(iso===EX) c.title="시험"; g2.append(c); } w.append(g2); }
  w.onclick=()=>{ calOpen=!calOpen; w.replaceWith(weekCard()); };
  return w;
}
let bmHomeOpen=false;
/* ---------- home cat (orange tabby, white chest & paws) that wanders ---------- */
const CAT_SVG='<svg viewBox="0 0 160 120" aria-hidden="true"><defs><linearGradient id="fur" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#f0a95e"/><stop offset="1" stop-color="#e3914a"/></linearGradient></defs><g class="c-tail"><path d="M34 70 C18 66 10 50 14 34 C16 26 24 22 28 28" fill="none" stroke="#e3914a" stroke-width="10" stroke-linecap="round"/><path d="M14 34 C16 26 24 22 28 28" fill="none" stroke="#f6c894" stroke-width="10" stroke-linecap="round"/></g><g class="c-leg c-lb"><path d="M40 78 v24" stroke="#d9853f" stroke-width="12" stroke-linecap="round"/><ellipse cx="40" cy="104" rx="8" ry="5" fill="#fffaf3"/></g><g class="c-leg c-lf"><path d="M96 80 v22" stroke="#d9853f" stroke-width="12" stroke-linecap="round"/><ellipse cx="96" cy="104" rx="8" ry="5" fill="#fffaf3"/></g><path d="M30 74 C30 54 50 46 72 46 C96 46 112 54 112 72 C112 88 96 92 72 92 C48 92 30 90 30 74Z" fill="url(#fur)"/><path d="M50 50 q4 10 0 22 M62 47 q4 12 0 26 M74 47 q4 12 0 26 M86 49 q4 10 0 22" stroke="#c97436" stroke-width="3.5" fill="none" stroke-linecap="round" opacity=".35"/><g class="c-leg c-lb2"><path d="M52 80 v22" stroke="#e3914a" stroke-width="12" stroke-linecap="round"/><ellipse cx="52" cy="104" rx="8" ry="5" fill="#fffaf3"/></g><g class="c-leg c-lf2"><path d="M108 78 v24" stroke="#e3914a" stroke-width="12" stroke-linecap="round"/><ellipse cx="108" cy="104" rx="8" ry="5" fill="#fffaf3"/></g><g class="c-head"><path d="M98 30 L100 6 L118 20 Z" fill="#e3914a"/><path d="M102 20 L104 10 L112 18 Z" fill="#f4b9a6"/><path d="M150 30 L148 6 L130 20 Z" fill="#e3914a"/><path d="M146 20 L144 10 L136 18 Z" fill="#f4b9a6"/><ellipse cx="124" cy="42" rx="31" ry="27" fill="url(#fur)"/><path d="M118 19 q1.5 5 0 9 M124 17 q1.5 6 0 10 M130 19 q1.5 5 0 9" stroke="#d07b3a" stroke-width="2.4" fill="none" stroke-linecap="round" opacity=".45"/><ellipse cx="124" cy="54" rx="13" ry="9" fill="#f9dfc2"/><ellipse cx="106" cy="52" rx="6.5" ry="4" fill="#f59fa3" opacity=".55"/><ellipse cx="142" cy="52" rx="6.5" ry="4" fill="#f59fa3" opacity=".55"/><g class="c-eyes"><ellipse cx="112.5" cy="42" rx="6" ry="7" fill="#2b1a10"/><ellipse cx="135.5" cy="42" rx="6" ry="7" fill="#2b1a10"/><circle cx="114.5" cy="39" r="2.4" fill="#fff"/><circle cx="137.5" cy="39" r="2.4" fill="#fff"/><circle cx="111" cy="45" r="1.1" fill="#fff" opacity=".8"/><circle cx="134" cy="45" r="1.1" fill="#fff" opacity=".8"/></g><path d="M121 50.5 q3 -1.5 6 0 q-1 2.6 -3 3.2 q-2 -0.6 -3 -3.2z" fill="#f08a96"/><path d="M124 53.5 v1.5 M124 55 q-2.5 2.6 -5 0.4 M124 55 q2.5 2.6 5 0.4" stroke="#7a4a2a" stroke-width="1.5" fill="none" stroke-linecap="round"/><path d="M102 52 l-13 -1.5 M102 55 l-13 1.5 M146 52 l13 -1.5 M146 55 l13 1.5" stroke="#fff" stroke-width="1" stroke-linecap="round" opacity=".85"/></g></svg>';
const CAT_LINES=["냥! 오늘도 왔네","한 문장만 말해 봐도 충분해냥","천천히 해도 괜찮아냥 🐾","Practice makes progress!","{name} 최고다냥","오늘 복습 같이 하자냥","졸리지만 응원 중… 냥","틀려도 괜찮아냥, 그게 연습이야"];
let catRAF=null;
/* Part 1 intro: always Home/Hometown or Study/Work (as in the real test) */
const INTRO_EXTRA={
  home:["Where are you from?","Which city are you living in?","Do you know any history about your hometown?","Do you prefer to live in an apartment or in a house?","Who do you live with?","Are there many rooms in your home?","What is your favourite room?","What would you change about your home?","How are the walls decorated?","How could your hometown be improved?","Is there good public transport in your hometown?","What's your neighbourhood like?","Do you think your hometown is a good place to bring up children?"],
  study:["What do you study?","Why did you choose that subject?","Is it a popular subject in your country?","Do you get on with your classmates?","Do you plan to get a job in the same field as your subject?"],
  work:["Why did you choose that job?","Do you like your job?","Where do you work?","Do you plan to continue with your job in the future?","What responsibilities do you have at work?","Do you get on with your colleagues?"]};
function introPool(kind){
  const names={home:["Hometown","Home"],study:["Study"],work:["Work"]}[kind];
  const qs=[...(P1Q? P1Q.topics.filter(t=>names.includes(t.en)).flatMap(t=>t.qs) : []), ...INTRO_EXTRA[kind]];
  const seen=new Set(); return qs.filter(q=>{ const k=q.toLowerCase().replace(/[^a-z ]/g,"").trim(); if(seen.has(k)) return false; seen.add(k); return true; });
}
function introKind(text){ // 답변 내용으로 학생/직장인 판단 (둘 다·모름 → 랜덤)
  const t=" "+String(text||"").toLowerCase().replace(/[^a-z' ]/g," ")+" ";
  const st=/ (student|studying|study|studies|university|uni|college|school|major|majoring|degree|semester|graduate|freshman|sophomore) /.test(t);
  const wk=/ (work|working|works|job|jobs|company|office|employee|employed|career|colleague|colleagues|boss|nurse|teacher|tutor|engineer|developer|designer|manager|salary|part time|part-time|intern|internship) /.test(t);
  return st&&!wk? "study" : wk&&!st? "work" : (Math.random()<.5? "study" : "work");
}
function chooseIntro(kind,noRender){
  const st=MT.steps[MT.i]; if(st.chosen) return; st.chosen=kind;
  const open=kind==="work"? ["What do you do?","Where do you work?"] : ["What do you study?","What are you studying?"]; const o=open[Math.floor(Math.random()*open.length)];
  const qs=[o,...introPool(kind).filter(q=>!open.includes(q)).sort(()=>Math.random()-.5).slice(0,2)].map(q=>({part:1,topic:kind==="work"?"일":"공부",q}));
  MT.steps.splice(MT.i+1,0,...qs); if(!noRender) render();
}
function buildMock(){
  const pick=(a,n)=>[...a].sort(()=>Math.random()-.5).slice(0,n);
  const steps=[];
  if(P1Q){ const core=["Work","Study","Hometown","Home"]; const rest=P1Q.topics.filter(t=>!core.includes(t.en));
    if(Math.random()<.5){ const open=["Where are you from?","Where is your hometown?","Which city are you living in?","Do you live in a house or an apartment?"]; const o=pick(open,1)[0]; [o,...pick(introPool("home").filter(q=>!open.includes(q)),3)].forEach(q=>steps.push({part:1,topic:"집·고향",q})); }
    else steps.push({part:1,topic:"일·공부",q:"Do you work or are you a student?",choose:true});
    for(const tp of pick(rest,2)) pick(tp.qs,4).forEach(q=>steps.push({part:1,topic:tp.ko,q})); }
  const p2=[...(P2?P2.items:[]),...(P2X?P2X.items:[])]; const c=p2[Math.floor(Math.random()*p2.length)];
  if(c){ steps.push({part:2,topic:"Part 2",q:c.topic,say:c.say||[],no:c.no});
    const p3=P3&&P3.items.find(x=>x.no===c.no); if(p3) p3.qs.slice(0,5).forEach(q=>steps.push({part:3,topic:c.topic,q})); }
  const k=new Date(Date.now()+9*3600e3).toISOString(); // 한국 시간 = 모의고사 ID (녹음 묶음)
  return {steps,i:0,phase:null,left:0,id:k.slice(0,10).replace(/-/g,"")+"-"+k.slice(11,19).replace(/:/g,"")};
}

/* ---------- Part 1만 연습 (학생 파일 "p1Mock": true) — 주제를 골라서 Part 1 질문만 ---------- */
let P1SEL=new Set();
function p1MockPanel(app){
  const T=P1Q.topics.filter(t=>t.qs && t.qs.length); // 일·공부·고향·집 포함 (문제은행 맨 앞 4개)
  const box=el("div","panel p1mock");
  const hd=el("div","p1mh"); hd.append(el("b",null,"Part 1만 연습"), el("span","muted small","주제를 골라서 Part 1 질문만 풀어요")); box.append(hd);
  const chips=el("div","p1chips");
  const cnt=el("p","muted small");
  const go1=el("button","btn primary","");
  const upd=()=>{ const n=P1SEL.size; cnt.textContent= n? `${n}개 주제 · 질문 약 ${n*4}개` : "주제를 고르지 않으면 랜덤으로 3개가 나와요"; go1.textContent= n? `선택한 주제로 시작 (${n})` : "랜덤 주제로 시작"; };
  for(const t of T){ const c=el("button","p1chip"+(P1SEL.has(t.en)?" on":""), t.ko); c.type="button"; c.title=t.en;
    c.onclick=()=>{ P1SEL.has(t.en)? P1SEL.delete(t.en) : P1SEL.add(t.en); c.classList.toggle("on"); upd(); }; chips.append(c); }
  const tools=el("div","p1tools");
  const clr=el("button","nav small","선택 해제"); clr.type="button"; clr.onclick=()=>{ P1SEL.clear(); chips.querySelectorAll(".p1chip.on").forEach(x=>x.classList.remove("on")); upd(); };
  tools.append(clr);
  go1.type="button"; go1.onclick=()=>{ MT=buildP1Mock(T); render(); window.scrollTo(0,0); };
  box.append(chips, tools, cnt, go1); upd(); app.append(box);
}
function buildP1Mock(T){
  const pick=(a,n)=>[...a].sort(()=>Math.random()-.5).slice(0,n);
  const chosen= P1SEL.size? T.filter(t=>P1SEL.has(t.en)) : pick(T,3);
  const steps=[]; for(const tp of chosen) pick(tp.qs,4).forEach(q=>steps.push({part:1,topic:tp.ko,q}));
  const k=new Date(Date.now()+9*3600e3).toISOString();
  return {steps,i:0,phase:null,left:0,p1only:true,id:k.slice(0,10).replace(/-/g,"")+"-"+k.slice(11,19).replace(/:/g,"")};
}
/* ---------- 파트별 연습 (학생 파일 "partMock": true) — Part 1·2·3 을 따로. p1Mock 대신 써요 ---------- */
let PMK=1, PMS={2:null,3:null}, PMC={2:"",3:""};
const pmId=()=>{ const k=new Date(Date.now()+9*3600e3).toISOString(); return k.slice(0,10).replace(/-/g,"")+"-"+k.slice(11,19).replace(/:/g,""); };
const pmList=part=>{ const L=[...(P2?P2.items:[]),...(P2X?P2X.items:[])]; return part===2? L : L.filter(c=>P3 && P3.items.some(x=>x.no===c.no && x.qs && x.qs.length)); };
function buildPart(part){ // Part 2: 큐카드 1장, Part 3: 한 주제의 질문 최대 5개
  const all=pmList(part), pool=PMC[part]? all.filter(c=>c.cat===PMC[part]) : all, c=all.find(x=>x.no===PMS[part]) || pool[Math.floor(Math.random()*pool.length)]; if(!c) return null;
  const steps= part===2? [{part:2,topic:"Part 2",q:c.topic,say:c.say||[],no:c.no}] : P3.items.find(x=>x.no===c.no).qs.slice(0,5).map(q=>({part:3,topic:c.topic,q}));
  return {steps,i:0,phase:null,left:0,only:part,id:pmId()};
}
function partMockPanel(app){
  const box=el("div","panel p1mock"), hd=el("div","p1mh"); hd.append(el("b",null,"파트별 연습"), el("span","muted small","연습할 파트만 골라서 풀어요")); box.append(hd);
  const seg=el("div","pmseg"); seg.setAttribute("role","group"); seg.setAttribute("aria-label","파트 고르기"); const body=el("div","pmbody"); box.append(seg,body);
  const draw=()=>{ seg.textContent=""; [1,2,3].forEach(n=>{ const b=el("button",null,"Part "+n); b.type="button"; b.setAttribute("aria-pressed",String(PMK===n)); b.onclick=()=>{ PMK=n; draw(); }; seg.append(b); });
    body.textContent=""; if(PMK===1){ if(P1Q){ p1MockPanel(body); body.firstElementChild.className="p1mock pmin"; body.querySelector(".p1mh").remove(); body.querySelector(".p1tools button").className="linkbtn"; } return; }
    const part=PMK, all=pmList(part), cats=CAT5.filter(([k])=>all.some(c=>c.cat===k)), cname=k=>(CAT5.find(x=>x[0]===k)||["",""])[1];
    const chips=el("div","p1chips"); [["","전체"],...cats].forEach(([v,t])=>{ const b=el("button","p1chip"+(PMC[part]===v?" on":""),t); b.type="button"; b.onclick=()=>{ PMC[part]=v; PMS[part]=null; draw(); }; chips.append(b); });
    const ls=el("div","pmlist"); all.filter(c=>!PMC[part]||c.cat===PMC[part]).forEach(c=>{ const b=el("button",null,c.topic); b.type="button"; b.setAttribute("aria-pressed",String(PMS[part]===c.no)); b.onclick=()=>{ PMS[part]= PMS[part]===c.no? null : c.no; ls.querySelectorAll("button").forEach(x=>x.setAttribute("aria-pressed","false")); if(PMS[part]!=null) b.setAttribute("aria-pressed","true"); upd(); }; ls.append(b); });
    const cnt=el("p","muted small", part===2? "큐카드 1장 · 준비 1분 + 말하기 2분" : "한 주제에 질문 5개"), go1=el("button","btn primary",""); go1.type="button";
    const upd=()=>{ go1.textContent= PMS[part]!=null? "고른 주제로 시작" : PMC[part]? `${cname(PMC[part])} 랜덤으로 시작` : "랜덤 주제로 시작"; }; upd();
    go1.onclick=()=>{ const m=buildPart(part); if(!m) return; MT=m; render(); window.scrollTo(0,0); }; const w=el("div","p1mock pmin"); w.append(chips,ls,cnt,go1); body.append(w); };
  draw(); app.append(box);
}
function stopMockTimer(){ if(mtTimer){ clearInterval(mtTimer); mtTimer=null; } }
function endMock(){ stopMockTimer(); stopRec(); } // 질문을 떠날 때: 타이머 + 녹음 모두 정리 (녹음은 보내지 않고 버림)
/* ---------- 말하기 첨삭: 답할 때마다 받아쓰기 → Part가 끝나면 한 번에 문법·단어·표현 교정 ----------
   서버: 학생용(GitHub Pages) = Supabase Edge Function "speak-fix" (supabase/README.md)
         내 PC 테스트(localhost·Tailscale) = server/speak_fix.py 의 /api/
   AI_LIVE 가 false 면 GitHub Pages 에서는 기능이 숨겨져요. Supabase 함수를 배포·확인한 뒤 true 로.
   테스트용: localStorage "bandup-ai-mock" = "1" (가짜 응답), "bandup-ai-url" = "supabase" (PC에서 Supabase 함수로 시험) */
let REC=null; // {mr, stream, chunks, t0, timer, key, send}
const canRecord=()=>!!(navigator.mediaDevices&&navigator.mediaDevices.getUserMedia&&window.MediaRecorder);
const aiMock=()=>{ try{ return !!window.BANDUP_AI_MOCK || localStorage.getItem("bandup-ai-mock")==="1"; }catch(_){ return !!window.BANDUP_AI_MOCK; } };
const AI_LIVE=false; // true 로 바꾸면 모든 학생에게 켜져요. false 면 학생 파일(data/students/*.json)에 "ai": true 인 학생만
const aiRemote=()=>SB_URL+"/functions/v1/speak-fix/";
if(/^(localhost|127\.0\.0\.1)$|\.ts\.net$/.test(location.hostname)) try{ const q=new URLSearchParams(location.search).get("ai"); // 내 PC 테스트용: 주소 뒤에 ?ai=supabase / ?ai=local / ?ai=off
  if(q==="supabase") localStorage.setItem("bandup-ai-url","supabase");
  else if(q==="local") localStorage.setItem("bandup-ai-url","/api/");
  else if(q==="off") localStorage.removeItem("bandup-ai-url"); }catch(_){}
const aiBase=()=>{ let o=""; try{ o=localStorage.getItem("bandup-ai-url")||""; }catch(_){}
  if(window.BANDUP_AI_URL) return window.BANDUP_AI_URL;
  if(o) return o==="supabase"? aiRemote() : o;
  if(/^(localhost|127\.0\.0\.1)$|\.ts\.net$/.test(location.hostname)) return "/api/"; // 내 PC 서버
  return (AI_LIVE || (D && D.ai))? aiRemote() : ""; }; // 학생 파일에 "ai": true 가 있으면 그 학생만 먼저 켜짐
const aiOn=()=>aiMock() || !!(aiBase() && D);
const AI_ERR={need_login:"로그인이 풀렸어요. 홈의 '계정'에서 다시 로그인해 주세요.", full:"오늘 준비된 AI 첨삭이 모두 끝났어요. 내일 다시 열려요.", daily_limit:"오늘 쓸 수 있는 횟수를 다 썼어요. 내일 다시 해 주세요.", busy:"지금 쓰는 사람이 많아요. 잠시 후 다시 해 주세요.",
  too_long:"녹음이 너무 길어요. 3분 안으로 답해 주세요.", server_not_ready:"첨삭 서버에 Groq 키가 아직 없어요.",
  not_student:"수강생 전용 기능이에요. 선생님께 받은 내 링크로 들어와 주세요."};
const aiErrMsg=e=>AI_ERR[e && e.message] || "연결하지 못했어요. 인터넷 연결을 확인하고 다시 해 주세요.";
function stopRec(send){ if(REC){ REC.send=!!send; REC.user=true; try{ if(REC.mr.state!=="inactive") REC.mr.stop(); }catch(_){} } }
async function aiPost(path, body, type, baseOver){
  const base=baseOver||aiBase(), headers={"Content-Type":type};
  if(base.startsWith(SB_URL+"/")){ headers.apikey=SB_KEY; headers.Authorization="Bearer "+SB_KEY; Object.assign(headers,sessionHeader()); if(D && D.pub && D.pubOpen) headers["x-user-token"]=pubDev(); else if(D && D.pub){ const se=await cloudToken(); if(!se) throw new Error("need_login"); headers["x-user-token"]=se.at; } } // Supabase 함수 호출용 공개 키 (비밀 아님)
  const r=await fetch(base+path,{method:"POST",headers,body}).catch(e=>{ if(D && D.pub) pubEv("err",{c:"network"}); throw e; }); const j=await r.json().catch(()=>({}));
  if(!r.ok || (j.error && j.error!=="no_speech")){
    if(D && D.pub) pubEv("err",{c:String(j.error||("http "+r.status)).slice(0,30)});
    const error=new Error(j.error||("http "+r.status));
    if(path==="parse" && error.message==="parse_rate_limit") error.retryAfter=j.retry_after;
    throw error;
  }
  return j;
}
const mockFix=t=>{ const bad=/as fast you/i.test(t); return {corrected:t.replace(/\b(um+|uh+)\b,?\s*/gi,"").replace(/as fast you/i,"as fast as you"),
  fixes: bad? [{from:"as fast you can",to:"as fast as you can",type:"문장 구조",why:"'as + 부사 + as' 구문이라 두 번째 as가 필요해요."}] : [],
  better: bad? "Yes, you can run as fast as you like." : "", upgrades: bad? [{from:"as fast as you can",to:"as fast as you like",ko:"원하는 만큼 빠르게",why:"테스트용 가짜 설명이에요."}] : [], good:"질문에 바로 답했어요."}; };
function aiSTT(blob,q){
  if(aiMock()) return new Promise(r=>setTimeout(()=>r({transcript:"Yes, um, you can run as fast you can.",duration:5}),700));
  return aiPost("stt?s="+encodeURIComponent(slug)+"&q="+encodeURIComponent(String(q||"").slice(0,300)), blob, (blob.type||"audio/webm").split(";")[0]).then(r=>{ if(D.pub && !r.error) pubCount(); return r; });
}
function aiFix(part, items){
  if(aiMock()) return new Promise(r=>setTimeout(()=>r({items:items.map(x=>mockFix(x.text)),mock:true}),1200));
  return aiPost("fix", JSON.stringify(Object.assign(D.p2rec? {s:slug,part,items,v:2,...(D.lessonFeedback? {lesson:true} : {})} : {s:slug,part,items})), "application/json"); // v:2 = 어색한 표현은 '더 자연스럽게 말하면'의 형광으로 (은수·기현)
}
/* 원래 문장과 고친 문장을 단어 단위로 비교 (머뭇거림 um/uh 는 빼고) */
const FILLER=/^(um+|uh+|er+|erm+|ah+|hmm+|mm+|uhm+)[.,!?]*$/i;
function wordDiff(a,b){
  const A=String(a).split(/\s+/).filter(x=>x && !FILLER.test(x)), B=String(b).split(/\s+/).filter(Boolean);
  const n=x=>x.toLowerCase().replace(/[^a-z0-9']/g,"");
  const L=Array.from({length:A.length+1},()=>new Uint16Array(B.length+1));
  for(let i=A.length-1;i>=0;i--) for(let j=B.length-1;j>=0;j--) L[i][j]= n(A[i])===n(B[j])? L[i+1][j+1]+1 : Math.max(L[i+1][j],L[i][j+1]);
  const out=[]; let i=0,j=0;
  while(i<A.length || j<B.length){
    if(i<A.length && j<B.length && n(A[i])===n(B[j])){ out.push({t:B[j],k:"="}); i++; j++; }
    else if(i<A.length && (j>=B.length || L[i+1][j]>=L[i][j+1])){ out.push({t:A[i],k:"-"}); i++; }
    else { out.push({t:B[j],k:"+"}); j++; }
  }
  return out;
}
/* 형광은 실제로 바뀐 단어에만: to 에서 from 과 같은 앞뒤 단어를 빼요 ("very big"→"quite big" 이면 quite 만). 누르면 뜻·단어장은 to 전체 */
function upSpan(to,from){
  const ws=[...String(to).matchAll(/\S+/g)], key=s=>s.toLowerCase().replace(/[’]/g,"'").replace(/^[^\w']+|[^\w']+$/g,""), fw=String(from||"").split(/\s+/).filter(Boolean).map(key);
  let s=0, e=ws.length, fs=0, fe=fw.length;
  while(s<e && fs<fe && key(ws[s][0])===fw[fs]){ s++; fs++; }
  while(e>s && fe>fs && key(ws[e-1][0])===fw[fe-1]){ e--; fe--; }
  return s<e? [ws[s].index, ws[e-1].index+ws[e-1][0].length] : [0,String(to).length];
}
/* '더 자연스럽게 말하면' 문장에서 바뀐 표현을 형광으로. 누르면 한국어 뜻 + 내 단어장에 추가 */
function upText(better,ups){
  const wrap=el("div","aiupwrap"), p=el("p","aitxt"), info=el("div","aiupinfo"); info.hidden=true; const lb=better.toLowerCase(), hits=[];
  for(const u of ups){ const i=lb.indexOf(String(u.to).toLowerCase()); if(i<0 || hits.some(h=>i<h.e && i+u.to.length>h.i)) continue; const [a,b]=u.idea? [0,u.to.length] : upSpan(u.to,u.from); hits.push({i:i+a,e:i+b,u}); }
  hits.sort((a,b)=>a.i-b.i); let at=0, open=null;
  for(const h of hits){ if(h.i>at) p.append(document.createTextNode(better.slice(at,h.i)));
    const m=el("button","aiup",better.slice(h.i,h.e)); m.type="button";
    m.onclick=()=>{ if(open===m){ info.hidden=true; m.classList.remove("on"); open=null; return; } if(open) open.classList.remove("on"); open=m; m.classList.add("on"); info.textContent="";
      const w=h.u.to.replace(/[’]/g,"'"); info.append(el("b",null,w)); if(h.u.ko) info.append(el("p","aiupko",h.u.ko)); if(h.u.why) info.append(el("p","aiwhy",h.u.why)); if(h.u.from) info.append(el("p","aiwhy","내가 한 말 · "+h.u.from));
      const source=h.u.source;
      if(source){
        info.append(el("b","ailab","아이디어 · "+source.topic),
          el("p","aiupko",source.row[0]), el("b","aiwhy",source.row[1]));
        if(source.row[2]) info.append(el("p","aiwhy","예문 · "+source.row[2]));
      }
      const saved=vocAll().some(x=>String(x.w).toLowerCase()===w.toLowerCase());
      const ab=el("button","addvoc",saved? (D.lessonFeedback? "✓ 단어장" : "✓ 내 단어장에 있어요") : (D.lessonFeedback? "+ 단어장" : "+ 내 단어장에 추가")); ab.type="button"; ab.disabled=saved;
      ab.onclick=()=>{ vocAddKo(w,h.u.ko,better.replace(/[’]/g,"'"));
        if(vocAll().some(x=>String(x.w).toLowerCase()===w.toLowerCase())){ ab.textContent=D.lessonFeedback? "✓ 단어장" : "✓ 내 단어장에 담았어요"; ab.disabled=true; }
        else toast("단어장을 저장하지 못했어요.",false); };
      info.append(ab); info.hidden=false; };
    p.append(m); at=h.e; }
  if(at<better.length) p.append(document.createTextNode(better.slice(at)));
  wrap.append(p,info); return wrap;
}
function diffNode(a,b){ const p=el("p","aitxt"); wordDiff(a,b).forEach((d,i)=>{ if(i) p.append(" "); p.append(d.k==="="? document.createTextNode(d.t) : el(d.k==="+"?"ins":"del",null,d.t)); }); return p; }
/* 답변 하나의 첨삭 결과 */
function fixView(text,res){
  const box=el("div","aibox");
  const fx=el("div","aicorr"); const hd=el("div","aihd"); hd.append(el("span","ailab", D.p2rec? "틀린 부분 바로잡기" : "이렇게 고쳐요"), speakBtn(res.corrected,"고친 문장 듣기")); fx.append(hd); // p2rec(v2): 이 칸은 확실히 틀린 것(문법·잘못 쓴 표현)만, 더 좋은 표현은 '더 자연스럽게 말하면'으로
  if(!res.fixes.length) fx.append(el("p","aiok", D.p2rec? "✓ 틀린 곳이 없어요" : "✓ 고칠 곳이 없어요"));
  fx.append(diffNode(text,res.corrected));
  if(res.fixes.length){ const ul=el("ul","ailist");
    for(const f of res.fixes){ const li=el("li"); const tag=el("span","aitag",f.type); tag.style.setProperty("--c",TCOL[f.type]||"var(--blue)");
      const ch=el("p","aich"); ch.append(el("del",null,f.from), document.createTextNode(" → "), el("ins",null,f.to));
      li.append(tag,ch); if(f.why) li.append(el("p","aiwhy",f.why)); ul.append(li); }
    fx.append(ul); }
  box.append(fx);
  if(res.better && (res.better!==res.corrected || res.upgrades?.some(u=>u.idea))){ const ups=Array.isArray(res.upgrades)? res.upgrades : []; const d=el("details","aibetter"); if(ups.length) d.open=true; const sm=el("summary",null,"더 자연스럽게 말하면"); const row=el("div","aihd"); row.append(ups.length? upText(res.better,ups) : el("p","aitxt",res.better), speakBtn(res.better,"자연스러운 문장 듣기")); d.append(sm,row); if(ups.length) d.append(el("p","muted small","형광 표현을 누르면 뜻을 보고 내 단어장에 담을 수 있어요.")); box.append(d); }
  if(res.good) box.append(el("p","aigood","잘한 점 · "+res.good));
  return box;
}
/* 질문마다: 녹음 → 받아쓰기 → '내가 한 말' 확인·수정. 첨삭은 Part 끝에서. */
function recBox(st,key,timed){ // timed = Part 2: 녹음은 타이머 버튼(바로 말하기 시작 / 말하기 끝)이 켜고 꺼요
  MT.ai=MT.ai||{}; const S=()=>MT.ai[key]||(MT.ai[key]={});
  const w=el("div","recbox"); const alive=()=>document.body.contains(w);
  const setText=t=>{ const s=S(); s.text=t; if(MT.fix) delete MT.fix[st.part]; if(MT.onAns) MT.onAns(); mhSaveSoon(); pubKeep(); }; // 답이 바뀌면 그 Part 첨삭을 다시 받게
  const start=async()=>{
    let wasPlaying=false; try{ speechSynthesis.cancel(); }catch(_){} try{ if(spAudio && !spAudio.paused){ wasPlaying=true; spAudio.pause(); spAudio.currentTime=0; } }catch(_){} stopRec(); // 질문 음성이 나오는 중에 누르면 음성을 먼저 끄고 녹음 (iOS 는 재생 중엔 마이크가 막혀요)
    if(wasPlaying) await new Promise(r=>setTimeout(r,250));
    const s=S(); let stream;
    try{ stream=await navigator.mediaDevices.getUserMedia({audio:{channelCount:1,echoCancellation:true,noiseSuppression:false,autoGainControl:true}}); } // 잡음 제거는 자음을 뭉개서 끔 (Whisper 가 잡음에 강함)
    catch(_){ s.err="마이크를 쓸 수 없어요. 브라우저 설정에서 마이크를 허용해 주세요."; draw(); return; }
    s.err=""; s.typing=false; s.editing=false;
    let mr; try{ mr=new MediaRecorder(stream,{audioBitsPerSecond:128000}); }catch(_){ mr=new MediaRecorder(stream); } const chunks=[];
    REC={mr,stream,chunks,t0:Date.now(),key,send:false,timer:setInterval(()=>{ if(alive()) draw(); },1000)};
    mr.ondataavailable=e=>{ if(e.data.size) chunks.push(e.data); };
    mr.onstop=async()=>{ const R=REC; clearInterval(R&&R.timer); stream.getTracks().forEach(t=>t.stop()); REC=null;
      if(R && !R.user) R.send=true; // 전화·알림으로 녹음이 저절로 끊기면 그때까지 말한 부분은 살려요
      if(!R || !R.send){ if(alive()) draw(); return; }
      const blob=new Blob(chunks,{type:mr.mimeType||"audio/webm"});
      if(s.url) URL.revokeObjectURL(s.url); s.url=URL.createObjectURL(blob); s.blob=blob;
      if(Date.now()-R.t0<1500 || blob.size<1500){ s.err="너무 짧아요. 버튼을 누르고 답한 뒤 다시 눌러 주세요."; if(alive()) draw(); return; }
      s.busy=true; if(alive()) draw();
      try{ const r=await aiSTT(blob, [st.q, ...(st.say||[])].join(". ")); if(r.error==="no_speech"){ s.err="말소리가 잘 들리지 않았어요. 마이크 가까이에서 다시 답해 주세요."; } else setText(r.transcript); }
      catch(e){ s.err=aiErrMsg(e); }
      s.busy=false; if(alive()) draw(); };
    mr.onerror=()=>{ try{ if(mr.state!=="inactive") mr.stop(); }catch(_){} };
    stream.getAudioTracks().forEach(t=>{ t.onended=()=>{ try{ if(mr.state!=="inactive") mr.stop(); }catch(_){} }; });
    mr.start(); draw();
  };
  const editor=(val,ph,label,onSave,onCancel)=>{ const ta=el("textarea","aiin"); ta.id="aitxt-"+key; ta.rows=3; ta.value=val||""; ta.placeholder=ph; ta.autocapitalize="off"; ta.spellcheck=false;
    const row=el("div","airow"); if(onCancel){ const no=el("button","btn","취소"); no.type="button"; no.onclick=onCancel; row.append(no); }
    const ok=el("button","btn primary",label); ok.type="button"; ok.onclick=()=>{ const t=ta.value.trim(); if(t) onSave(t); }; row.append(ok);
    const d=el("div","aibox"); d.append(ta,row); return d; };
  const draw=()=>{ w.textContent=""; const s=S();
    if(REC && REC.key===key){ const b=el("button","btn rec on"); b.type="button"; const sec=Math.floor((Date.now()-REC.t0)/1000);
      if(timed){ const p=el("p","aiwait"); p.append(el("i","recdot"), document.createTextNode(` 녹음 중 ${Math.floor(sec/60)}:${String(sec%60).padStart(2,"0")}`)); w.append(p); return; }
      b.append(el("i","recdot"), document.createTextNode(` ${Math.floor(sec/60)}:${String(sec%60).padStart(2,"0")} · 다 말했어요`)); b.onclick=()=>stopRec(true); w.append(b);
      w.append(el("p","muted small","답을 다 말한 뒤 버튼을 눌러 주세요.")); return; }
    const row=el("div","airow");
    if(canRecord() && timed){ if(s.err && !s.text && !s.busy){ const r=el("button","btn rec"); r.type="button"; r.append(el("i","recdot"), document.createTextNode(" 다시 녹음하기")); r.onclick=start; row.append(r); } } // Part 2 는 다시 답하기 없음 (녹음이 실패했을 때만 다시)
    else if(canRecord()){ const r=el("button","btn rec"); r.type="button"; r.append(el("i","recdot"), document.createTextNode(s.text||s.url? " 다시 답하기" : " 말로 답하기")); r.disabled=!!s.busy; r.onclick=start; row.append(r); }
    w.append(row); if(!canRecord()) w.append(el("p","aierr","이 기기에서는 녹음을 할 수 없어요. 사파리·크롬 최신 버전에서 열어 주세요."));
    if(s.typing) w.append(editor(s.text,"영어로 답을 써 보세요","저장",t=>{ setText(t); s.typing=false; s.err=""; draw(); }));
    if(s.url && !s.typing) { const a=el("audio","recaudio"); a.controls=true; a.src=s.url; w.append(a); }
    if(s.busy){ const p=el("p","aiwait"); p.append(el("i","aispin"), document.createTextNode(" 받아쓰는 중이에요…")); w.append(p); }
    if(s.err) w.append(el("p","aierr",s.err));
    if(s.text && !s.busy && !s.typing){
      const said=el("div","aisaid"); said.append(el("span","ailab","내가 한 말"));
      if(s.editing){ said.append(el("p","muted small","잘못 들린 단어만 내가 말한 대로 고쳐 주세요."), editor(s.text,"","저장",t=>{ setText(t); s.editing=false; draw(); },()=>{ s.editing=false; draw(); })); }
      else { said.append(el("p","aitxt",s.text)); const ed=el("button","linkbtn aiedit","잘못 들렸나요? 고치기"); ed.type="button"; ed.onclick=()=>{ s.editing=true; draw(); }; said.append(ed); }
      w.append(said, el("p","muted small aihint",`Part ${st.part}이 끝나면 한 번에 첨삭해 줘요.`));
    }
  };
  w.start=start; draw(); return w;
}
const partAnswers=part=>MT.steps.map((st,i)=>({st,i,a:(MT.ai||{})[i]})).filter(x=>x.st.part===part && x.a && x.a.text);
// 관련 어휘 상자에 쓰이는 자료에서 답변 하나에 필요한 후보만 추려 보낸다.
function ideaVocabFor(st,text){
  const topics=P1Q?.topics||[];
  const stop=new Set(["people","something","describe","think","like","next","often"]);
  const words=s=>(s.toLowerCase().match(/[a-z]{3,}/g)||[]).filter(w=>!GSTOP.has(w) && !stop.has(w))
    .map(w=>w.replace(/(\w{3,})ing$/, "$1").replace(/(\w{3,})s$/, "$1"));
  const terms=new Set(words([st.q,st.topic,text].join(" ")));
  const related={"집·고향":["Home","Hometown"],"일·공부":st.chosen==="study"? ["Study"] : st.chosen==="work"? ["Work"] : ["Study","Work"]};
  const candidates=[];
  for(const tp of topics){
    const same=st.part===1 && (tp.ko===st.topic || related[st.topic]?.includes(tp.en));
    if(st.part===1){
      if(same) for(const row of tp.vocab||[]) candidates.push({topic:tp.ko,row,score:0});
      continue;
    }
    const topicMatch=words(tp.en).some(w=>terms.has(w));
    for(const row of tp.vocab||[]){
      const [phrase,,example]=row;
      const overlap=s=>new Set(words(s).filter(w=>terms.has(w))).size;
      const phraseHits=overlap(phrase), exampleHits=overlap(example||"");
      if(topicMatch || phraseHits || exampleHits>=2)
        candidates.push({row,topic:tp.ko,score:4*phraseHits+2*Number(topicMatch)+exampleHits});
    }
  }
  candidates.sort((a,b)=>b.score-a.score);
  const sources=new Map();
  for(const entry of candidates){
    if(!sources.has(entry.row[0])) sources.set(entry.row[0],entry);
    if(st.part!==1 && sources.size===8) break;
  }
  return sources;
}
/* Part 끝: 답한 질문을 한 번에 첨삭 */
function renderMockReview(app){
  const part=MT.review, S=MT.steps, list=partAnswers(part);
  const lastI=Math.max(...S.map((x,i)=>x.part===part? i : -1)), next=S[lastI+1];
  app.append(lessonBar(()=>{ MT=null; endMock(); render(); }, lastI, S.length));
  const head=el("div","mockq"); head.append(el("span","mpart",`Part ${part} 첨삭`), el("p","mq",`답한 ${list.length}개 질문을 한 번에 고쳐요`)); app.append(head);
  MT.fix=MT.fix||{}; const F=MT.fix[part];
  if(!F){ const sent=list.map(x=>x.i); MT.fix[part]={busy:true};
    const sources=D.lessonFeedback? list.map(({st,a})=>ideaVocabFor(st,a.text)) : [];
    aiFix(part, list.map(({st,a},i)=>D.lessonFeedback
      ? {q:st.q,text:a.text,vocab:[...sources[i].keys()]}
      : {q:st.q,text:a.text}))
      .then(r=>{
        const items=r.items||[];
        items.forEach((item,i)=>{ for(const u of item?.upgrades||[]) u.source=sources[i]?.get(u.idea); });
        if(MT && MT.fix) MT.fix[part]={keys:sent,items,mock:r.mock}; mhSaveSoon(); pubKeep();
      })
      .catch(e=>{ if(MT && MT.fix) MT.fix[part]={err:aiErrMsg(e)}; })
      .finally(()=>{ if(MT && MT.review===part && view.tab==="mock") render(); }); }
  const G=MT.fix[part];
  if(G.busy){ const p=el("p","aiwait"); p.append(el("i","aispin"), document.createTextNode(` Part ${part} 답변을 고치는 중이에요… (보통 10~30초)`)); app.append(p); }
  else if(G.err){ const e=el("div","panel"); e.append(el("p","aierr",G.err)); const again=el("button","btn","다시 시도"); again.type="button"; again.onclick=()=>{ delete MT.fix[part]; render(); }; e.append(again); app.append(e); }
  else {
    list.forEach(x=>{ const k=G.keys.indexOf(x.i), res=k>=0? G.items[k] : null; const card=el("div","mockq airev");
      card.append(el("span","mpart",`Q${S.slice(0,x.i+1).filter(y=>y.part===part).length}`+(part===1? ` · ${x.st.topic}` : "")), el("p","airq",x.st.q));
      const said=el("div","aisaid"); said.append(el("span","ailab","내가 한 말"), el("p","aitxt",x.a.text)); card.append(said);
      card.append(res? fixView(x.a.text,res) : el("p","aierr","이 답은 첨삭을 받지 못했어요."));
      app.append(card); });
    if(G.mock) app.append(el("p","muted small","테스트용 가짜 응답이에요."));
  }
  const nx=el("button","btn primary vstart", next? `Part ${next.part}로 넘어가기` : "모의고사 끝내기"); nx.type="button"; nx.disabled=!!G.busy;
  nx.onclick=()=>{ MT.review=null; MT.i=lastI+1; MT.phase=null; MT.left=0; render(); window.scrollTo(0,0); const n=MT.steps[MT.i]; if(n && canSpeak()) setTimeout(()=>speak(n.q),250); };
  app.append(nx);
}

/* ---------- 내 모의고사 기록 (sendRec 학생): 녹음 다시 듣기 + 선생님 코멘트 ---------- */
let MYREC=null, MYREC_OPEN=null, MYREC_LOADING=false;
const recSeenKey=()=>`bandup-recseen-${slug}`;
async function loadMyRec(force){
  if(MYREC_LOADING || (MYREC && !force)) return MYREC;
  MYREC_LOADING=true;
  try{ const r=await fetch(SB_URL+"/functions/v1/speak-fix/mine?s="+encodeURIComponent(slug)+"&days=60",{headers:{apikey:SB_KEY,Authorization:"Bearer "+SB_KEY,...sessionHeader()}}); const j=await r.json(); MYREC= r.ok? (j.mocks||[]) : []; }
  catch(_){ MYREC=MYREC||[]; }
  MYREC_LOADING=false; return MYREC;
}
const recFmt=m=>{ const a=String(m.at||""); return a? `${+a.slice(5,7)}/${+a.slice(8,10)} ${a.slice(11,16)}` : m.m; };
const mhHidden=()=>store.get(`bandup-mhhide-${slug}`,[]);
function newComments(){ if(!MYREC) return 0; const seen=store.get(recSeenKey(),""), H=mhHidden(); return MYREC.filter(m=>!H.includes(m.m)&&m.review&&hasFb(m.review)&&String(m.review.at)>seen).length; }
/* 모의고사 기록: 끝난 모의고사를 이 기기에 저장 (녹음·내가 한 말·첨삭). sendRec 학생은 선생님 코멘트도 붙여 보여요 */
let MH=null, MH_OPEN=null; const MH_MAX=30;
function mhDB(){ return new Promise((res,rej)=>{ const r=indexedDB.open(`bandup-mock-${slug}`,1); r.onupgradeneeded=()=>r.result.createObjectStore("mocks",{keyPath:"id"}); r.onsuccess=()=>res(r.result); r.onerror=()=>rej(r.error); }); }
async function mhAll(){ try{ const db=await mhDB(); return await new Promise(res=>{ const q=db.transaction("mocks").objectStore("mocks").getAll(); q.onsuccess=()=>res((q.result||[]).sort((a,b)=>String(b.id).localeCompare(String(a.id)))); q.onerror=()=>res([]); }); }catch(_){ return []; } }
let mhTimer=null; function mhSaveSoon(){ const mt=MT; if(!mt) return; touchDay(); clearTimeout(mhTimer); mhTimer=setTimeout(()=>saveMockHist(mt),400); } // 답할 때마다 바로 저장 (끝까지 안 봐도 남음)
async function saveMockHist(mt){
  const answers=mt.steps.map((x,i)=>{ const a=(mt.ai||{})[i]||{}; return {i,part:x.part,topic:x.topic,q:x.q,text:a.text||"",blob:a.blob||null}; }).filter(a=>a.text||a.blob);
  if(!answers.length) return;
  for(const [part,F] of Object.entries(mt.fix||{})){ if(!F||!F.keys||!F.items) continue; F.keys.forEach((k,j)=>{ const a=answers.find(x=>x.i===k); const it=F.items[j]; if(a&&it) a.fix={corrected:it.corrected||"",better:it.better||"",good:it.good||"",upgrades:it.upgrades||[],fixes:(it.fixes||[]).map(f=>({from:f.from,to:f.to,why:f.why,type:f.type}))}; }); }
  const rec={id:mt.id||String(Date.now()),at:new Date(Date.now()+9*3600e3).toISOString().slice(0,19),answers};
  try{ const db=await mhDB(); const tx=db.transaction("mocks","readwrite"); const os=tx.objectStore("mocks"); os.put(rec);
    const all=await mhAll(); all.slice(MH_MAX).forEach(x=>os.delete(x.id)); }catch(_){}
  MH=null;
}
function mhSrv(m){ const fx=n=>((m.fixes&&m.fixes[n]&&m.fixes[n].items)||[]); return {id:m.m,at:m.at,server:true,answers:(m.answers||[]).map(a=>{ const f=fx(a.part).find(x=>x.q===a.q); return {part:a.part,q:a.q,audio:a.audio||"",text:a.transcript||"",url:a.url||"",fix:f? {corrected:f.corrected||"",better:f.better||"",upgrades:f.upgrades||[],fixes:(f.fixes||[]).map(z=>({from:z.from,to:z.to}))} : null}; })}; }
function mhList(){ const H=mhHidden(); const loc=(MH||[]).filter(x=>!H.includes(x.id)); const ids=new Set((MH||[]).map(x=>x.id)); const srv=(MYREC||[]).filter(m=>!ids.has(m.m)&&!H.includes(m.m)).map(mhSrv); return [...loc,...srv].sort((a,b)=>String(b.at).localeCompare(String(a.at))); }
const mhFmt=m=>{ const a=String(m.at||""); return a? `${+a.slice(5,7)}/${+a.slice(8,10)} ${a.slice(11,16)}` : ""; };
const mhReview=m=>{ const r=MYREC&&MYREC.find(x=>x.m===m.id); return r&&r.review? r : null; };
const hasFb=rv=>!!(rv&&(rv.comment||(rv.notes&&Object.keys(rv.notes).length)));
const mhComment=m=>{ const r=mhReview(m); return r&&hasFb(r.review)? r.review : null; };
function mhNote(m,a){ const r=mhReview(m); if(!r||!r.review.notes) return ""; if(a.audio&&r.review.notes[a.audio]) return r.review.notes[a.audio]; const sa=(r.answers||[]).find(x=>x.q===a.q&&(!a.part||x.part===a.part)); return sa&&r.review.notes[sa.audio]||""; }
const mhAKey=(m,a)=>`${m.id}|${a.i!=null?a.i:a.q}`;
function mhSentSet(m){ const S=new Set(store.get(`bandup-mhsent-${slug}`,[]).filter(k=>k.startsWith(m.id+"|")));
  const r=MYREC&&MYREC.find(x=>x.m===m.id); if(r) for(const a of m.answers) if((r.answers||[]).some(x=>x.q===a.q)) S.add(mhAKey(m,a)); return S; }
function mhMarkSent(m,a){ const L=store.get(`bandup-mhsent-${slug}`,[]); const k=mhAKey(m,a); if(!L.includes(k)){ L.push(k); store.set(`bandup-mhsent-${slug}`,L.slice(-600)); } }
async function mhSend(m,a){
  const fd=new FormData(); fd.append("s",slug); fd.append("m",m.id); fd.append("p",String(a.part||0)); fd.append("i",String(a.i||0)); fd.append("q",a.q||""); fd.append("text",a.text||"");
  if(a.fix) fd.append("fix",JSON.stringify(a.fix));
  const t=(a.blob.type||"audio/webm").split(";")[0]; fd.append("audio",a.blob,"answer."+(/mp4|m4a/.test(t)?"m4a":/ogg/.test(t)?"ogg":/wav/.test(t)?"wav":"webm"));
  const base=aiBase(), headers={}; if(base.startsWith(SB_URL+"/")){ headers.apikey=SB_KEY; headers.Authorization="Bearer "+SB_KEY; Object.assign(headers,sessionHeader()); }
  const r=await fetch(base+"send",{method:"POST",headers,body:fd}); const j=await r.json().catch(()=>({}));
  if(!r.ok||!j.ok) throw new Error(j.error||("http "+r.status)); MYREC=null; return j; }
function mockHistPanel(app){
  const p=el("div","panel"); const h=el("div","ghead"); h.append(el("b",null,"내 모의고사 기록"), el("span",null, MH? `${MH.length}회` : "")); p.append(h); app.append(p);
  if(!MH){ p.append(el("p","gtip","불러오는 중…")); mhAll().then(l=>{ MH=l; if(document.body.contains(p)) render(); }); return; }
  if(D.sendRec && !MYREC) loadMyRec().then(()=>{ if(document.body.contains(p)) render(); });
  const LIST=mhList(); h.lastChild.textContent=`${LIST.length}회`;
  if(!LIST.length){ p.append(el("p","gtip","모의고사에서 답하면 여기에 기록이 남아요. 내 녹음과 내가 한 말을 다시 볼 수 있어요.")); return; }
  for(const m of LIST){ const r=el("button","qbmrow recrow"); r.type="button"; const t=el("div");
    const parts=[1,2,3].map(n=>[n,m.answers.filter(a=>a.part===n).length]).filter(x=>x[1]).map(([n,c])=>`Part ${n} · ${c}`).join("  ");
    const cm=mhComment(m); t.append(el("span","from2",mhFmt(m)+" 모의고사"), el("p",null, cm? "💬 "+(cm.comment||"질문별 피드백이 도착했어요") : (parts||`답변 ${m.answers.length}개`)));
    r.append(t, el("span","go","›")); r.onclick=()=>{ MH_OPEN=m.id; render(); window.scrollTo(0,0); };
    const x=el("button","mhdel","지우기"); x.type="button"; x.setAttribute("aria-label","이 기록 지우기");
    x.onclick=async ev=>{ ev.stopPropagation(); if(x.dataset.c!=="1"){ x.dataset.c="1"; x.textContent="정말 지울까요?"; x.classList.add("on"); setTimeout(()=>{ x.dataset.c=""; x.textContent="지우기"; x.classList.remove("on"); },3000); return; }
      await mhRemove(m); render(); };
    const w=el("div","mhwrap"); w.append(r,x); p.append(w); }
}
async function mhRemove(m){ try{ const db=await mhDB(); db.transaction("mocks","readwrite").objectStore("mocks").delete(m.id); }catch(_){}
  const H=mhHidden(); if(!H.includes(m.id)){ H.push(m.id); store.set(`bandup-mhhide-${slug}`,H.slice(-300)); } MH=null; }
function renderMockHist(app){
  if(!MH){ mhAll().then(l=>{ MH=l; render(); }); app.append(el("p","muted small","불러오는 중…")); return; }
  if(D.sendRec && !MYREC){ loadMyRec().then(()=>render()); app.append(el("p","muted small","불러오는 중…")); return; }
  const m=mhList().find(x=>x.id===MH_OPEN); if(!m){ MH_OPEN=null; render(); return; }
  const back=el("button","back","‹ 모의고사"); back.type="button"; back.onclick=()=>{ MH_OPEN=null; render(); }; app.append(back);
  pageHead(app,`${mhFmt(m)} 모의고사`,`답변 ${m.answers.length}개 · 내 녹음과 내가 한 말이에요`);
  const cm=mhComment(m); if(cm){ if(cm.comment){ const c=el("div","focus"); c.append(el("b",null,"선생님 코멘트"), el("p",null,cm.comment)); app.append(c); } if(String(cm.at)>store.get(recSeenKey(),"")) store.set(recSeenKey(),String(cm.at)); }
  const SENT=mhSentSet(m), canSend=D.lessonApp && D.sendRec && !m.server && aiOn(); const pick=new Set();
  let sendBar=null;
  if(canSend){ const can=m.answers.filter(a=>a.blob && !SENT.has(mhAKey(m,a)));
    sendBar=el("div","panel sendbar"); sendBar.append(el("b",null,"🎙️ 선생님께 녹음 보내기"));
    if(!can.length) sendBar.append(el("p","muted small", SENT.size? `보낸 답변 ${SENT.size}개 · 선생님 피드백이 오면 답변 아래에 보여요.` : "보낼 수 있는 녹음이 없어요."));
    else { sendBar.append(el("p","muted small","보내고 싶은 답변을 체크하고 아래 버튼을 눌러 주세요."));
      const all=el("button","nav small","전부 선택"); all.type="button";
      const sb=el("button","btn primary","선택한 답변 보내기 (0)"); sb.type="button"; sb.disabled=true; const msg=el("p","muted small");
      const upd=()=>{ sb.textContent=`선택한 답변 보내기 (${pick.size})`; sb.disabled=!pick.size; all.textContent= pick.size===can.length? "선택 해제" : "전부 선택"; };
      all.onclick=()=>{ const on=pick.size!==can.length; pick.clear(); if(on) can.forEach(a=>pick.add(mhAKey(m,a))); app.querySelectorAll("input.sendpick").forEach(x=>{ x.checked=on; }); upd(); };
      sb.onclick=async()=>{ sb.disabled=true; all.disabled=true; let ok=0, fail=0; const L=can.filter(a=>pick.has(mhAKey(m,a)));
        for(const a of L){ msg.textContent=`보내는 중… ${ok+fail+1}/${L.length}`;
          try{ await mhSend(m,a); ok++; mhMarkSent(m,a); }catch(_){ fail++; } }
        msg.textContent= fail? `${ok}개 보냈어요. ${fail}개는 보내지 못했어요. 다시 눌러 주세요.` : `${ok}개 보냈어요! 선생님 피드백이 오면 여기에 보여요.`;
        if(!fail) setTimeout(()=>render(),1200); else { all.disabled=false; pick.clear(); render(); } };
      sendBar.append(all,sb,msg); sendBar._upd=upd; }
    app.append(sendBar); }
  for(const n of [1,2,3,0]){ const list=m.answers.filter(a=>n? a.part===n : ![1,2,3].includes(a.part)); if(!list.length) continue;
    app.append(el("h3","rech",n? `Part ${n}` : "답변"));
    for(const a of list){ const box=el("div","panel recans"); const k=mhAKey(m,a);
      if(canSend && a.blob){ const lab=el("label","sendrow");
        if(SENT.has(k)) lab.append(el("span","chip ok","✓ 선생님께 보냄"));
        else { const cb=el("input","sendpick"); cb.type="checkbox"; cb.onchange=()=>{ cb.checked? pick.add(k) : pick.delete(k); sendBar&&sendBar._upd&&sendBar._upd(); }; lab.append(cb, el("span",null,"선생님께 보내기")); }
        box.append(lab); }
      box.append(el("b",null,a.q||""));
      if(a.blob||a.url){ const au=document.createElement("audio"); au.controls=true; au.preload="none"; au.src=a.blob? URL.createObjectURL(a.blob) : a.url; box.append(au); }
      box.append(el("p","rectr", a.text? "내가 한 말 · "+a.text : "답변을 받아쓰지 못했어요"));
      if(a.fix&&a.fix.corrected) box.append(el("p","recfix","고친 문장 · "+a.fix.corrected));
      if(a.fix&&a.fix.fixes&&a.fix.fixes.length){ const ul=el("ul","recfixes"); a.fix.fixes.slice(0,5).forEach(f=>ul.append(el("li",null,`${f.from||""} → ${f.to||""}`))); box.append(ul); }
      const nt=mhNote(m,a); if(nt){ const n=el("div","recnote"); n.append(el("b",null,"💬 선생님 피드백"), el("p",null,nt)); box.append(n); }
      app.append(box); } }
  const del=el("button","btn","이 기록 지우기"); del.type="button"; del.style.marginTop="12px";
  del.onclick=async()=>{ if(del.dataset.c!=="1"){ del.dataset.c="1"; del.textContent="정말 지울까요?"; setTimeout(()=>{ del.dataset.c=""; del.textContent="이 기록 지우기"; },3000); return; }
    await mhRemove(m); MH_OPEN=null; render(); };
  app.append(del);
}
function renderMock(app){
  endMock();
  if(!MT && MH_OPEN){ renderMockHist(app); return; }
  if(!MT){
    const back=el("button","back","‹ 홈"); back.type="button"; back.onclick=()=>go("home"); app.append(back);
    pageHead(app,"아이엘츠 모의고사",D.noMockSub? "" : "실제 시험처럼 Part 1 → 2 → 3 순서로 랜덤 질문이 나와요.");
    const info=el("div","panel mockinfo");
    for(const [k,v] of [["Part 1","주제 3개 · 질문 12개 (4~5분)"],["Part 2","큐카드 1장 · 준비 1분 + 말하기 2분"],["Part 3","Part 2 주제 심화 질문 5개 (4~5분)"]]){ const r=el("div","mrow2"); r.append(el("b",null,k), el("span",null,v)); info.append(r); }
    app.append(info);
    if(D.lessonApp && D.sendRec && aiOn()) app.append(el("p","muted small","🎙️ 모의고사가 끝나면 원하는 답변을 골라 선생님께 보낼 수 있어요."));
    if(D.pub) pubStart(app); else {
    const st=el("button","btn primary vstart","모의고사 시작"); st.type="button"; st.onclick=()=>{ MT=buildMock(); render(); window.scrollTo(0,0); }; app.append(st); }
    if(D.partMock) partMockPanel(app); else if(D.p1Mock && P1Q) p1MockPanel(app);
    mockHistPanel(app); return;
  }
  const S=MT.steps, st=S[MT.i]; pubKeep();
  if(MT.review){ renderMockReview(app); return; }
  if(!st){
    if(!(D.partMock && (MT.only || MT.p1only))){ const md=store.get(`bandup-mockday-${slug}`,{}); if(md.d!==today()) { md.d=today(); md.n=0; } if(!MT.counted){ md.n=(md.n||0)+1; MT.counted=1; } store.set(`bandup-mockday-${slug}`,md); }
    if(!MT.saved){ MT.saved=1; saveMockHist(MT); if(D.pub && MT.steps.length) pubEv("done"); }
    const e=el("div","empty"); e.append(el("div","big","✓"), el("h2",null, D.partMock && (MT.only || MT.p1only)? "연습 끝!" : "모의고사 끝!"), el("p",null, MT.p1only? `Part 1 ${S.length}문제를 풀었어요.` : MT.only===2? "Part 2 큐카드 1장을 풀었어요." : MT.only===3? `Part 3 ${S.length}문제를 풀었어요.` : `Part 1 ${S.filter(x=>x.part===1).length}문제 · Part 2 1문제 · Part 3 ${S.filter(x=>x.part===3).length}문제를 풀었어요.`));
    const one=D.partMock && (MT.only || (MT.p1only&&1)), again=el("button","btn primary", one? `Part ${one} 하나 더 연습하기` : "새 모의고사 보기"); again.type="button"; again.onclick=()=>{ if(one>1) PMS[one]=null; MT= one===1? buildP1Mock(P1Q.topics.filter(t=>t.qs && t.qs.length)) : one? buildPart(one) : buildMock(); render(); window.scrollTo(0,0); };
    const bm=el("button","btn","내 모의고사 기록 보기"); bm.type="button"; bm.onclick=()=>{ const id=MT.id; MT=null; MH_OPEN=id; render(); window.scrollTo(0,0); };
    const home=el("button","btn","홈으로"); home.type="button"; home.onclick=()=>{ MT=null; go("home"); };
    if(D.lessonApp && D.sendRec && aiOn()){ bm.classList.remove("primary"); e.append((()=>{ const sd=el("button","btn primary","🎙️ 선생님께 녹음 보내기"); sd.type="button"; sd.onclick=bm.onclick; return sd; })(),bm,home); }
    else if(!one && !D.pub){ bm.classList.add("primary"); e.append(bm,home); }
    else if(D.sendRec && aiOn()){ const sd=el("button","btn primary","🎙️ 선생님께 녹음 보내기"); sd.type="button"; sd.onclick=bm.onclick; e.append(sd,again,bm,home); } else
    if(D.pub){ pubDrop(); e.append(el("p","muted small","다음 모의고사는 내일 열려요. 오늘 틀린 문장은 큐카드에서 다시 연습해 보세요."), bm, home); } else e.append(again,bm,home); app.append(e); return;
  }
  app.append(lessonBar(()=>{ MT=null; endMock(); try{ speechSynthesis.cancel(); }catch(_){} render(); }, MT.i, S.length));
  const box=el("div","mockq");
  box.append(el("span","mpart",`Part ${st.part}`+(st.part===1? ` · ${st.topic}` : "")));
  if(MT.only===3) box.append(el("p","muted small","주제: "+st.topic));
  box.append(el("p","mq",st.q));
  if(st.part===2 && st.say.length){ box.append(el("span","idea-lab","You should say")); const ul=el("ul","say"); st.say.forEach(x=>ul.append(el("li",null,x))); box.append(ul); }
  const tools=el("div","mtools");
  // 질문 녹음 제거 (2026-11-07)
  box.append(tools);
  const p2rec=st.part===2 && !!D.p2rec; // 학생 파일에 "p2rec": true 이면 Part 2 녹음을 타이머 버튼이 켜고 꺼요 (은수·기현만)
  const rb=aiOn()? recBox(st,MT.i,p2rec) : null;
  if(st.part===2){
    const tm=el("div","mtimer"); const lab=el("b",null,""); const btn=el("button","btn"); btn.type="button"; tm.append(lab,btn);
    const show=()=>{ const m=Math.floor(MT.left/60), s2=String(MT.left%60).padStart(2,"0");
      if(MT.phase===null){ lab.textContent="준비 1분 → 말하기 2분"; btn.textContent="1분 준비 시작"; }
      else if(MT.phase==="prep"){ lab.textContent=`준비 중 ${m}:${s2}`; btn.textContent="바로 말하기 시작"; }
      else if(MT.phase==="talk"){ lab.textContent=`말하는 중 ${m}:${s2}`; btn.textContent="말하기 끝"; }
      else { lab.textContent="시간 끝! 다음으로 넘어가세요"; btn.hidden=true; } };
    const finish=byBtn=>{ stopMockTimer(); MT.phase="done"; show(); if(REC && REC.key===MT.i && (p2rec || !byBtn)) stopRec(true); }; // p2rec: 말하기 끝 = 녹음을 보내서 받아쓰기
    const run=(phase,sec,resume)=>{ stopMockTimer(); MT.phase=phase; MT.left=sec; show(); if(phase==="talk" && !resume && rb && p2rec) rb.start(); // 말하기 시작 = 녹음 시작
      mtTimer=setInterval(()=>{ MT.left--; if(MT.left<=0){ if(MT.phase==="prep") run("talk",120); else finish(); } else show(); },1000); };
    btn.onclick=()=>{ if(MT.phase===null) run("prep",60); else if(MT.phase==="prep") run("talk",120); else finish(true); };
    show(); if(MT.phase==="prep"||MT.phase==="talk") run(MT.phase,MT.left,true);
    box.append(tm);
  }
  if(rb) box.append(rb);
  app.append(box);
  if(st.choose && !st.chosen) app.append(el("p","muted small introhint","학생인지 일하는지 영어로 답하면, 거기에 맞는 질문이 이어져요."));
  const partEnd=!S[MT.i+1] || S[MT.i+1].part!==st.part, live=()=>partEnd && aiOn() && partAnswers(st.part).length>0, first=live(), review=()=> D.p2rec? live() : first; // p2rec 학생(은수·기현): 받아쓰기가 끝나면 다시 판단 (Part 2 는 답이 이 질문 하나뿐)
  const label=()=> review()? `Part ${st.part} 첨삭 받기` : MT.i+1<S.length? (S[MT.i+1].part!==st.part? `Part ${S[MT.i+1].part}로 넘어가기` : "다음 질문") : D.partMock && (MT.only || MT.p1only)? "연습 끝내기" : "모의고사 끝내기";
  const nx=el("button","btn primary vstart", label()); nx.type="button"; nx.classList.add("mocknx");
  MT.onAns= D.p2rec? ()=>{ if(document.body.contains(nx)) nx.textContent=label(); } : null;
  nx.onclick=()=>{ if(st.choose && !st.chosen) chooseIntro(introKind(MT.ai&&MT.ai[MT.i]&&MT.ai[MT.i].text),true);
    if(review()){ endMock(); MT.review=st.part; render(); window.scrollTo(0,0); return; }
    endMock(); MT.i++; MT.phase=null; MT.left=0; render(); window.scrollTo(0,0); const n=MT.steps[MT.i]; if(n && canSpeak()) setTimeout(()=>speak(n.q),250); };
  const bar=el("div","mockbar"); bar.append(nx); app.append(el("div","mockbar-sp"), bar); // 다음 버튼은 화면 맨 아래 고정
}

/* ---------- 공개용 앱 (학생 파일 "pub": true): 이름 → 카카오·구글 로그인 → 모의고사 하루 1번 ---------- */
const IN_APP=/Instagram|FBAN|FBAV|KAKAOTALK|NAVER\(|Line\//i.test(navigator.userAgent||"");
const PUB_V=2; // 안내 문구가 크게 바뀌면 올려요. 그러면 다시 동의를 받아요
const pubNeed=()=> !(PROFILE && PROFILE.name) || !!(D.pubAsk && !(PROFILE.agree && PROFILE.agree.v===PUB_V));
function pubName(app){
  const had=!!(PROFILE && PROFILE.name);
  const f=el("form","onb ob2"); f.append(obTop(1), el("h1",null, had? "시작하기 전에\n확인해 주세요" : "반가워요!\n뭐라고 부를까요?"));
  const nm=el("input","obname"); nm.id="p-name"; nm.placeholder="이름 또는 닉네임"; nm.maxLength=12; nm.autocomplete="nickname"; nm.setAttribute("aria-label","이름"); if(had) nm.value=PROFILE.name; else f.append(nm);
  let ck=null;
  if(D.pubAsk){ const box=el("div","aglist"); const mk=(id,t,sub)=>{ const r=el("div","agr"), w=el("label"), i=el("input"); i.type="checkbox"; i.id=id; w.append(i,el("span",null,t)); r.append(w);
      if(sub){ const m=el("button","agm"), d=el("p",null,sub); m.type="button"; m.setAttribute("aria-label",t+" 자세히 보기"); m.setAttribute("aria-expanded","false"); d.hidden=true; m.onclick=()=>{ d.hidden=!d.hidden; m.setAttribute("aria-expanded",String(!d.hidden)); }; r.append(m,d); } box.append(r); return i; };
    const all=mk("ag-all","모두 동의하기"); all.closest(".agr").classList.add("agall");
    ck={ai:mk("ag-ai","[필수] 녹음을 AI 회사(Groq, 미국)로 보내 첨삭","모의고사에서 녹음한 목소리와 답변을 글로 바꾸고 첨삭하려고 보내요. 밴드업 서버에는 녹음을 저장하지 않아요. 하루 횟수는 이 기기에서 만든 무작위 번호로 세요."), age:mk("ag-age","[필수] 만 14세 이상이에요"), stat:mk("ag-stat","[선택] 내 정보와 이용 기록 보내기","이름, 목표 점수, 목적, 시험 날짜, 지금 점수와 방문·모의고사 기록을 밴드업 운영자가 볼 수 있어요. 앱을 고치고 공부 자료를 만드는 데 써요. 동의하지 않아도 모두 쓸 수 있어요.")};
    const L=Object.values(ck); all.onchange=()=>L.forEach(i=>i.checked=all.checked); L.forEach(i=>i.onchange=()=>{ all.checked=L.every(x=>x.checked); });
    const a=el("a","aglink","개인정보 처리방침"); a.href="privacy/"; box.append(a); f.append(box); }
  const err=el("p","onb-err"); err.hidden=true; f.addEventListener("input",()=>{ err.hidden=true; }); const say=t=>{ err.textContent=t; err.hidden=false; }; const b=el("button","btn primary","다음"); b.type="submit"; const ft=el("div","obfoot"); ft.append(err,b); f.append(ft);
  f.onsubmit=e=>{ e.preventDefault(); const n=nm.value.trim(); if(!n){ say("이름을 적어 주세요."); nm.focus(); return; } if(ck && !(ck.ai.checked && ck.age.checked)){ say("필수 항목 두 개에 동의하면 시작할 수 있어요."); return; }
    PROFILE={...(PROFILE||{}),name:n,at:(PROFILE&&PROFILE.at)||today()}; if(ck) PROFILE.agree={v:PUB_V,at:new Date().toISOString(),stat:ck.stat.checked}; store.set(`bandup-profile-${slug}`,PROFILE); D.name=n; pubVisit(); pubInfo(); go("home"); window.scrollTo(0,0); };
  app.append(f);
}
function obTop(n,skip){ const t=el("div","obtop"), d=el("div","obdots"); d.setAttribute("aria-label",`2단계 중 ${n}단계`); d.setAttribute("role","img"); for(let i=1;i<=2;i++) d.append(el("i",i<=n?"on":null)); t.append(d); if(skip) t.append(skip); return t; }
/* 목표: 점수 기준(오버롤·이치·둘 다·과목별), 목적, 시험 날짜, 지금 점수. 건너뛰면 {skip:1} */
const pubAskGoal=()=> !!(D.pubAsk && PROFILE && !PROFILE.goal);
const GW=["유학","이민·비자","취업","교환학생","그냥 공부","기타"], GS=[["L","리스닝"],["R","리딩"],["W","라이팅"],["S","스피킹"]];
const goalTxt=g=>{ if(!g || g.skip || !g.k || g.k==="x") return ""; if(g.k==="s") return GS.filter(x=>g[x[0]]).map(x=>x[1]+" "+g[x[0]]).join(", "); return [["o","b"].includes(g.k)&&g.o? "오버롤 "+g.o : "",["e","b"].includes(g.k)&&g.e? "이치 "+g.e : ""].filter(Boolean).join(", "); };
const goalFields={o:["o"],e:["e"],b:["o","e"],s:["L","R","W","S"]};
function missingGoal(g){
  if(!g || g.skip || !Object.hasOwn(goalFields,g.k)) return "목표 점수 기준을 선택해 주세요.";
  if(!goalFields[g.k].every(key=>typeof g[key]==="string" && /^(?:[4-8]\.[05]|9\.0)$/.test(g[key])))
    return g.k==="s"?"네 과목의 목표 점수를 모두 선택해 주세요.":g.k==="b"?"오버롤과 이치 점수를 모두 선택해 주세요.":"목표 점수를 선택해 주세요.";
  return GW.includes(g.w)?"":"공부 목적을 선택해 주세요.";
}
function pubGoal(app){
  const old=(PROFILE.goal && !PROFILE.goal.skip)? PROFILE.goal : {}, G={...old}, first=!PROFILE.goal;
  const err=el("p","onb-err"); err.setAttribute("role","alert"); err.hidden=true;
  const save=async g=>{
    if(!studentToken){
      PROFILE.goal=g; store.set(`bandup-profile-${slug}`,PROFILE); pubInfo(); go(first||D.myGoal?"home":"pubset"); return;
    }
    if(ok.disabled || missingGoal(g)) return;
    err.hidden=true;
    const fields=Array.from(f.elements); fields.forEach(c=>c.disabled=true); ok.textContent="저장 중…";
    try{
      const j=await accessRequest("goal",{slug,goal:g,first});
      if(j.slug!==slug || missingGoal(j.goal)) throw new Error("unavailable");
      PROFILE.goal=j.goal;
      if(first){ window.scrollTo(0,0); await openStudent(); } else go("home");
    }catch(e){
      if(e.message==="expired"){ forgetStudent(); location.reload(); return; }
      err.hidden=false; err.textContent="저장하지 못했어요. 입력한 내용은 그대로예요. 다시 시도해 주세요.";
      fields.forEach(c=>c.disabled=false); ok.textContent=first?"시작하기":"저장하기";
    }
  };
  const f=el("form","onb ob2");
  if(first && studentToken) f.append(obTop(2));
  else if(first){ const sk=el("button","obskip","건너뛰기"); sk.type="button"; sk.onclick=()=>D.myGoal? go("home") : save({skip:1}); f.append(obTop(2,sk)); }
  else { const bk=el("button","back","‹ 뒤로"); bk.type="button"; bk.onclick=()=>go(studentToken||D.myGoal?"home":"pubset"); f.append(bk); }
  f.append(el("h1",null,"목표가 뭐예요?"));
  const pickBtns=(cls,list,key,label,cb)=>{ const c=el("div",cls); c.setAttribute("role","group"); c.setAttribute("aria-label",label); list.forEach(([v,t])=>{ const b=el("button",null,t); b.type="button"; b.setAttribute("aria-pressed",String(G[key]===v)); b.onclick=()=>{ G[key]= G[key]===v? undefined : v; [...c.children].forEach((x,i)=>x.setAttribute("aria-pressed",String(list[i][0]===G[key]))); if(cb) cb(); if(studentToken) check(); }; c.append(b); }); return c; };
  /* 한 줄: 왼쪽 이름, 오른쪽 값. 줄 전체를 누르면 기기의 고르기 창이 열려요 */
  const line=(label,ctl,show)=>{ const w=el("label","obrow"), v=el("span","obv"); const up=()=>{ const t=show(); v.textContent=t||"선택"; v.classList.toggle("no",!t); }; ctl.setAttribute("aria-label",label); ctl.addEventListener("change",up); up(); w.append(el("span",null,label),v,ctl); return w; };
  const score=(label,key,from)=>{ const sl=el("select"); sl.id="g-"+key; const o0=el("option",null,"선택 안 함"); o0.value=""; sl.append(o0); for(let v=9;v>=from;v-=.5){ const o=el("option",null,v.toFixed(1)); o.value=v.toFixed(1); sl.append(o); } sl.value=G[key]||""; sl.onchange=()=>{ G[key]=sl.value||undefined; if(studentToken) check(); }; return line(label,sl,()=>sl.value); };
  const sec=t=>{ const b=el("section","obsec"); b.append(el("h2",null,t)); f.append(b); return b; };
  const s1=sec(studentToken?"목표 점수 (필수)":"목표 점수"), rows=el("div","obrows"), tip=el("p","obtip","이치(each)는 네 과목이 모두 넘어야 하는 점수예요.");
  const draw=()=>{ rows.textContent=""; const L={o:[["오버롤","o"]],e:[["이치","e"]],b:[["오버롤","o"],["이치","e"]],s:GS.map(x=>[x[1],x[0]])}[G.k]||[]; L.forEach(([t,k])=>rows.append(score(t,k,4))); rows.hidden=!L.length; tip.hidden=!["e","b"].includes(G.k); };
  const modes=[["o","오버롤"],["e","이치"],["b","둘 다"],["s","과목별"]];
  if(!studentToken) modes.push(["x","미정"]);
  s1.append(pickBtns("obseg",modes,"k","목표 점수 기준",()=>draw()),rows,tip); draw();
  sec(studentToken?"목적 (필수)":"목적").append(pickBtns("obgrid",GW.map(x=>[x,x]),"w","목적"));
  const dt=el("input"); dt.type="date"; dt.id="g-x"; dt.min=studentToken && G.x && G.x<today()?G.x:today(); dt.value=G.x||""; dt.onchange=()=>{ G.x=dt.value||undefined; }; dt.onclick=()=>{ try{ dt.showPicker(); }catch(_){} };
  const nr=el("div","obrows"); nr.append(line("시험 날짜",dt,()=>{ if(!dt.value) return ""; const [y,m,d]=dt.value.split("-"); return `${y}년 ${+m}월 ${+d}일`; }),score("지금 오버롤","no",3),score("지금 스피킹","ns",3)); const s3=sec(studentToken?"시험 (선택)":"시험"); s3.append(nr);
  const ok=el("button","btn primary",first?"시작하기":"저장하기"); ok.type="submit"; const ft=el("div","obfoot");
  const help=el("p","obtip goal-help"); help.setAttribute("aria-live","polite");
  function check(){
    help.textContent=missingGoal(G); help.hidden=!help.textContent;
    ok.disabled=!!help.textContent; err.hidden=true;
  }
  if(studentToken){
    ft.append(el("p","obtip","입력한 목표와 시험 정보는 강은수 선생님이 수업 준비를 위해 확인해요."),help,err);
    check();
  }
  ft.append(ok); f.append(ft);
  f.onsubmit=e=>{ e.preventDefault(); const use=goalFields[G.k]||[], g={}; if(G.k) g.k=G.k; [...use,"w","x","no","ns"].forEach(k=>{ if(G[k]) g[k]=G[k]; }); if(studentToken && missingGoal(g)) return check(); save(Object.keys(g).length? g : {skip:1}); };
  app.append(f);
}
/* 이름과 목표 (선택 동의한 사람만). 바뀔 때마다 한 줄을 보내고, 관리자는 마지막 줄을 써요 */
function pubInfo(){ if(!D.statForm || pubNeed() || pubAskGoal() || !PROFILE.agree.stat || localStorage.getItem("bandup-me")) return; pubSend({v:2,u:pubUid(),e:"info",d:today(),nm:String(PROFILE.name).slice(0,12),g:PROFILE.goal&&!PROFILE.goal.skip? PROFILE.goal : {}}); }
/* 이용 기록 (선택 동의한 사람만): 녹음과 답변은 보내지 않아요. 임의 번호 u, 한 일 e, 날짜 d 만 보내요 */
const pubUid=()=>{ let u=""; try{ u=localStorage.getItem("bandup-uid")||""; if(!/^[0-9a-f]{8}$/.test(u)){ u=[...crypto.getRandomValues(new Uint8Array(4))].map(x=>("0"+x.toString(16)).slice(-2)).join(""); localStorage.setItem("bandup-uid",u); } }catch(_){} return u; };
function pubSend(o){ try{ const u=new URL(D.statForm), ids=[...u.searchParams.keys()].filter(k=>k.startsWith("entry.")), fd=new URLSearchParams(); fd.set(ids[0],slug); fd.set(ids[1],"pub"); fd.set(ids[2],JSON.stringify(o));
    const to=D.statForm.split("/viewform")[0]+"/formResponse"; if(!(navigator.sendBeacon && navigator.sendBeacon(to,fd))) fetch(to,{method:"POST",mode:"no-cors",body:fd,keepalive:true}).catch(()=>{}); }catch(_){} }
function pubEv(e,x){ if(!D || !D.statForm || !(PROFILE && PROFILE.agree && PROFILE.agree.stat) || localStorage.getItem("bandup-me")) return;
  const k=`bandup-stat-pv-${slug}`, t=today(); let c=store.get(k,{}); if(c.d!==t) c={d:t}; if((c[e]||0)>=(e==="err"?5:1)) return; c[e]=(c[e]||0)+1; store.set(k,c); pubSend({v:1,u:pubUid(),e,d:t,...(x||{})}); }
function pubVisit(){ if(!D || !D.pub || pubNeed()) return; const seen=store.get(`bandup-stat-first-${slug}`,0); pubEv("visit",{...(seen? {} : {n:1}), f:store.get("bandup-from","")||undefined}); if(PROFILE.agree && PROFILE.agree.stat) store.set(`bandup-stat-first-${slug}`,1); }
/* 링크 끝의 ?f=reel1 은 어디서 왔는지, ?me=1 은 운영자 기기라서 기록에서 빼는 표시 */
function pubFrom(){ const q=new URLSearchParams(location.search), f=(q.get("f")||"").replace(/[^A-Za-z0-9_-]/g,"").slice(0,20); if(f && !store.get("bandup-from","")) store.set("bandup-from",f); if(q.get("me")==="1") localStorage.setItem("bandup-me","1"); if(f || q.get("me")) history.replaceState(null,"",location.pathname); }
function pubSet(app){
  const back=el("button","back","‹ 홈"); back.type="button"; back.onclick=()=>go("home"); app.append(back); pageHead(app,"내 정보 · 의견 보내기","");
  const p1=el("div","panel txbox"), nm=el("input","txin"), m1=el("p","small txmsg",""), b1=el("button","btn","이름 바꾸기"); nm.value=D.name||""; nm.maxLength=12; nm.setAttribute("aria-label","이름"); b1.type="button";
  b1.onclick=()=>{ const n=nm.value.trim(); if(!n) return; PROFILE.name=D.name=n; store.set(`bandup-profile-${slug}`,PROFILE); pubInfo(); m1.textContent="바꿨어요."; }; p1.append(el("b",null,"이름"),nm,b1,m1); app.append(p1);
  { const g=PROFILE.goal||{}, p=el("div","panel txbox"), b=el("button","btn","목표 바꾸기"); b.type="button"; b.onclick=()=>go("pubgoal"); const T=[goalTxt(g)&&"목표 "+goalTxt(g), g.w, g.x&&"시험 "+g.x.slice(5).replace("-","/"), g.ns&&"지금 스피킹 "+g.ns].filter(Boolean); p.append(el("b",null,"목표"),el("p","small muted",T.length? T.join(" · ") : "아직 적지 않았어요."),b); app.append(p); }
  const p2=el("div","panel txbox"), ta=el("textarea","txin"), m2=el("p","small txmsg",""), b2=el("button","btn primary","의견 보내기"); ta.rows=4; ta.maxLength=500; ta.placeholder="불편한 점이나 있었으면 하는 기능을 적어 주세요."; ta.setAttribute("aria-label","의견"); b2.type="button";
  b2.onclick=()=>{ const t=ta.value.trim(); if(t.length<2) return; pubSend({v:1,u:PROFILE.agree&&PROFILE.agree.stat? pubUid() : "",e:"say",d:today(),t}); ta.value=""; m2.textContent="보냈어요. 고마워요!"; }; p2.append(el("b",null,"의견"),el("p","small muted","내 정보 보내기에 동의했으면 누가 보낸 의견인지 운영자가 알 수 있어요. 전화번호 같은 개인정보는 적지 말아 주세요."),ta,b2,m2); app.append(p2);
  const p3=el("div","panel txbox"); p3.append(el("b",null,"개인정보")); const w=el("label","agrow"), i=el("input"), x=el("span"); i.type="checkbox"; i.checked=!!(PROFILE.agree&&PROFILE.agree.stat); x.append(el("b",null,"내 정보와 이용 기록 보내기"),el("small",null,"이름과 목표, 방문·모의고사 기록이에요. 끄면 더 이상 보내지 않아요.")); w.append(i,x);
  i.onchange=()=>{ PROFILE.agree={...PROFILE.agree,stat:i.checked}; store.set(`bandup-profile-${slug}`,PROFILE); if(i.checked) pubInfo(); render(); }; p3.append(w);
  if(i.checked) p3.append(el("p","small muted",`내 번호: ${pubUid()} · 보낸 기록을 지우고 싶으면 이 번호를 인스타그램 @ielts_tim 으로 알려 주세요.`));
  const a=el("a","aglink","개인정보 처리방침 보기 ›"); a.href="privacy/"; p3.append(a);
  const d=el("button","linkbtn txdel","이 기기의 기록 모두 지우기"); d.type="button"; let sure=0; d.onclick=()=>{ if(!sure){ sure=1; d.textContent="한 번 더 누르면 녹음, 카드, 단어장이 모두 지워져요"; return; }
    try{ const keep=["bandup-dev","bandup-me",`bandup-mockone-${slug}`]; Object.keys(localStorage).filter(k=>k.startsWith("bandup-") && !keep.includes(k)).forEach(k=>localStorage.removeItem(k)); }catch(_){} const go2=()=>location.reload(); try{ const q=indexedDB.deleteDatabase(`bandup-mock-${slug}`); q.onsuccess=q.onerror=q.onblocked=go2; }catch(_){ go2(); } }; p3.append(d); app.append(p3);
}
/* 로그인: Supabase PKCE. 카카오·구글 화면에 다녀오면 주소에 ?code= 가 붙어서 돌아와요 */
async function pubGo(provider,msg){
  try{ const v=[...crypto.getRandomValues(new Uint8Array(48))].map(x=>("0"+x.toString(16)).slice(-2)).join("");
    const h=new Uint8Array(await crypto.subtle.digest("SHA-256",new TextEncoder().encode(v))); const c=btoa(String.fromCharCode(...h)).replace(/\+/g,"-").replace(/\//g,"_").replace(/=+$/,"");
    localStorage.setItem("bandup-pkce",v); if(view.tab==="login") localStorage.setItem("bandup-after","mock"); else localStorage.removeItem("bandup-after");
    location.href=SB_URL+"/auth/v1/authorize?provider="+provider+"&redirect_to="+encodeURIComponent(location.origin+location.pathname)+"&code_challenge="+c+"&code_challenge_method=s256"; }
  catch(_){ msg.textContent="로그인을 시작하지 못했어요. 사파리나 크롬에서 다시 열어 주세요."; }
}
let PUB_ERR="";
async function pubAuthReturn(){
  const q=new URLSearchParams(location.search), h=new URLSearchParams(location.hash.replace(/^#/,"")), code=q.get("code"), bad=q.get("error")||h.get("error"); if(!code && !bad) return;
  history.replaceState(null,"",location.pathname); const v=localStorage.getItem("bandup-pkce"), after=localStorage.getItem("bandup-after"); localStorage.removeItem("bandup-pkce"); localStorage.removeItem("bandup-after");
  if(code && v){ try{ cloudSave(await sbAuth("token?grant_type=pkce",{auth_code:code,code_verifier:v})); await cloudSync(false); if(after) view={tab:after}; return; }catch(_){ } }
  PUB_ERR= bad==="access_denied"? "로그인을 취소했어요." : "로그인하지 못했어요. 한 번 더 눌러 주세요."; view={tab:"login"};
}
function pubButtons(box){
  const msg=el("p","small txmsg",PUB_ERR); PUB_ERR=""; const k=el("button","btn soc kakao","카카오로 시작하기"), g=el("button","btn soc google","Google로 시작하기"); k.type=g.type="button";
  k.onclick=()=>pubGo("kakao",msg); g.onclick=()=>pubGo("google",msg); box.append(k);
  if(IN_APP) box.append(el("p","muted small","Google 로그인은 사파리나 크롬에서 열었을 때 쓸 수 있어요.")); else box.append(g);
  box.append(msg);
}
function pubLogin(app){
  const back=el("button","back","‹ 뒤로"); back.type="button"; back.onclick=()=>go("home"); app.append(back);
  const w=el("div","gate"); w.append(el("h1","gate-t","로그인하면 모의고사를\n볼 수 있어요"), el("p","gate-s","하루 한 번 AI가 첨삭해 줘요. 내 실수 카드와 단어장도 계정에 저장돼요.")); const b=el("div","socbox"); pubButtons(b); w.append(b); app.append(w);
}
/* 로그인 없이 쓰는 시험 기간 ("pubOpen": true): 이 기기에서 만든 임의 번호로만 하루 횟수를 세요 */
const pubDev=()=>{ let d=""; try{ d=localStorage.getItem("bandup-dev")||""; if(!/^dev-[0-9a-f]{32}$/.test(d)){ d="dev-"+[...crypto.getRandomValues(new Uint8Array(16))].map(x=>("0"+x.toString(16)).slice(-2)).join(""); localStorage.setItem("bandup-dev",d); } }catch(_){} return d; };
const pubIn=()=> !!(D.pubOpen || cloudSess());
/* 하루 1번: 첫 답변이 글로 바뀐 순간에 세요. 다 못 끝내면 그날 안에 이어서 볼 수 있어요 */
const pubOne=()=>store.get(`bandup-mockone-${slug}`,{});
function pubCount(){ if(!MT) return; const o=pubOne(), t=today(); if(o[t]) return; const n={}; Object.keys(o).sort().slice(-6).forEach(k=>n[k]=o[k]); n[t]=MT.id; store.set(`bandup-mockone-${slug}`,n); pubEv("start"); }
function pubKeep(){ if(!D || !D.pub || !MT || !MT.steps[MT.i] || !pubOne()[today()]) return;
  const ai={}; for(const [k,a] of Object.entries(MT.ai||{})) if(a && a.text) ai[k]={text:a.text}; const fix={}; for(const [k,f] of Object.entries(MT.fix||{})) if(f && f.items) fix[k]=f;
  store.set(`bandup-mtsave-${slug}`,{d:today(),id:MT.id,i:MT.i,review:MT.review||null,phase:MT.phase==="done"?"done":null,steps:MT.steps,ai,fix}); }
function pubDrop(){ try{ localStorage.removeItem(`bandup-mtsave-${slug}`); }catch(_){} }
function pubSaved(){ const m=store.get(`bandup-mtsave-${slug}`,null); return m && m.d===today() && Array.isArray(m.steps) && m.steps[m.i]? m : null; }
const pubHomeLabel=()=> pubSaved()? "모의고사 이어서 보기  ›" : pubOne()[today()]? "✓ 오늘 모의고사 완료" : "모의고사 시작하기  ›";
async function pubResume(m){ const old=(await mhAll()).find(x=>x.id===m.id); if(old) for(const a of old.answers){ const t=m.ai[a.i]||(a.text? m.ai[a.i]={text:a.text} : null); if(t && a.blob){ t.blob=a.blob; t.url=URL.createObjectURL(a.blob); } }
  MT={...m,left:0}; delete MT.d; render(); window.scrollTo(0,0); }
function pubStart(app){
  const m=pubSaved(), done=pubOne()[today()];
  if(!m && done){ const p=el("div","panel pubdone"); p.append(el("b",null,"오늘 모의고사는 끝났어요"), el("p","muted small","하루에 한 번 볼 수 있어요. 밤 12시가 지나면 새 모의고사가 열려요."));
    const a=el("button","btn primary","내 실수 카드 연습하기"), b=el("button","btn","철자 연습하기"); a.type=b.type="button"; a.onclick=()=>go("cards"); b.onclick=()=>go("words"); p.append(a,b); app.append(p); return; }
  if(IN_APP) app.append(el("p","panel small","녹음이 안 되면 화면 위나 아래의 ⋯ 메뉴에서 ‘외부 브라우저에서 열기’를 눌러 주세요."));
  const b=el("button","btn primary vstart", m? "이어서 보기" : pubIn()? "모의고사 시작" : "로그인하고 시작하기"); b.type="button";
  b.onclick=()=>{ if(!pubIn()){ go("login"); return; } if(m){ pubResume(m); return; } MT=buildMock(); render(); window.scrollTo(0,0); };
  app.append(b, el("p","muted small","하루에 한 번 볼 수 있어요. 첫 답변을 녹음하면 오늘 횟수로 세요."));
  if(D.pubOpen) app.append(el("p","muted small","기록은 이 기기에만 저장돼요. 브라우저 기록을 지우면 함께 사라져요."));
}

/* ---------- 이름·목표 정보 ---------- */
let PROFILE=null;
const dday=iso=>{ if(!iso) return null; const t=new Date(today()+"T00:00:00"), d=new Date(iso+"T00:00:00"); return Math.round((d-t)/864e5); };
/* ---------- my own sentences (common app) ---------- */
let MINE=[];
let mineEdit=null;

/* ---------- daily practice deck ---------- */
let dySrc="mix", dyBusy=false; const dyTried=new Set();
const DY_SRC=[["mix","섞어서"],["voc","내 단어장"],["idiom","이디엄"],["idea","아이디어 단어"]];
function dyRand(seed){ let h=2166136261; for(const ch of seed){ h^=ch.charCodeAt(0); h=Math.imul(h,16777619); } return ()=>{ h^=h<<13; h^=h>>>17; h^=h<<5; return ((h>>>0)%100000)/100000; }; }
function dyPick(arr,n,seed){ const r=dyRand(seed), a=arr.slice(); for(let i=a.length-1;i>0;i--){ const j=Math.floor(r()*(i+1)); [a[i],a[j]]=[a[j],a[i]]; } return a.slice(0,n); }
function dyPool(src){
  if(src==="voc") return vocAll().filter(w=>w.ex && /[A-Za-z]/.test(w.ex)).map(w=>({w:w.w, ko:w.ko||"", ex:w.ex, lab:"내 단어장"}));
  if(src==="idiom") return IDIOMS.map(([w,ko,ex])=>({w,ko,ex,lab:"이디엄"}));
  if(src==="idea") return (P1Q&&P1Q.topics||[]).flatMap(t=>(t.vocab||[]).filter(v=>v[2]).map((v,i)=>({w:v[0],ko:v[1],ex:v[2],lab:"Part 1 · "+t.ko,q:(t.qs||[])[i%Math.max(1,(t.qs||[]).length)]})));
  return [];
}
function dyCards(){
  const day=today(), TR=store.get("bandup-tr",{});
  let picks;
  if(dySrc==="mix"){ const v=dyPick(dyPool("voc"),4,day+slug+"v"), i=dyPick(dyPool("idiom"),1,day+slug+"i"); picks=[...v,...i,...dyPick(dyPool("idea"),10-v.length-i.length,day+slug+"d")]; picks=dyPick(picks,picks.length,day+slug+"m"); }
  else picks=dyPick(dyPool(dySrc),10,day+slug+dySrc);
  return picks.map(p=>{ const id="dy-"+dySrc+"-"+p.w.toLowerCase().replace(/[^a-z0-9]+/g,"-"); const tr=TR[p.ex];
    const c={id,kind:"ko",type:"표현",sessions:[],plabel:p.lab,en:p.ex,hint:p.w,
      ko: tr || `'${p.ko||p.w}' 표현을 넣어 영어로 말해 보세요`,
      gram:`<em>${p.w.replace(/[<>&]/g,"")}</em> = ${String(p.ko||"").replace(/[<>&]/g,"")}`+(p.q? `<br>이런 Part 1 질문에 답할 때 써요: <b>${String(p.q).replace(/[<>&]/g,"")}</b>` : "")+(tr? "" : "<br><small>번역을 불러오면 한국어 문장으로 바뀌어요.</small>")};
    VCARDS[id]=c; return c; });
}
async function dyTranslate(list){
  if(dyBusy) return; const TR=store.get("bandup-tr",{}); const need=list.filter(c=>!TR[c.en] && !dyTried.has(c.en)); if(!need.length) return; dyBusy=true; let got=0; need.forEach(c=>dyTried.add(c.en));
  for(const c of need){ try{ const r=await fetch("https://translate.googleapis.com/translate_a/single?client=gtx&sl=en&tl=ko&dt=t&q="+encodeURIComponent(c.en)).then(x=>x.ok? x.json():null); const t=r&&r[0]? r[0].map(x=>x[0]).join("").trim() : ""; if(t){ TR[c.en]=t; got++; } }catch(_){ } }
  const keys=Object.keys(TR); if(keys.length>600) keys.slice(0,keys.length-600).forEach(k=>delete TR[k]);
  store.set("bandup-tr",TR); dyBusy=false; if(got && view.tab==="cards" && cardMode==="daily" && view.deck==null) render();
}
/* ---------- multi-word expressions on a card (false dawn, magic bullet …) ---------- */
let PHRASE_BANK=null;
function phraseBank(){
  if(PHRASE_BANK) return PHRASE_BANK; const m=new Map(); const add=(w,ko,idiom)=>{ w=String(w||"").trim(); if(!/\s/.test(w)||w.length>40) return; if(!idiom && w.split(/\s+/).length<3) return; const k=w.toLowerCase(); if(!m.has(k)) m.set(k,{w,ko:ko||""}); };
  IDIOMS.forEach(([w,ko])=>add(w,ko,1)); (D.words||[]).forEach(x=>add(x.w,x.ko)); if(P1Q&&P1Q.topics) P1Q.topics.forEach(t=>(t.vocab||[]).forEach(v=>add(v[0],v[1])));
  return PHRASE_BANK=m;
}
const PH_SKIP=new Set(["someone","something","sb","sth","a","an","the","to","of","my","your","his","her","its","our","their","be","is","are","was","were"]);
const PH_IRR={got:"get",gotten:"get",went:"go",gone:"go",made:"make",took:"take",taken:"take",had:"have",has:"have",gave:"give",given:"give",ran:"run",came:"come",felt:"feel",built:"build",kept:"keep",fell:"fall",fallen:"fall",turned:"turn",broke:"break",broken:"break"};
const phStem=w=>(PH_IRR[w.toLowerCase()]||w).toLowerCase().replace(/[^a-z']/g,"").replace(/(ies|es|s|ed|ing|'s)$/,"").slice(0,5);
function phIn(phrase,sent){ const S=sent.toLowerCase().split(/[^a-z']+/).filter(Boolean).map(phStem); const P=phrase.toLowerCase().split(/[^a-z']+/).filter(w=>w&&!PH_SKIP.has(w)).map(phStem); if(!P.length) return false; let i=0; for(const p of P){ const j=S.indexOf(p,i); if(j<0 || (i && j-i>3)) return false; i=j+1; } return true; }
const phOk=w=>/\s/.test(w) && /^[A-Za-z' ,.!?-]+$/.test(w) && !/[\d\/()]/.test(w) && !/^-/.test(w) && w.split(" ").length<=6;
const phExact=(w,sent)=>new RegExp("\\b"+w.toLowerCase().replace(/[.*+?^${}()|[\]\\]/g,"\\$&")+"\\b").test(sent.toLowerCase());
function cardPhrases(c){
  const out=new Map(); const g=String(c.gram||"");
  const re=/<em>([^<]+)<\/em>((?:\s*(?:\/|,|·)\s*<em>[^<]+<\/em>)*)\s*(?:\(([^)]*)\))?((?:\s*\+\s*(?:<em>[^<]+<\/em>|[^=<+]{1,14}))*)\s*=\s*([^<.]*)/g; let m;
  while((m=re.exec(g))){ const ko=(m[5]||"").replace(/\s*\(.*$/,"").trim(); const alts=[m[1],...[...(m[2]||"").matchAll(/<em>([^<]+)<\/em>/g)].map(x=>x[1])];
    for(let w of alts){ w=w.replace(/[~+…]/g," ").replace(/\b(someone|something)\b/gi," ").replace(/\s+/g," ").trim(); if(phOk(w) && phIn(w,c.en) && !out.has(w.toLowerCase())) out.set(w.toLowerCase(),{w,ko}); } }
  const re2=/([^<>=.]{1,24}?)\s*=\s*<em>([^<]+)<\/em>/g; while((m=re2.exec(g))){ const ko=m[1].replace(/^.*?[:·>]\s*/,"").replace(/\(.*?\)/g,"").trim(); let w=m[2].replace(/[~+…]/g," ").replace(/\b(someone|something)\b/gi," ").replace(/\s+/g," ").trim(); if(phOk(w) && phIn(w,c.en) && !out.has(w.toLowerCase())) out.set(w.toLowerCase(),{w,ko}); }
  for(const [k,v] of phraseBank()) if(!out.has(k) && phOk(v.w) && phExact(v.w,c.en) && !(/^used to/i.test(v.w) && /(\bam|'m|\bis|\bare|\bwas|\bwere|\bbe|\bget|\bgot|\bgetting|\bbeen)\s+(not\s+)?used to/i.test(c.en))) out.set(k,v);
  if(c.hint && phOk(c.hint) && !out.has(c.hint.toLowerCase())) out.set(c.hint.toLowerCase(),{w:c.hint,ko:""});
  const L=[...out.values()]; const norm=x=>" "+x.w.toLowerCase().replace(/^(a|an|the|be)\s+/,"")+" ";
  const stem=x=>x.w.toLowerCase().split(/[^a-z']+/).filter(w=>w&&!PH_SKIP.has(w)).map(phStem).join(" "); // come up with = came up with → 하나만
  return L.filter(a=>!L.some(b=>b!==a && norm(b).includes(norm(a)) && norm(b)!==norm(a))).filter((a,i,arr)=>arr.findIndex(b=>norm(b)===norm(a) || stem(b)===stem(a))===i).slice(0,4);
}
function renderDecks(app){
  pageHead(app,"큐카드", "수업 시간에 나온 문장을 카드로 연습해요.");
  const hasLesson=D.sessions.length && D.cards.some(c=>(c.sessions||[]).length);
  if(!hasLesson && !D.cards.some(c=>c.manual)){ const e=el("div","empty"); e.append(el("p",null, "아직 수업 기록이 없어요. 첫 수업이 끝나면 수업에서 나온 문장이 여기에 큐카드로 생겨요.")); app.append(e); return; }
  const hasDaily=false; // 매일 연습은 홈의 오늘의 복습으로 통일
  const hasManual=!!(D.manual && D.cards.some(c=>c.manual));
  const nSeg=+!!hasLesson + +hasDaily + +hasManual;
  const seg=el("div","modeseg"+(nSeg===4?" four":nSeg>2?"":" two")); seg.setAttribute("role","tablist");
  if(cardMode!=="session" && !(cardMode==="daily"&&hasDaily) && !(cardMode==="manual"&&hasManual)) cardMode="session";
  const lessonTab=hasLesson || D.group==="ielts";
  if(cardMode==="session" && !lessonTab) cardMode="manual";
  const modes=[...(lessonTab?[["session",(D.sessTab? D.sessTab : D.group==="self"? "스피킹 매트릭스" : "회차별"),(D.sessions.length? `1~${D.sessions[D.sessions.length-1].no}회차` : "수업 기록")]]:[]), ...(hasDaily?[["daily","매일 연습","오늘의 문장 10개"]]:[]), ...(hasManual?[["manual",D.manual.title||"매뉴얼",D.manual.sub||`${D.cards.filter(c=>c.manual).length}장`]]:[])];
  for(const [k,label,sub] of modes){
    const b=el("button"); b.type="button"; b.setAttribute("role","tab"); b.setAttribute("aria-selected",String(cardMode===k));
    b.append(el("b",null,label), el("span",null,sub)); b.onclick=()=>{ cardMode=k; openKey=null; render(); }; seg.append(b);
  }
  if(modes.length>1) app.append(seg);
  let key, list, empty="카드가 없어요.";
  if(cardMode==="session" && !hasLesson){ const e=el("div","empty"); e.append(el("p",null,"아직 수업 기록이 없어요. 첫 수업이 끝나면 수업에서 나온 문장이 여기에 회차별 큐카드로 생겨요.")); app.append(e); return; }
  if(cardMode==="session"){
    if(selSession==null || !D.sessions.some(x=>x.no===selSession)){ selSession= D.sessions[D.sessions.length-1].no; }
    app.append(sessionPicker(selSession, v=>{ selSession=v; render(); }, false));
    key="s"+selSession; list=D.cards.filter(c=>(c.sessions||[]).includes(selSession));
    if(D.noteCards){ noteList(app,list); return; } // 학생 파일에 "noteCards": true 면 뒤집지 않는 영어 첨삭 카드
    { const se=D.sessions.find(x=>x.no===selSession); if(se && (se.vocab||[]).length){ inlineDeck(app,key,list,empty,()=>vocabPage(se)); return; } }
  } else if(cardMode==="daily" && D.dailyFrom==="sessions"){
    const pool=D.cards.filter(c=>(c.sessions||[]).length && D.sessions.some(x=>x.title==="Speaking Matrix" && (c.sessions||[]).includes(x.no)));
    app.append(el("p","muted small dy-note", `지금까지 배운 문장 ${pool.length}개 중에서 매일 10개를 랜덤으로 골라요.`));
    list=dyPick(pool,10,today()+slug+"sm"); key="dys-"+today(); empty="아직 배운 문장이 없어요.";
  } else if(cardMode==="daily"){
    app.append(el("p","muted small dy-note", "매일 바뀌는 생활 영어 문장 10개예요."));
    dySrc="mix";
    list=dyCards(); key="dy-"+dySrc+"-"+today(); empty= dySrc==="voc"? "내 단어장에 예문이 있는 단어가 아직 없어요. 단어를 추가하면 여기서 문장 연습을 할 수 있어요." : "카드가 없어요.";
    dyTranslate(list);
  } else if(cardMode==="manual"){
    key="manual"; list=D.cards.filter(c=>c.manual); empty="매뉴얼 카드가 없어요.";
  } else if(cardMode==="wrong"){
    const all=D.cards.filter(isWrong); key="wrong"; list=[...all.filter(rep),...all.filter(c=>!rep(c))];
  } else if(cardMode==="random"){
    key="rand"; list=(deckState&&deckState.key==="rand")? deckState.ids.map(getCard) : [...D.cards].sort(()=>Math.random()-.5);
  } else {
    key="bm"; list=cbmList().map(getCard).filter(Boolean); empty="카드 아래 ☆ 북마크에 추가를 누르면 여기에 모여요.";
  }
  inlineDeck(app,key,list,empty);
}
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

function vocabPage(se){
  const p=el("div","panel vocpage"); const h=el("div","ghead"); h.append(el("b",null,"오늘 나온 단어"), el("span",null,`${se.vocab.length}개`)); p.append(h);
  p.append(el("p","muted small","눌러서 내 단어장에 담아 두세요. 담은 단어는 단어장과 오늘의 복습에 나와요."));
  const key=`bandup-myvoc-${slug}`; const has=w=>store.get(key,[]).some(x=>x.w.toLowerCase()===w.toLowerCase());
  const list=el("div","vplist");
  const paint=()=>{ list.textContent=""; for(const v of se.vocab){ const r=el("div","vprow"+(has(v.w)?" on":"")); const t=el("div","vpt"); t.append(el("b",null,v.w), el("span",null,v.ko)); if(v.ex) t.append(el("i",null,v.ex));
      const b=el("button","vpadd",has(v.w)?"✓ 담음":"+ 단어장"); b.type="button"; b.disabled=has(v.w);
      b.onclick=()=>{ const m=store.get(key,[]); if(!m.some(x=>x.w.toLowerCase()===v.w.toLowerCase())){ m.push({w:v.w,ko:v.ko,ex:v.ex||"",t:Date.now(),tried:1}); store.set(key,m); statKick(); } paint(); };
      r.append(t,b); list.append(r); }
    const left=se.vocab.filter(v=>!has(v.w)); allb.disabled=!left.length; allb.textContent= left.length? `전부 담기 ${left.length}개` : "모두 담았어요"; };
  const allb=el("button","btn primary"); allb.type="button";
  allb.onclick=()=>{ const m=store.get(key,[]); let t=Date.now(); for(const v of se.vocab) if(!m.some(x=>x.w.toLowerCase()===v.w.toLowerCase())) m.push({w:v.w,ko:v.ko,ex:v.ex||"",t:t++,tried:1}); store.set(key,m); statKick(); paint(); };
  p.append(list, allb); paint(); return p;
}
function noteList(app,list){ // 틀린 문장 → 고친 문장 → 영어 설명 (뒤집기 없음)
  if(!list.length){ const e=el("div","empty"); e.append(el("p",null,"No cards yet.")); app.append(e); return; }
  const wrap=el("div","notes");
  list.forEach((c,i)=>{ const b=el("div","note-card"); b.append(el("span","note-n",String(i+1)));
    if(c.wrong){ const w=el("p","note-wrong"); w.append(el("b",null,"✗ "),document.createTextNode(c.wrong)); b.append(w); }
    const r=el("p","note-right"); r.append(el("b",null,"✓ "),document.createTextNode(c.en+" ")); if(c.wrong && c.say!==false) r.append(speakBtn(c.en,"Listen")); b.append(r);
    if(c.gram){ const g=el("p","note-why"); g.innerHTML=c.gram; b.append(g); }
    wrap.append(b); });
  app.append(wrap);
}
function inlineDeck(app,key,list,empty,tail){
  if(!deckState || deckState.key!==key || (key==="bm" && deckState.ids.length!==list.length)) deckState={key, ids:[...list.map(c=>c.id), ...(tail&&list.length?["__tail"]:[])], i:0};
  const ids=deckState.ids;
  if(!ids.length){ const e=el("div","empty"); e.append(el("p",null,empty)); app.append(e); return; }
  if(deckState.i>=ids.length) deckState.i=ids.length-1;
  const c=getCard(ids[deckState.i]);
  const pg=el("div","prog"); pg.append(el("span",null,`${deckState.i+1} / ${ids.length}`));
  if(key==="rand"){ const sh=el("button","linkbtn","다시 섞기"); sh.type="button"; sh.onclick=()=>{ deckState=null; render(); }; pg.append(sh); }
  app.append(pg);
  const bar=el("div","bar"); const bi=el("i"); bi.style.width=((deckState.i+1)/ids.length*100)+"%"; bar.append(bi); app.append(bar);
  if(ids[deckState.i]==="__tail"){ const tp=tail(); let x0=null; tp.addEventListener("touchstart",e=>{x0=e.touches[0].clientX},{passive:true}); tp.addEventListener("touchend",e=>{ if(x0==null) return; const dx=e.changedTouches[0].clientX-x0; x0=null; if(dx>60) move(-1); },{passive:true}); app.append(tp); }
  else { const sc=flipCard(c); sc.onswipe=d=>move(d); app.append(sc); }
  const acts=el("div","acts arrows");
  const prev=el("button","nav","‹ 이전"); prev.type="button"; prev.disabled=deckState.i===0; prev.onclick=()=>move(-1);
  const next=el("button","nav","다음 ›"); next.type="button"; next.disabled=deckState.i>=ids.length-1; next.onclick=()=>move(1);
  acts.append(prev,next); app.append(acts);
}
const isWrong=c=>c.kind==="fix" || (c.mine && !c.good);
const cbmKey=()=>`bandup-cbm-${slug}`;
const cbmList=()=>store.get(cbmKey(),[]);
const isCbm=id=>cbmList().includes(id);
function toggleCbm(id){ let l=cbmList(); l= l.includes(id)? l.filter(x=>x!==id) : [...l,id]; store.set(cbmKey(),l); statKick(); }


/* ---------- session picker ---------- */
function monthRow(items, cur, onPick){ /* items: [{no,date}] ; returns [rowEl|null, filteredItems] */
  const mk=d=>String(d||"").slice(0,7); const ms=[...new Set(items.map(x=>mk(x.date)).filter(Boolean))];
  if(ms.length<2) return [null,items];
  const curIt=items.find(x=>x.no===cur)||items[items.length-1]; const cm=mk(curIt.date);
  const row=el("div","pchips mchips"); row.setAttribute("role","group"); row.setAttribute("aria-label","월 선택");
  for(const m of ms){ const its=items.filter(x=>mk(x.date)===m); const b=el("button",null,(+m.slice(5,7))+"월"); b.type="button"; b.setAttribute("aria-pressed",String(m===cm)); b.append(el("small",null,its.length+"편")); b.onclick=()=>onPick(its[its.length-1].no); row.append(b); }
  return [row, items.filter(x=>mk(x.date)===cm)];
}
function sessionPicker(current, onPick, withAll=true){
  const wrap=el("div","picker");
  wrap.append(el("span","picker-lab", "회차 선택"));
  const row=el("div","pchips"); row.setAttribute("role","group"); row.setAttribute("aria-label","회차 선택");
  let SS=D.sessions; if(!withAll && SS.some(x=>x.link)){ const [mr,f]=monthRow(SS,current,onPick); if(mr){ wrap.append(mr); SS=f; } }
  const opts=[...(withAll?[["all","전체"]]:[]), ...SS.map(x=>[x.no, x.label? x.label : `${x.no}회`])];
  for(const [v,label] of opts){
    const n = v==="all"? D.cards.length : D.cards.filter(c=>(c.sessions||[]).includes(v)).length;
    const b=el("button",null,label); b.type="button"; b.setAttribute("aria-pressed",String(current===v));
    b.append(el("small",null,String(n)));
    b.onclick=()=>onPick(v); row.append(b);
  }
  wrap.append(row);
  setTimeout(()=>{ const on=row.querySelector('[aria-pressed="true"]'); if(on) on.scrollIntoView({block:"nearest",inline:"center"}); },0);
  return wrap;
}

/* ---------- flip card ---------- */
function flipCard(c, onFlip){
  const scene=el("div","scene");
  const card=el("div","card"+(flipped?" flipped":"")); card.style.setProperty("--c",col(c));
  card.tabIndex=0; card.setAttribute("role","button"); card.setAttribute("aria-label", flipped?"카드 앞면으로 뒤집기":"카드 뒤집기");
  const chipsFor=()=>el("div","chips");
  // front
  const f=el("div","face front"); f.setAttribute("aria-hidden",String(flipped));
  const starBtn=()=>{ const b=el("button","cstar"); b.type="button"; const set=()=>{ const on=isCbm(c.id); b.textContent= on? "★" : "☆"; b.setAttribute("aria-pressed",String(on)); b.setAttribute("aria-label", on? "북마크 해제" : "북마크에 추가"); }; set(); b.onclick=e=>{ e.stopPropagation(); toggleCbm(c.id); document.querySelectorAll(".cstar").forEach(x=>{ const on=isCbm(c.id); x.textContent=on?"★":"☆"; x.setAttribute("aria-pressed",String(on)); }); }; return b; };
  const sideFor=()=>{ const w=el("div","fside"); w.append(el("span","sess",sessLabel(c)), starBtn()); return w; };
  const fh=el("div","fhead"); fh.append(chipsFor(), sideFor()); f.append(fh);
  const fb=el("div","body");
  if(c.vtopic){ fb.append(el("span","from",`${c.vlabel||"주제별 어휘"} · ${c.vtopic}`)); }
  if(c.kind==="fix"){ fb.append(el("span","lab","틀린 문장이에요. 바르게 고쳐 보세요"), (()=>{ const w=el("p","wrong notranslate",c.wrong); w.setAttribute("translate","no"); return w; })()); }
  else { fb.append(el("p","ko",c.ko));
    const hint = c.hint || (c.vtopic? (()=>{ const ws=c.en.split(/\s+/).filter(w=>w.replace(/[^A-Za-z]/g,"").length>2); const k=ws.sort((x,y)=>y.length-x.length)[0]||c.en.split(" ")[0]; return ws.length>1? k.replace(/[^A-Za-z'-]/g,"") : k.replace(/[A-Za-z]+/g,m=>m[0]+"_".repeat(m.length-1)); })() : "");
    if(hint){ const hb=el("p","hint"); hb.append(el("span","hint-tag","힌트"), document.createTextNode(hint)); fb.append(hb); }
  }
  fb.append(el("span","tap","터치해서 정답 보기")); f.append(fb);
  // back
  const b=el("div","face back"); b.setAttribute("aria-hidden",String(!flipped));
  const bh=el("div","fhead"); bh.append(chipsFor(), sideFor()); b.append(bh);
  const bb=el("div","body");
  { const lr=el("div","labrow"); lr.append(el("span","lab", c.kind==="fix"? "이렇게 고쳐요" : "영어로는")); const sb=speakBtn(c.en,"문장 듣기"); sb.tabIndex=flipped?0:-1; const sl=slowBtn(c.en); sl.tabIndex=flipped?0:-1; lr.append(sb,sl); bb.append(lr); }
  const sent=el("div","sent notranslate"); sent.setAttribute("translate","no");
  for(const tok of c.en.split(" ")){
    const m=tok.match(/^([A-Za-z'-]+)([.,!?…]*)$/); const word=m?m[1]:tok, punct=m?m[2]:""; const key=word.toLowerCase();
    const tk=el("span","tok");
    if(G[key] && (!GSTOP.has(key) || key===String(c.hint||"").toLowerCase())){ const w=el("button","w"+(picked===key?" on":""),word); w.type="button"; w.tabIndex=flipped?0:-1;
      w.onclick=e=>{ e.stopPropagation(); picked=key; render(); }; tk.append(w); }
    else tk.append(el("span","p",word));
    if(punct) tk.append(el("span","p",punct));
    sent.append(tk);
  }
  bb.append(sent);
  { const ph=cardPhrases(c); if(ph.length){ const box=el("div","phbox"); box.append(el("span","phlab","표현째로 담기"));
      ph.forEach(p=>{ const inV=()=>vocAll().some(x=>x.w.toLowerCase()===p.w.toLowerCase()); const b=el("button","phadd"+(inV()?" done":"")); b.type="button"; b.tabIndex=flipped?0:-1;
        b.textContent=(inV()?"✓ ":"+ ")+p.w; b.onclick=e=>{ e.stopPropagation(); if(inV()) return; const m=store.get(`bandup-myvoc-${slug}`,[]); m.push({w:p.w, ko:p.ko||"", ex:c.en, t:Date.now(), tried:p.ko?1:undefined}); store.set(`bandup-myvoc-${slug}`,m); b.textContent="✓ "+p.w; b.classList.add("done"); };
        box.append(b); }); bb.append(box); } }
  if(c.mine && c.kind!=="fix" && !c.good && !/발음/.test(c.type||"")){ const mx=el("p","mine-x"); mx.append(el("span",null,"수업 때 이렇게 말했어요"), el("s",null,c.mine)); bb.append(mx); }
  const wb=el("div","wbox"); const inSent=picked && c.en.toLowerCase().split(/[^a-z'-]+/).includes(picked);
  if(inSent && G[picked]){ const [pos,mean,note]=G[picked]; const wt=el("div","wt"); wt.append(el("b",null,picked==="i"?"I":picked), el("span","pos",pos)); wb.append(wt, el("span","mean",mean)); if(note) wb.append(el("span","wn",note));
    { const mine=store.get(`bandup-myvoc-${slug}`,[]); const has=mine.some(x=>x.w.toLowerCase()===picked) || (D.words||[]).some(x=>x.w.toLowerCase()===picked);
      const ab=el("button","addvoc", has? "✓ 내 단어장에 있어요" : `+ '${picked==="i"?"I":picked}' 단어장에 추가`); ab.type="button"; ab.disabled=has;
      ab.onclick=e=>{ e.stopPropagation(); const m=store.get(`bandup-myvoc-${slug}`,[]); if(!m.some(x=>x.w.toLowerCase()===picked)){ m.push({w:picked==="i"?"I":picked, ko:mean, ex:c.en, t:Date.now()}); store.set(`bandup-myvoc-${slug}`,m); }
        ab.textContent="✓ 추가했어요 · 단어장 보기 ›"; ab.disabled=false; ab.classList.add("done"); ab.onclick=ev=>{ ev.stopPropagation(); vcState=null; vcAdd=false; vcMode="list"; go("vocab"); }; };
      { const ps=cardPhrases(c).filter(p=>p.w.toLowerCase().split(/[^a-z'-]+/).map(phStem).includes(phStem(picked)));
        ps.forEach(p=>{ const inV=()=>vocAll().some(x=>x.w.toLowerCase()===p.w.toLowerCase()); const pb=el("button","addvoc phrase"+(inV()?" done":""), inV()? `✓ '${p.w}' 표현이 단어장에 있어요` : `+ '${p.w}' 표현째로 단어장에 추가`); pb.type="button"; pb.disabled=inV();
          pb.onclick=e=>{ e.stopPropagation(); const m=store.get(`bandup-myvoc-${slug}`,[]); if(!m.some(x=>x.w.toLowerCase()===p.w.toLowerCase())){ m.push({w:p.w, ko:p.ko||"", ex:c.en, t:Date.now(), tried:p.ko?1:undefined}); store.set(`bandup-myvoc-${slug}`,m); } pb.textContent=`✓ '${p.w}' 추가했어요`; pb.classList.add("done"); pb.disabled=true; };
          wb.append(pb); }); }
      wb.append(ab); } }
  else { wb.classList.add("empty"); wb.append(el("span","hint","단어를 누르면 뜻이 나와요")); }
  bb.append(wb);
  const gtext = c.gram || [c.note, (D.tips||{})[typeOf(c)]].filter(Boolean).join(" · ");
  if(gtext){ const g=el("div","gram"); g.append(el("b",null, c.vtopic? "예문" : "포인트")); const p=el("p"); if(c.gram) p.innerHTML=c.gram; else p.textContent=gtext; g.append(p); bb.append(g); if(D.grammar && GR){ const gl=grChips(c); if(gl) bb.append(gl); } }
  const fbk=el("button","flipback","↺ 앞면 다시 보기"); fbk.type="button"; fbk.tabIndex=flipped?0:-1; fbk.onclick=e=>{ e.stopPropagation(); setFlip(card,false,onFlip); };
  bb.append(fbk); b.append(bb);
  card.append(f,b);
  card.onclick=()=>{ if(!flipped) setFlip(card,true,onFlip); };
  card.onkeydown=e=>{ if((e.key==="Enter"||e.key===" ") && e.target===card){ e.preventDefault(); setFlip(card,!flipped,onFlip); } };
  scene.append(card);
  // swipe between cards
  let sx=null, sy=null;
  scene.addEventListener("touchstart",e=>{ const t=e.touches[0]; sx=t.clientX; sy=t.clientY; },{passive:true});
  scene.addEventListener("touchend",e=>{ if(sx==null) return; const t=e.changedTouches[0]; const dx=t.clientX-sx, dy=t.clientY-sy; sx=null;
    if(Math.abs(dx)>60 && Math.abs(dx)>Math.abs(dy)*1.5 && scene.onswipe) scene.onswipe(dx<0?1:-1); },{passive:true});
  return scene;
}
function setFlip(card,v,cb){
  flipped=v; card.classList.toggle("flipped",v);
  card.setAttribute("aria-label", v?"카드 앞면으로 뒤집기":"카드 뒤집기");
  card.querySelector(".front").setAttribute("aria-hidden",String(v));
  card.querySelector(".back").setAttribute("aria-hidden",String(!v));
  card.querySelectorAll(".back button").forEach(b=>b.tabIndex=v?0:-1);
  if(!v){ picked=null; setTimeout(()=>{ if(!flipped) render(); },560); }
  if(cb) cb(v);
}


/* ---------- an IELTS idiom a day ---------- */
const IDIOMS=[
 ["once in a blue moon","아주 가끔","I eat fast food once in a blue moon."],
 ["a piece of cake","식은 죽 먹기, 아주 쉬운 일","Making pasta is a piece of cake for me."],
 ["hit the books","열심히 공부하다","I have to hit the books before my IELTS test."],
 ["under the weather","몸이 좀 안 좋은","I was a bit under the weather last week."],
 ["in my element","물 만난 물고기 같은","I'm in my element when I do yoga."],
 ["food for thought","생각할 거리","That documentary gave me a lot of food for thought."],
 ["cost an arm and a leg","엄청 비싸다","Flights to Hawaii cost an arm and a leg in summer."],
 ["go the extra mile","한 발 더 노력하다","My favourite teacher always went the extra mile for us."],
 ["a breath of fresh air","신선한 변화, 기분 전환","Moving to a new city was a breath of fresh air."],
 ["make ends meet","빠듯하게 생활비를 맞추다","Many students work part-time to make ends meet."],
 ["the best of both worlds","두 가지 장점을 다 누리는 것","Living near the city gives me the best of both worlds."],
 ["get the hang of","요령을 터득하다","It took me a while to get the hang of driving."],
 ["on the go","바쁘게 돌아다니는","I'm always on the go, so I often eat quick meals."],
 ["a couch potato","집에서 TV만 보는 사람","On rainy weekends I turn into a couch potato."],
 ["out of the blue","갑자기, 난데없이","Out of the blue, an old friend called me."],
 ["break the ice","어색함을 깨다","Talking about the weather is a good way to break the ice."],
 ["call it a day","오늘은 그만하다","After three hours of studying, I called it a day."],
 ["a blessing in disguise","전화위복","Missing that bus was a blessing in disguise."],
 ["sleep on it","하룻밤 더 생각해 보다","When I have a big decision to make, I usually sleep on it."],
 ["ring a bell","어디서 들어 본 것 같다","That name rings a bell, but I can't remember where I heard it."],
 ["learn the ropes","일의 요령을 배우다","It took me a month to learn the ropes at my new job."],
 ["take it easy","쉬엄쉬엄하다, 푹 쉬다","On Sundays I just take it easy at home."],
 ["not my cup of tea","내 취향이 아니다","Horror movies aren't really my cup of tea."],
 ["broaden my horizons","시야를 넓히다","Travelling abroad really broadened my horizons."],
 ["keep in touch","연락하고 지내다","I still keep in touch with my friends from school."],
 ["bite off more than I can chew","감당 못 할 만큼 일을 벌이다","I bit off more than I could chew this semester."],
 ["from scratch","처음부터, 맨손으로","My aunt started her bakery from scratch."],
 ["beat the traffic","차 막히는 걸 피하다","I leave home early to beat the traffic."],
 ["have a sweet tooth","단 걸 좋아하다","I have a sweet tooth, so I can't resist chocolate."],
 ["all of a sudden","갑자기","All of a sudden, my mind went blank."],
 ["add insult to injury","엎친 데 덮친 격","I missed the bus, and to add insult to injury, it started to rain."],
 ["at the drop of a hat","망설임 없이 바로","My best friend would help me at the drop of a hat."],
 ["bark up the wrong tree","헛다리 짚다","If you think I broke it, you're barking up the wrong tree."],
 ["by the skin of my teeth","간신히, 아슬아슬하게","I caught the last train by the skin of my teeth."],
 ["cut corners","대충 하다, 날림으로 하다","Good restaurants never cut corners with their ingredients."],
 ["get my act together","정신 차리고 제대로 하다","I need to get my act together before my IELTS test."],
 ["hit the nail on the head","정확히 핵심을 찌르다","My teacher hit the nail on the head about my grammar mistakes."],
 ["jump on the bandwagon","유행에 편승하다","Lots of people jumped on the bandwagon and started running."],
 ["kill two birds with one stone","일석이조","I walk to work, so I kill two birds with one stone: I save money and exercise."],
 ["let the cat out of the bag","비밀을 무심코 말해 버리다","My sister let the cat out of the bag about the surprise party."],
 ["let it slide","(잘못을) 그냥 넘어가다","My manager let it slide when I was late once."],
 ["like two peas in a pod","붕어빵처럼 똑 닮은","My cousin and I are like two peas in a pod."],
 ["sit on the fence","어느 편도 들지 않다, 결정을 미루다","I usually sit on the fence when my friends argue."],
 ["take it with a pinch of salt","걸러서 듣다","I take online reviews with a pinch of salt."],
 ["make a living", "생계를 꾸리다", "My uncle makes a living as a taxi driver."],
 ["be cut out for", "~에 소질이 있다, 체질이다", "I'm not cut out for working night shifts."],
 ["wet behind the ears", "풋내기의, 경험이 없는", "When I started my first job, I was still wet behind the ears."],
 ["put all my eggs in one basket", "한 가지에 모든 걸 걸다", "I applied to three universities so I didn't put all my eggs in one basket."],
 ["beat the clock", "마감 전에 해내다", "I beat the clock and finished my essay before midnight."],
 ["burn the candle at both ends", "밤낮없이 무리하다", "Before my exams, I was burning the candle at both ends."],
 ["back to the drawing board", "처음부터 다시", "My first plan failed, so it was back to the drawing board."],
 ["keep my nose to the grindstone", "꾸준히 열심히 일하다", "I'm keeping my nose to the grindstone until my IELTS test."],
 ["hunt for bargains", "싸게 파는 걸 찾아다니다", "I love hunting for bargains at street markets."],
 ["go window-shopping", "아이쇼핑하다", "On weekends I often go window-shopping with my friends."],
 ["pour money down the drain", "돈을 낭비하다", "Buying clothes I never wear is pouring money down the drain."],
 ["fit like a glove", "꼭 맞다", "This jacket fits like a glove."],
 ["the in thing", "유행하는 것", "Running clubs are the in thing in Seoul right now."],
 ["let my hair down", "긴장을 풀고 즐기다", "On holiday I can finally let my hair down."],
 ["give someone a lift", "차로 태워 주다", "My dad gave me a lift to the station."],
 ["hit the road", "길을 나서다, 출발하다", "We hit the road early to beat the traffic."],
 ["at the crack of dawn", "꼭두새벽에", "I got up at the crack of dawn to catch my flight."],
 ["off the beaten track", "인적이 드문, 잘 알려지지 않은", "I prefer quiet places off the beaten track."],
 ["live out of a suitcase", "여기저기 떠돌며 지내다", "When I travel for work, I live out of a suitcase."],
 ["have itchy feet", "여행을 떠나고 싶어 근질근질하다", "After a few months at home, I get itchy feet."],
 ["love at first sight", "첫눈에 반함", "When I saw this city, it was love at first sight."],
 ["fall head over heels", "홀딱 반하다", "I fell head over heels for Canada on my first visit."],
 ["on cloud nine", "날아갈 듯 기쁜", "I was on cloud nine when I got my visa."],
 ["break someone's heart", "마음을 아프게 하다", "It broke my heart to leave my dog in Korea."],
 ["wear my heart on my sleeve", "감정을 숨기지 않고 드러내다", "I wear my heart on my sleeve, so people know when I'm upset."],
 ["a long face", "시무룩한 얼굴", "Why the long face? Did something happen?"],
 ["put myself in someone's shoes", "남의 입장이 되어 보다", "Good teachers put themselves in their students' shoes."],
 ["green with envy", "몹시 부러운", "My friends were green with envy when I moved to Canada."],
 ["down in the dumps", "울적한, 기분이 처진", "I feel down in the dumps on rainy days."],
 ["the apple of my eye", "아주 소중한 사람", "My little niece is the apple of my eye."],
 ["pass with flying colours", "아주 좋은 성적으로 통과하다", "I hope to pass my IELTS test with flying colours."],
 ["rack my brain", "머리를 쥐어짜다", "I racked my brain, but I couldn't remember the word."],
 ["no pain, no gain", "고생 없이는 얻는 것도 없다", "Studying every day is hard, but no pain, no gain."],
 ["not do things by halves", "뭐든 대충 하지 않다", "My mum never does things by halves."],
 ["think outside the box", "틀에서 벗어나 생각하다", "My job requires me to think outside the box."],
 ["brush up on", "(실력을) 다시 다듬다", "I want to brush up on my English before the test."],
 ["teacher's pet", "선생님이 아끼는 학생", "I was never the teacher's pet at school."],
 ["born with a silver spoon in my mouth", "금수저로 태어나다", "He was born with a silver spoon in his mouth."],
 ["flesh and blood", "피붙이, 가족", "I'd do anything for my own flesh and blood."],
 ["run in the family", "집안 내력이다", "Being tall runs in my family."],
 ["the black sheep", "골칫덩이, 이단아", "My cousin is the black sheep of the family."],
 ["eat like a horse", "엄청 많이 먹다", "My brother is thin, but he eats like a horse."],
 ["make my mouth water", "군침이 돌게 하다", "The smell of fresh bread makes my mouth water."],
 ["spoil my appetite", "입맛을 떨어뜨리다", "Don't eat snacks now. They'll spoil your appetite."],
 ["have my cake and eat it", "두 마리 토끼를 다 잡으려 하다", "I want to save money and travel a lot, but I can't have my cake and eat it."],
 ["take a rain check", "다음으로 미루다", "Can I take a rain check on dinner tonight?"],
 ["ill at ease", "불편한, 불안한", "I feel ill at ease in big crowds."],
 ["pull my socks up", "분발하다", "I need to pull my socks up if I want a band 7."],
 ["at death's door", "다 죽어 가는, 몹시 아픈", "I had a bad flu and felt like I was at death's door."],
 ["safe and sound", "무사히", "We got home safe and sound after the storm."],
 ["fight for my life", "사투를 벌이다", "The patient was fighting for his life in hospital."],
 ["set alarm bells ringing", "경각심을 불러일으키다", "Rising temperatures have set alarm bells ringing."],
 ["do wonders for", "~에 아주 좋다", "Yoga has done wonders for my back."],
 ["get back to nature", "자연으로 돌아가다", "Camping is a great way to get back to nature."],
 ["a drop in the ocean", "새 발의 피", "One plastic bag is a drop in the ocean, but it all adds up."],
 ["a hot potato", "뜨거운 감자, 민감한 문제", "Climate change is a political hot potato."],
 ["none of my business", "내가 상관할 일이 아닌", "What my neighbours do is none of my business."],
 ["plain sailing", "순조로운", "Moving to Canada wasn't all plain sailing."],
 ["pressed for time", "시간에 쫓기는", "I'm always pressed for time in the morning."],
 ["better late than never", "늦더라도 안 하는 것보다 낫다", "I started studying English at 30, but better late than never."],
 ["tighten my belt", "허리띠를 졸라매다", "Prices went up, so I had to tighten my belt."],
 ["save for a rainy day", "만일을 대비해 저축하다", "I try to save some money for a rainy day."],
 ["a dog-eat-dog world", "치열한 경쟁 사회", "The job market is a dog-eat-dog world."],
 ["it never rains but it pours", "안 좋은 일은 겹쳐서 온다", "I lost my phone and then my wallet. It never rains but it pours."],
 ["have a whale of a time", "아주 즐거운 시간을 보내다", "We had a whale of a time in Hawaii."],
 ["fight like cat and dog", "만나기만 하면 싸우다", "My sister and I used to fight like cat and dog."],
 ["a friend in need is a friend indeed", "어려울 때 친구가 진짜 친구", "She helped me move house. A friend in need is a friend indeed."],
 ["get on like a house on fire", "금방 친해지다", "My Brazilian friend and I got on like a house on fire."],
 ["birds of a feather flock together", "유유상종", "We all love yoga. Birds of a feather flock together."],
 ["know someone inside out", "속속들이 알다", "My best friend knows me inside out."],
 ["go back a long way", "오래 알고 지내다", "My best friend and I go back a long way."],
];
const IDIOM_EXKO=["저는 패스트푸드를 아주 가끔 먹어요.", "파스타 만드는 건 저한테 식은 죽 먹기예요.", "아이엘츠 시험 전에 열심히 공부해야 해요.", "지난주에 몸이 좀 안 좋았어요.", "요가할 때 저는 물 만난 물고기 같아요.", "그 다큐멘터리는 생각할 거리를 많이 줬어요.", "여름에는 하와이 가는 비행기표가 엄청 비싸요.", "제가 제일 좋아하던 선생님은 늘 저희를 위해 한 발 더 애써 주셨어요.", "새 도시로 이사한 건 신선한 활력이 됐어요.", "많은 학생들이 생활비를 벌려고 아르바이트를 해요.", "도시 근처에 살아서 두 가지 장점을 다 누려요.", "운전에 익숙해지는 데 시간이 좀 걸렸어요.", "저는 늘 바빠서 간단한 음식을 자주 먹어요.", "비 오는 주말에는 소파에서 뒹굴기만 해요.", "갑자기 옛 친구한테서 전화가 왔어요.", "날씨 이야기는 어색함을 깨기 좋은 방법이에요.", "세 시간 공부하고 나서 오늘은 그만했어요.", "그 버스를 놓친 게 오히려 전화위복이었어요.", "중요한 결정을 할 때는 보통 하룻밤 자면서 생각해 봐요.", "그 이름은 들어 본 것 같은데, 어디서 들었는지 기억이 안 나요.", "새 직장에서 일을 익히는 데 한 달 걸렸어요.", "일요일에는 그냥 집에서 푹 쉬어요.", "공포 영화는 제 취향이 아니에요.", "해외여행은 정말 제 시야를 넓혀 줬어요.", "학교 때 친구들과 아직도 연락하고 지내요.", "이번 학기에 감당 못 할 만큼 일을 벌였어요.", "이모는 빵집을 맨땅에서부터 시작했어요.", "차 막히기 전에 가려고 일찍 집을 나서요.", "저는 단것을 좋아해서 초콜릿을 못 참아요.", "갑자기 머리가 하얘졌어요.", "버스를 놓쳤는데, 설상가상으로 비까지 오기 시작했어요.", "제 가장 친한 친구는 부르면 바로 저를 도와줄 거예요.", "제가 그걸 망가뜨렸다고 생각한다면 헛다리 짚은 거예요.", "아슬아슬하게 막차를 탔어요.", "좋은 식당은 재료로 절대 대충 하지 않아요.", "아이엘츠 시험 전에 정신 차리고 제대로 해야 해요.", "선생님이 제 문법 실수를 정확히 짚어 주셨어요.", "많은 사람들이 유행에 따라 달리기를 시작했어요.", "걸어서 출근하니까 돈도 아끼고 운동도 하고, 일석이조예요.", "여동생이 깜짝 파티 비밀을 말해 버렸어요.", "제가 한 번 늦었을 때 매니저가 그냥 넘어가 줬어요.", "사촌과 저는 판박이처럼 닮았어요.", "친구들이 싸우면 저는 보통 어느 편도 안 들어요.", "온라인 후기는 걸러서 들어요.", "삼촌은 택시 운전으로 생계를 꾸려요.", "저는 야간 근무 체질이 아니에요.", "첫 직장을 시작했을 때 저는 아직 풋내기였어요.", "대학 세 군데에 지원해서 한 곳에 다 걸지 않았어요.", "시간에 맞춰서 자정 전에 에세이를 끝냈어요.", "시험 전에 밤낮없이 무리했어요.", "첫 계획이 실패해서 처음부터 다시 시작했어요.", "아이엘츠 시험 때까지 꾸준히 열심히 할 거예요.", "길거리 시장에서 싼 물건 찾는 걸 좋아해요.", "주말에는 친구들과 자주 아이쇼핑을 해요.", "신발이 너무 작아서 반품했어요.", "안 입을 옷을 사는 건 돈을 버리는 거예요.", "이 재킷은 몸에 딱 맞아요.", "요즘 서울에서는 러닝 크루가 유행이에요.", "휴가 때는 드디어 마음껏 긴장을 풀 수 있어요.", "아빠가 역까지 태워 주셨어요.", "차 막히기 전에 가려고 일찍 출발했어요.", "비행기를 타려고 새벽같이 일어났어요.", "저는 사람들이 잘 안 가는 조용한 곳을 좋아해요.", "출장 다닐 때는 여행 가방 하나로 지내요.", "몇 달 집에만 있으면 어디론가 떠나고 싶어져요.", "이 도시를 봤을 때 첫눈에 반했어요.", "처음 갔을 때 캐나다에 홀딱 반했어요.", "비자가 나왔을 때 날아갈 듯 기뻤어요.", "강아지를 한국에 두고 오는 게 너무 마음 아팠어요.", "저는 감정이 얼굴에 다 드러나서 사람들이 제가 속상한 걸 알아요.", "왜 그렇게 시무룩해? 무슨 일 있었어?", "좋은 선생님은 학생 입장에서 생각해요.", "제가 캐나다로 이사 갔을 때 친구들이 엄청 부러워했어요.", "비 오는 날엔 기분이 처져요.", "그녀 이름을 까먹었을 때 너무 부끄러웠어요.", "어린 조카는 제 눈에 넣어도 안 아파요.", "아이엘츠 시험을 아주 좋은 성적으로 통과하고 싶어요.", "Part 2 템플릿을 통째로 외웠어요.", "머리를 쥐어짜 봤는데 그 단어가 생각이 안 났어요.", "매일 공부하는 건 힘들지만, 고생 없이는 얻는 것도 없어요.", "엄마는 무슨 일이든 대충 하는 법이 없어요.", "제 일은 틀에서 벗어나 생각하는 게 필요해요.", "시험 전에 영어 실력을 다시 다듬고 싶어요.", "학교 다닐 때 저는 선생님이 편애하는 학생은 아니었어요.", "그는 금수저로 태어났어요.", "가족을 위해서라면 뭐든 할 거예요.", "저희 집안은 키가 큰 내력이 있어요.", "사촌은 집안의 골칫덩이예요.", "남동생은 말랐는데 엄청 많이 먹어요.", "갓 구운 빵 냄새를 맡으면 군침이 돌아요.", "지금 간식 먹지 마. 밥맛 떨어져.", "돈도 모으고 여행도 많이 하고 싶지만, 두 마리 토끼를 다 잡을 순 없어요.", "오늘 저녁은 다음으로 미뤄도 될까요?", "사람 많은 곳에서는 마음이 불편해요.", "밴드 7을 받고 싶으면 정신 바짝 차려야 해요.", "독감이 심해서 죽을 것 같았어요.", "폭풍이 지나고 다들 무사히 집에 왔어요.", "제 오래된 노트북이 결국 고장 났어요.", "그 환자는 병원에서 생사를 오가고 있었어요.", "기온이 올라가면서 경고등이 켜졌어요.", "요가는 제 허리에 효과 만점이었어요.", "캠핑은 자연으로 돌아가기 좋은 방법이에요.", "비닐봉지 하나는 새 발의 피지만, 모이면 커요.", "기후 변화는 정치적으로 민감한 문제예요.", "비가 억수같이 와서 집에 있었어요.", "이웃들이 뭘 하든 제가 상관할 일이 아니에요.", "캐나다로 이사하는 게 순탄하기만 하진 않았어요.", "아침에는 늘 시간에 쫓겨요.", "서른에 영어 공부를 시작했지만, 늦더라도 안 하는 것보단 나아요.", "물가가 올라서 허리띠를 졸라매야 했어요.", "힘들 때를 대비해서 돈을 조금씩 모으려고 해요.", "취업 시장은 정말 치열한 세상이에요.", "온라인 수업은 학생들에게 공평한 기회를 줄 수 있어요.", "핸드폰을 잃어버리고 지갑까지 잃어버렸어요. 안 좋은 일은 한꺼번에 와요.", "하와이에서 정말 신나게 놀았어요.", "언니랑 저는 예전에 앙숙처럼 싸웠어요.", "그녀가 이사를 도와줬어요. 어려울 때 친구가 진짜 친구예요.", "브라질 친구랑 저는 금방 죽이 잘 맞았어요.", "우리 모두 요가를 좋아해요. 끼리끼리 모이는 법이죠.", "제 가장 친한 친구는 저를 속속들이 알아요.", "가장 친한 친구와 저는 오래 알고 지낸 사이예요.", "아빠가 남동생과 미래에 대해 터놓고 진지하게 이야기했어요."]; // IDIOMS 예문 한글 뜻 (순서 같음)
let idiomShift=0, idiomTimer=null;
const dailyIdiomKST = !!window.BANDUP_HOME?.dailyIdiomKST;
const IDIOM_DAY_MS = 86400000;
const KST_OFFSET_MS = 9 * 3600000;
function idiomToday(now=Date.now()){
  if(dailyIdiomKST) return Math.floor((now + KST_OFFSET_MS) / IDIOM_DAY_MS) % IDIOMS.length;
  const d=new Date(now);
  const dayNo=Math.floor(Date.UTC(d.getFullYear(),d.getMonth(),d.getDate())/IDIOM_DAY_MS);
  const position=D.idiom3 ? dayNo*3 + idiomShift%3 : dayNo + idiomShift;
  return ((position % IDIOMS.length) + IDIOMS.length) % IDIOMS.length;
}
function stopIdiomTimer(){
  clearTimeout(idiomTimer);
  idiomTimer=null;
}
function scheduleKoreanIdiom(){
  stopIdiomTimer();
  const now=Date.now();
  const i=idiomToday(now);
  const home=document.querySelector(".quote.daily-idiom");
  if(home && home.dataset.idiom!==String(i)) home.replaceWith(quoteBox(i));
  // Keep the list in sync without resetting search input, examples, or an active card session.
  const list=document.querySelector(".idlist");
  const current=list?.querySelector(".idrow.today");
  const next=list?.querySelector(`[data-idiom="${i}"]`);
  if(current && next && next!==current){
    current.classList.remove("today");
    next.classList.add("today");
    next.querySelector(".idt").prepend(current.querySelector(".idtag"));
    list.prepend(next);
  }
  idiomTimer=setTimeout(scheduleKoreanIdiom, IDIOM_DAY_MS - (now + KST_OFFSET_MS) % IDIOM_DAY_MS);
}
if(dailyIdiomKST){
  document.addEventListener("visibilitychange",()=>{ if(!document.hidden) scheduleKoreanIdiom(); });
  window.addEventListener("pageshow",scheduleKoreanIdiom);
  window.addEventListener("focus",scheduleKoreanIdiom);
}
function startIdiomTimer(){
  if(dailyIdiomKST) return scheduleKoreanIdiom();
  stopIdiomTimer();
  idiomTimer=setInterval(()=>{
    const x=document.querySelector(".quote.notice");
    if(!x) return stopIdiomTimer();
    if(document.hidden) return;
    idiomShift++;
    const n=quoteBox();
    n.classList.add("slidein");
    x.replaceWith(n);
  },5000);
}
function quoteBox(i=idiomToday()){
  const [idiom,ko]=IDIOMS[i];
  const x=el("button","quote notice");
  x.type="button";
  const line=el("span","n-line");
  const expression=el("b","n-idiom",idiom);
  expression.lang="en";
  line.append(el("span","n-tag","오늘의 idiom"),expression);
  if(dailyIdiomKST){
    x.classList.add("daily-idiom");
    x.dataset.idiom=String(i);
    line.append(el("span","n-mean",ko));
  }
  x.setAttribute("aria-label",`오늘의 아이엘츠 idiom: ${idiom}${dailyIdiomKST ? ". "+ko : ""}. 누르면 전체 idiom 보기`);
  x.append(line,el("span","n-next","›"));
  x.onclick=()=>{
    if(!dailyIdiomKST) stopIdiomTimer();
    else idQuery="";
    idState=null; idMode="list"; idAll=false;
    go("idioms",dailyIdiomKST ? {} : {start:i});
  };
  return x;
}

/* ---------- idiom study page ---------- */
let idMode="list", idState=null, idOpen=new Set(), idQuery="", idAll=false;
function renderIdioms(app){ touchDay();
  const back=el("button","back","‹ 홈"); back.type="button"; back.onclick=()=>go("home"); app.append(back);
  if(!dailyIdiomKST && D.idiom3&&!idAll&&idMode==="list") pageHead(app,"오늘의 idiom 3개","뜻과 예문을 같이 외워 보세요"); else pageHead(app,"Idiom",`${IDIOMS.length}개 · 누르면 예시가 나와요`);
  if(D.noIdCard) idMode="list";
  const seg=el("div","modeseg two"); seg.setAttribute("role","tablist");
  if(!D.noIdCard) for(const [k,label] of [["list","전체 보기"],["card","카드로 공부"]]){ const b=el("button"); b.type="button"; b.setAttribute("role","tab"); b.setAttribute("aria-selected",String(idMode===k)); b.append(el("b",null,label)); b.onclick=()=>{ idMode=k; render(); }; seg.append(b); }
  if(!D.noIdCard) app.append(seg);
  const start=view.start!=null? view.start : idiomToday();
  if(idMode==="list" && !dailyIdiomKST && D.idiom3 && !idAll){
    const d0=new Date(); const dayNo=Math.floor(Date.UTC(d0.getFullYear(),d0.getMonth(),d0.getDate())/86400000);
    const box=el("div","idlist");
    [0,1,2].forEach(k=>{ const i=((dayNo*3+k)%IDIOMS.length+IDIOMS.length)%IDIOMS.length; const [en,ko,ex]=IDIOMS[i];
      const r=el("div","idrow today"); const t=el("div","idt"); const exb=el("p","idex",ex); if(IDIOM_EXKO[i]) exb.append(el("span","idexko",IDIOM_EXKO[i])); t.append(el("span","idtag",`오늘의 idiom ${k+1}`), el("b",null,en), el("span","idko",ko), exb); r.append(t); box.append(r); });
    const more=el("button","btn",`전체 idiom 보기 (${IDIOMS.length}개)`); more.type="button"; more.style.marginTop="14px"; more.onclick=()=>{ idAll=true; render(); };
    app.append(box, more); return;
  }
  if(idMode==="list"){
    const sq=el("input","idsearch"); sq.id="idsearch"; sq.type="search"; sq.placeholder="영어나 한국어로 검색 (예: rain, 기회)"; sq.value=idQuery; sq.autocomplete="off"; sq.setAttribute("aria-label","idiom 검색");
    const none=el("p","muted small idnone","찾는 idiom이 없어요."); none.hidden=true;
    const filt=()=>{ idQuery=sq.value; const q=sq.value.trim().toLowerCase(); const re= /[a-z]/.test(q)? new RegExp("(^|[^a-z])"+q.replace(/[.*+?^${}()|[\]\\]/g,"\\$&")) : null; let n=0; box.querySelectorAll(".idrow").forEach(r=>{ const hit=!q || (re? re.test(r.dataset.k) : r.dataset.k.includes(q)); r.hidden=!hit; if(hit) n++; }); none.hidden=n>0; };
    sq.oninput=filt; app.append(sq);
    const box=el("div","idlist");
    const order=[start, ...IDIOMS.map((_,i)=>i).filter(i=>i!==start)];
    order.forEach((i,n)=>{ const [en,ko,ex]=IDIOMS[i];
      const r=el("button","idrow"+(n===0?" today":"")); r.type="button"; if(dailyIdiomKST) r.dataset.idiom=String(i); r.dataset.k=(en+" "+ko+" "+ex).toLowerCase(); const open=idOpen.has(i); r.setAttribute("aria-expanded",String(open));
      const t=el("div","idt"); if(n===0) t.append(el("span","idtag","오늘의 idiom")); t.append(el("b",null,en), el("span","idko",ko));
      const exl=el("p","idex",ex); exl.hidden=!open; t.append(exl);
      r.append(t, el("span","idchev",open?"▴":"▾"));
      r.onclick=()=>{ if(idOpen.has(i)) idOpen.delete(i); else idOpen.add(i); exl.hidden=!idOpen.has(i); r.setAttribute("aria-expanded",String(idOpen.has(i))); r.querySelector(".idchev").textContent=idOpen.has(i)?"▴":"▾"; };
      box.append(r); });
    app.append(box, none); if(idQuery) filt(); return;
  }
  if(!idState){ const rest=IDIOMS.map((_,i)=>i).filter(i=>i!==start).sort(()=>Math.random()-.5); idState={ids:[start,...rest], i:0, show:false}; }
  const S=idState, [en,ko,ex]=IDIOMS[S.ids[S.i]];
  const pg=el("div","prog"); pg.append(el("span",null,`${S.i+1} / ${S.ids.length}`)); const sh=el("button","linkbtn","다시 섞기"); sh.type="button"; sh.onclick=()=>{ idState=null; view.start=null; render(); }; pg.append(sh); app.append(pg);
  const bar=el("div","bar"); const bi=el("i"); bi.style.width=((S.i+1)/S.ids.length*100)+"%"; bar.append(bi); app.append(bar);
  const c=el("button","idcard"); c.type="button";
  const top=el("div","idc-top"); top.append(el("b",null,en)); c.append(top);
  if(S.show){ c.append(el("p","idc-ko",ko), el("p","idc-ex",ex)); } else c.append(el("p","idc-hint","무슨 뜻일까요? 눌러서 뜻과 예시 보기"));
  c.onclick=()=>{ S.show=!S.show; render(); }; app.append(c);
  const mv=d=>{ S.i=Math.max(0,Math.min(S.ids.length-1,S.i+d)); S.show=false; render(); };
  const acts=el("div","acts arrows");
  const prev=el("button","nav","‹ 이전"); prev.type="button"; prev.disabled=S.i===0; prev.onclick=()=>mv(-1);
  const next=el("button","nav","다음 ›"); next.type="button"; next.disabled=S.i>=S.ids.length-1; next.onclick=()=>mv(1);
  acts.append(prev,next); app.append(acts);
}

/* ---------- personal vocabulary (from class "오늘의 단어") ---------- */
let vcMode="list", vcState=null, vcOpen=new Set(), vcQuery="";
function vocAll(){ const mine=store.get(`bandup-myvoc-${slug}`,[]); const hid=new Set(store.get(`bandup-vochide-${slug}`,[])); return [...mine.slice().reverse().map(w=>({...w,mine:true})), ...(D.words||[]).filter(w=>!hid.has(w.w.toLowerCase())).slice().sort((a,b)=>(b.s||0)-(a.s||0))]; }
let vcAdd=false, vcOcr=null;
let DICT=null;
function loadDict(){ if(DICT) return Promise.resolve(DICT); return fetch("data/dict.json",{cache:"no-cache"}).then(r=>r.ok? r.json():{}).catch(()=>({})).then(j=>(DICT=j||{})); }
function vocLocal(w){
  const k=w.toLowerCase(); let ko="", ex="";
  if(DICT && DICT[k]) return {ko:DICT[k].ko||"", ex:DICT[k].ex||"", src:"d"};
  for(const se of (D.sessions||[])) for(const v of (se.vocab||[])) if(v.w && v.w.toLowerCase()===k){ ko=ko||v.ko||""; ex=ex||v.ex||""; }
  for(const x of (D.words||[])) if(x.w && x.w.toLowerCase()===k){ ko=ko||x.ko||""; ex=ex||x.ex||""; }
  if(P1Q && P1Q.topics) for(const t of P1Q.topics) for(const v of (t.vocab||[])) if(v[0].toLowerCase()===k){ ko=ko||v[1]; ex=ex||v[2]||""; }
  if(!ko && G[k] && G[k][1]) ko=G[k][1];
  return {ko,ex};
}
const IRREG={"arose":["arise","과거형"],"arisen":["arise","과거분사"],"awoke":["awake","과거형"],"awoken":["awake","과거분사"],"was":["be","과거형"],"were":["be","과거형"],"been":["be","과거분사"],"bore":["bear","과거형"],"born":["bear","과거분사"],"beaten":["beat","과거분사"],"became":["become","과거형"],"began":["begin","과거형"],"begun":["begin","과거분사"],"bent":["bend","과거형·과거분사"],"bit":["bite","과거형"],"bitten":["bite","과거분사"],"bled":["bleed","과거형·과거분사"],"blew":["blow","과거형"],"blown":["blow","과거분사"],"broke":["break","과거형"],"broken":["break","과거분사"],"bred":["breed","과거형·과거분사"],"brought":["bring","과거형·과거분사"],"built":["build","과거형·과거분사"],"burnt":["burn","과거형·과거분사"],"bought":["buy","과거형·과거분사"],"caught":["catch","과거형·과거분사"],"chose":["choose","과거형"],"chosen":["choose","과거분사"],"clung":["cling","과거형·과거분사"],"came":["come","과거형"],"crept":["creep","과거형·과거분사"],"dealt":["deal","과거형·과거분사"],"dug":["dig","과거형·과거분사"],"did":["do","과거형"],"done":["do","과거분사"],"drew":["draw","과거형"],"drawn":["draw","과거분사"],"dreamt":["dream","과거형·과거분사"],"drank":["drink","과거형"],"drunk":["drink","과거분사"],"drove":["drive","과거형"],"driven":["drive","과거분사"],"ate":["eat","과거형"],"eaten":["eat","과거분사"],"fell":["fall","과거형"],"fallen":["fall","과거분사"],"fed":["feed","과거형·과거분사"],"felt":["feel","과거형·과거분사"],"fought":["fight","과거형·과거분사"],"fled":["flee","과거형·과거분사"],"flew":["fly","과거형"],"flown":["fly","과거분사"],"forbade":["forbid","과거형"],"forbidden":["forbid","과거분사"],"forgot":["forget","과거형"],"forgotten":["forget","과거분사"],"forgave":["forgive","과거형"],"forgiven":["forgive","과거분사"],"froze":["freeze","과거형"],"frozen":["freeze","과거분사"],"got":["get","과거형"],"gotten":["get","과거분사"],"gave":["give","과거형"],"given":["give","과거분사"],"went":["go","과거형"],"gone":["go","과거분사"],"grew":["grow","과거형"],"grown":["grow","과거분사"],"hung":["hang","과거형·과거분사"],"had":["have","과거형·과거분사"],"heard":["hear","과거형·과거분사"],"hid":["hide","과거형"],"hidden":["hide","과거분사"],"held":["hold","과거형·과거분사"],"kept":["keep","과거형·과거분사"],"knelt":["kneel","과거형·과거분사"],"knew":["know","과거형"],"known":["know","과거분사"],"laid":["lay","과거형·과거분사"],"led":["lead","과거형·과거분사"],"leant":["lean","과거형·과거분사"],"leapt":["leap","과거형·과거분사"],"learnt":["learn","과거형·과거분사"],"lent":["lend","과거형·과거분사"],"lost":["lose","과거형·과거분사"],"made":["make","과거형·과거분사"],"meant":["mean","과거형·과거분사"],"met":["meet","과거형·과거분사"],"overcame":["overcome","과거형"],"paid":["pay","과거형·과거분사"],"rode":["ride","과거형"],"ridden":["ride","과거분사"],"rang":["ring","과거형"],"rung":["ring","과거분사"],"rose":["rise","과거형"],"risen":["rise","과거분사"],"ran":["run","과거형"],"said":["say","과거형·과거분사"],"seen":["see","과거분사"],"sought":["seek","과거형·과거분사"],"sold":["sell","과거형·과거분사"],"sent":["send","과거형·과거분사"],"shook":["shake","과거형"],"shaken":["shake","과거분사"],"shone":["shine","과거형·과거분사"],"shot":["shoot","과거형·과거분사"],"showed":["show","과거형"],"shown":["show","과거분사"],"shrank":["shrink","과거형"],"shrunk":["shrink","과거분사"],"sang":["sing","과거형"],"sung":["sing","과거분사"],"sank":["sink","과거형"],"sunk":["sink","과거분사"],"sat":["sit","과거형·과거분사"],"slept":["sleep","과거형·과거분사"],"slid":["slide","과거형·과거분사"],"spoke":["speak","과거형"],"spoken":["speak","과거분사"],"spent":["spend","과거형·과거분사"],"spilt":["spill","과거형·과거분사"],"spun":["spin","과거형·과거분사"],"stood":["stand","과거형·과거분사"],"stole":["steal","과거형"],"stolen":["steal","과거분사"],"stuck":["stick","과거형·과거분사"],"stung":["sting","과거형·과거분사"],"struck":["strike","과거형·과거분사"],"strove":["strive","과거형"],"striven":["strive","과거분사"],"swore":["swear","과거형"],"sworn":["swear","과거분사"],"swept":["sweep","과거형·과거분사"],"swam":["swim","과거형"],"swum":["swim","과거분사"],"swung":["swing","과거형·과거분사"],"took":["take","과거형"],"taken":["take","과거분사"],"taught":["teach","과거형·과거분사"],"tore":["tear","과거형"],"torn":["tear","과거분사"],"told":["tell","과거형·과거분사"],"thought":["think","과거형·과거분사"],"threw":["throw","과거형"],"thrown":["throw","과거분사"],"understood":["understand","과거형·과거분사"],"undertook":["undertake","과거형"],"undertaken":["undertake","과거분사"],"woke":["wake","과거형"],"woken":["wake","과거분사"],"wore":["wear","과거형"],"worn":["wear","과거분사"],"wept":["weep","과거형·과거분사"],"won":["win","과거형·과거분사"],"withdrew":["withdraw","과거형"],"withdrawn":["withdraw","과거분사"],"wrote":["write","과거형"],"written":["write","과거분사"]};
async function vocLookup(w){ const [r,lm]=await Promise.all([vocLookup0(w), vocLemma(w).catch(()=>null)]); return lm? {...r, base:lm.base, form:lm.form} : r; }
async function vocLemma(w){
  const k=String(w).toLowerCase().trim(); if(!/^[a-z][a-z'-]*$/.test(k) || k.length<4) return null;
  if(IRREG[k]) return {base:IRREG[k][0], form:IRREG[k][1]};
  await loadDict(); const L=new Set([...Object.keys(G||{}), ...Object.keys(DICT||{}), ...((D&&D.words)||[]).map(x=>String(x.w).toLowerCase())]); if(P1Q && P1Q.topics) for(const t of P1Q.topics) for(const v of (t.vocab||[])) L.add(String(v[0]).toLowerCase());
  const C=[]; const add=(b,f)=>{ if(b && b.length>=2 && b!==k) C.push([b,f]); };
  if(/ied$/.test(k)) add(k.slice(0,-3)+"y","과거형·과거분사");
  else if(/ed$/.test(k)){ if(k[k.length-3]===k[k.length-4]) add(k.slice(0,-3),"과거형·과거분사"); add(k.slice(0,-1),"과거형·과거분사"); add(k.slice(0,-2),"과거형·과거분사"); }
  if(/ying$/.test(k)) add(k.slice(0,-4)+"ie","-ing형");
  if(/ing$/.test(k)){ if(k[k.length-4]===k[k.length-5]) add(k.slice(0,-4),"-ing형"); add(k.slice(0,-3)+"e","-ing형"); add(k.slice(0,-3),"-ing형"); }
  if(/ies$/.test(k)) add(k.slice(0,-3)+"y","3인칭 단수·복수형");
  else if(/(ches|shes|sses|xes|zes|oes)$/.test(k)) add(k.slice(0,-2),"3인칭 단수·복수형");
  else if(/[^s]s$/.test(k)) add(k.slice(0,-1),"3인칭 단수·복수형");
  if(!C.length) return null;
  for(const [b,f] of C) if(L.has(b)) return {base:b, form:f};
  try{ const r=await fetch("https://translate.googleapis.com/translate_a/single?client=gtx&sl=en&tl=ko&dt=bd&q="+encodeURIComponent(k)).then(x=>x.ok? x.json():null); const b=r&&r[1]&&r[1][0]&&r[1][0][3]; if(b && String(b).toLowerCase()!==k){ const bb=String(b).toLowerCase(); const hit=C.find(c=>c[0]===bb); return {base:bb, form: hit? hit[1] : (/ed$/.test(k)? "과거형·과거분사" : /ing$/.test(k)? "-ing형" : "변화형")}; } }catch(_){ }
  for(const [b,f] of C.slice(0,3)){ try{ const ok=await fetch("https://api.dictionaryapi.dev/api/v2/entries/en/"+encodeURIComponent(b)).then(x=>x.ok); if(ok) return {base:b, form:f}; }catch(_){ } }
  return null; }
async function vocLookup0(w){
  await loadDict(); const loc=vocLocal(w); if(loc.ko && loc.ex) return loc; const SRC=loc.src? {src:loc.src} : {};
  const u="https://translate.googleapis.com/translate_a/single?client=gtx&sl=en&tl=ko&dt=t&dt=bd&dt=ex&q="+encodeURIComponent(w);
  const r=await fetch(u).then(x=>x.ok? x.json():null).catch(()=>null);
  if(!r){ let ko=loc.ko, ex=loc.ex;
    if(!ko){ try{ const mm=await fetch("https://api.mymemory.translated.net/get?langpair=en|ko&q="+encodeURIComponent(w)).then(x=>x.ok? x.json():null); const t=mm&&mm.responseData&&String(mm.responseData.translatedText||"").trim(); if(t && !/[A-Za-z]{3}/.test(t)) ko=t; }catch(_){ } }
    if(!ex){ try{ const dj=await fetch("https://api.dictionaryapi.dev/api/v2/entries/en/"+encodeURIComponent(w.toLowerCase())).then(x=>x.ok? x.json():null); const xs=[]; (dj||[]).forEach(e=>(e.meanings||[]).forEach(m=>(m.definitions||[]).forEach(d=>{ const s=String(d.example||"").trim(); if(s.split(" ").length>=4 && s.length<=100) xs.push(s); }))); xs.sort((a,b)=>a.length-b.length); if(xs[0]) ex=xs[0].charAt(0).toUpperCase()+xs[0].slice(1)+(/[.!?]$/.test(xs[0])?"":"."); }catch(_){ } }
    return {ko,ex,...SRC}; }
  let ko=loc.ko, ex=loc.ex;
  if(!ko){ const ms=[]; const add=s=>{ s=(s||"").trim(); if(s && s.toLowerCase()!==w.toLowerCase() && !ms.includes(s)) ms.push(s); };
    try{ add(r[0][0][0]); }catch(_){ } try{ (r[1]||[]).forEach(p=>(p[1]||[]).slice(0,2).forEach(add)); }catch(_){ }
    ko=ms.filter(x=>x.length<=14).slice(0,2).join(", ") || ms[0] || ""; }
  if(!ex){ try{ const xs=(r[13]&&r[13][0]||[]).map(e=>String(e[0]||"").replace(/<\/?b>/g,"").trim()).filter(s=>s.split(" ").length>=4 && s.split(" ").length<=12 && !/\s(?!I\b)[A-Z][a-z]/.test(s));
      xs.sort((a,b)=>a.length-b.length); const s=xs[0]||""; if(s) ex=s.charAt(0).toUpperCase()+s.slice(1)+(/[.!?]$/.test(s)?"":"."); }catch(_){ } }
  if(!ex){ try{ const dj=await fetch("https://api.dictionaryapi.dev/api/v2/entries/en/"+encodeURIComponent(w.toLowerCase())).then(x=>x.ok? x.json():null).catch(()=>null);
      const xs=[]; (dj||[]).forEach(e=>(e.meanings||[]).forEach(m=>(m.definitions||[]).forEach(d=>{ const s=String(d.example||"").trim(); if(s.split(" ").length>=4 && s.length<=100) xs.push(s); })));
      xs.sort((a,b)=>a.length-b.length); const s=xs[0]||""; if(s) ex=s.charAt(0).toUpperCase()+s.slice(1)+(/[.!?]$/.test(s)?"":"."); }catch(_){ } }
  if(!ex){ const re=new RegExp("\\b"+w.replace(/[.*+?^${}()|[\]\\]/g,"\\$&")+"\\b","i"); const c=(D.cards||[]).find(c=>c.en && re.test(c.en)); if(c) ex=c.en; }
  return {ko,ex,...SRC};
}
let vcFill=false;
function vocBackfill(){
  if(vcFill) return;
  if(!DICT){ loadDict().then(()=>{ if(view.tab==="vocab") render(); }); return; }
  { const m=store.get(`bandup-myvoc-${slug}`,[]); let ch=false; for(const y of m){ const e=DICT[String(y.w).toLowerCase()]; if(e && !y.own && (y.src!=="d" || (e.ex && y.ex!==e.ex) || (e.ko && y.ko!==e.ko))){ y.ko=e.ko||y.ko; y.ex=e.ex||y.ex; y.src="d"; y.tried=1; delete y.lk; ch=true; } } if(ch){ store.set(`bandup-myvoc-${slug}`,m); if(view.tab==="vocab") setTimeout(render,0); return; } } const mine=store.get(`bandup-myvoc-${slug}`,[]); const need=mine.filter(x=>((!x.ko || !x.ex) && x.tried!==today()) || (!x.lm && !/\s/.test(String(x.w)))); if(!need.length) return;
  vcFill=true;
  (async()=>{ let changed=false; for(const x of need){ const r=await vocLookup(x.w); if(!r.ko && !r.ex){ const m0=store.get(`bandup-myvoc-${slug}`,[]); const y0=m0.find(z=>z.t===x.t); if(y0){ y0.tried=today(); y0.lm=1; store.set(`bandup-myvoc-${slug}`,m0); } continue; } const m=store.get(`bandup-myvoc-${slug}`,[]); const y=m.find(z=>z.t===x.t); if(!y) continue; if(!y.ko) y.ko=r.ko; if(!y.ex) y.ex=r.ex; if(r.base&&!y.base){ y.base=r.base; y.form=r.form; } y.lm=1; y.tried=today(); if(y.ko) delete y.lk; store.set(`bandup-myvoc-${slug}`,m); changed=true; }
    vcFill=false; if(changed && view.tab==="vocab") render(); })();
}
function vocForm(app){
  const f=el("div","mineform vcform");
  const iw=el("input"); iw.id="v-w"; iw.placeholder="예: resilient, give up"; iw.autocomplete="off"; iw.autocapitalize="off"; iw.setAttribute("autocorrect","off"); iw.spellcheck=false;
  const l=el("label",null); l.append(el("span","small muted","영어 단어나 표현"), iw); f.append(l);
  const ik=el("input"); ik.id="v-ko"; ik.placeholder="예: 회복력 있는 (비워 두면 자동)"; ik.autocomplete="off";
  const lk=el("label",null); lk.append(el("span","small muted","뜻 (선택)"), ik); f.append(lk);
  f.append(el("p","small muted","뜻을 비워 두면 뜻과 예문을 자동으로 넣어 드려요."));
  const msg=el("p","small vcmsg","");
  const row=el("div","acts arrows");
  const cancel=el("button","nav","취소"); cancel.type="button"; cancel.onclick=()=>{ vcAdd=false; render(); };
  const save=el("button","btn primary","저장"); save.type="button";
  const go=async()=>{ const w=iw.value.trim().replace(/\s+/g," "); if(!w){ msg.textContent="영어 단어를 적어 주세요."; iw.focus(); return; }
    if(!/[A-Za-z]/.test(w)){ msg.textContent="영어로 적어 주세요."; iw.focus(); return; }
    if(vocAll().some(x=>x.w.toLowerCase()===w.toLowerCase())){ msg.textContent="이미 단어장에 있는 단어예요."; return; }
    const myKo=ik.value.trim();
    save.disabled=true; iw.disabled=true; ik.disabled=true; msg.textContent=myKo? "예문을 찾는 중…" : "뜻과 예문을 찾는 중…";
    const r=await vocLookup(w);
    touchDay(); const mine=store.get(`bandup-myvoc-${slug}`,[]); const it={w,ko:myKo||r.ko||"",ex:r.ex||"",t:Date.now(),tried:1}; if(myKo) it.own=1; if(r.base){ it.base=r.base; it.form=r.form; } if(r.src==="d" && !myKo) it.src="d"; if(!it.ko) it.lk=0; mine.push(it); store.set(`bandup-myvoc-${slug}`,mine);
    vcAdd=false; vcState=null; vcQuery=""; render(); };
  save.onclick=go; iw.onkeydown=e=>{ if(e.key==="Enter"){ e.preventDefault(); ik.focus(); } }; ik.onkeydown=e=>{ if(e.key==="Enter"){ e.preventDefault(); go(); } };
  row.append(cancel,save); f.append(msg,row); app.append(f);
  setTimeout(()=>iw.focus(),50);
}
function renderVocab(app){
  const W=vocAll();
  const back=el("button","back","‹ 홈"); back.type="button"; back.onclick=()=>{ vcAdd=false; vcOcr=null; go("home"); }; app.append(back);
  pageHead(app,"내 단어장",`단어 ${W.length}개`);
  const adds=el("div","vcadds");
  if(!vcAdd || !window.BANDUP_HIDE_ADD_IN_FORM){
    const b1=el("button","vcaddbtn","+ 직접 추가"); b1.type="button";
    b1.onclick=()=>{ vcAdd=true; vcOcr=null; vcMode="list"; render(); };
    adds.append(b1);
  }
  if(D.inbox && (D.capLink || D.capOn) && !D.noInboxBtn){
    const b2=el("button","vcaddbtn","🔗 어디서든 바로 저장"); b2.type="button";
    b2.onclick=()=>go("inbox"); adds.append(b2);
  }
  if(adds.childElementCount) app.append(adds);
  if(vcAdd){ vocForm(app); return; }
  vocBackfill();
  if(!W.length){ app.append(el("p","muted small","아직 단어가 없어요. 큐카드에서 모르는 단어를 눌러 '+ 내 단어장에 추가'를 누르거나, 위의 '+ 직접 추가'로 모아 보세요.")); return; }
  const seg=el("div","modeseg"+(D.vocQuiz?"":" two")); seg.setAttribute("role","tablist");
  for(const [k,label] of [["list","전체 보기"],["card","카드로 외우기"],...(D.vocQuiz?[["quiz","퀴즈"]]:[])]){ const b=el("button"); b.type="button"; b.setAttribute("role","tab"); b.setAttribute("aria-selected",String(vcMode===k)); b.append(el("b",null,label)); b.onclick=()=>{ vcMode=k; render(); }; seg.append(b); }
  app.append(seg);
  if(vcMode==="list"){
    const sq=el("input","idsearch"); sq.id="vcsearch"; sq.type="search"; sq.placeholder="영어나 한국어로 검색"; sq.value=vcQuery; sq.autocomplete="off"; sq.setAttribute("aria-label","단어 검색");
    const none=el("p","muted small idnone","찾는 단어가 없어요."); none.hidden=true;
    const wrap=el("div","vcwrap"); const box=el("div","idlist");
    const filt=()=>{ vcQuery=sq.value; const q=sq.value.trim().toLowerCase(); let n=0; wrap.querySelectorAll(".idrow").forEach(r=>{ const hit=!q || r.dataset.k.includes(q); r.hidden=!hit; if(hit) n++; }); none.hidden=n>0; };
    sq.oninput=filt; app.append(sq);
    W.forEach((w,i)=>{ const key=(w.mine?"m":"c")+(w.t||w.w); const r=el("div","idrow"); r.setAttribute("role","button"); r.tabIndex=0; r.dataset.k=(w.w+" "+w.ko+" "+(w.ex||"")).toLowerCase(); const open=vcOpen.has(key);
      const t=el("div","idt"); const hd=el("b",null,w.w); if(w.base) hd.append(el("span","vbase",`← ${w.base} · ${w.form||"변화형"}`)); t.append(hd, el("span","idko",w.ko||(w.lk===0||w.tried? "뜻을 준비 중이에요 · 곧 채워 드려요" : "뜻 찾는 중…")));
      const more=el("div","vcmore"); more.hidden=!open; if(w.ex) more.append(el("p","idex",w.ex));
      const del=el("button","vcx","삭제"); del.type="button"; del.setAttribute("aria-label",w.w+" 삭제");
      del.onclick=e=>{ e.stopPropagation(); if(!del.classList.contains("sure")){ del.classList.add("sure"); del.textContent="삭제할까요?"; setTimeout(()=>{ if(del.isConnected){ del.classList.remove("sure"); del.textContent="삭제"; } },3000); return; }
        if(w.mine){ store.set(`bandup-myvoc-${slug}`, store.get(`bandup-myvoc-${slug}`,[]).filter(x=>x.t!==w.t)); }
        else { const h=store.get(`bandup-vochide-${slug}`,[]); h.push(w.w.toLowerCase()); store.set(`bandup-vochide-${slug}`,h); }
        vcState=null; render(); };
      t.append(more); const has=w.ex||w.mine;
      r.append(t, del, el("span","idchev", has? (open?"▴":"▾") : ""));
      const tog=()=>{ if(!has) return; if(vcOpen.has(key)) vcOpen.delete(key); else vcOpen.add(key); more.hidden=!vcOpen.has(key); r.querySelector(".idchev").textContent=vcOpen.has(key)?"▴":"▾"; };
      r.onclick=tog; r.onkeydown=e=>{ if(e.key==="Enter"||e.key===" "){ e.preventDefault(); tog(); } };
      box.append(r); });
    wrap.append(box); app.append(wrap, none); if(vcQuery) filt(); return;
  }
  if(vcMode==="quiz"){ if(D.vocQuiz){ vocQuiz(app,W); return; } vcMode="card"; } // 퀴즈는 학생 파일 "vocQuiz": true 인 학생만
  if(!vcState || vcState.n!==W.length){ vcState={ids:W.map((_,i)=>i).sort(()=>Math.random()-.5), i:0, show:false, n:W.length}; }
  const S=vcState, w=W[S.ids[S.i]];
  const pg=el("div","prog"); pg.append(el("span",null,`${S.i+1} / ${S.ids.length}`)); const sh=el("button","linkbtn","다시 섞기"); sh.type="button"; sh.onclick=()=>{ vcState=null; render(); }; pg.append(sh); app.append(pg);
  const bar=el("div","bar"); const bi=el("i"); bi.style.width=((S.i+1)/S.ids.length*100)+"%"; bar.append(bi); app.append(bar);
  const c=el("button","idcard"); c.type="button";
  const top=el("div","idc-top"); top.append(el("b",null, w.ko)); c.append(top);
  if(S.show){ c.append(el("p","idc-ko",w.w)); if(w.base) c.append(el("p","vbase2",`원형 ${w.base} · ${w.form||"변화형"}`)); if(w.ex) c.append(el("p","idc-ex",w.ex)); } else c.append(el("p","idc-hint","영어로 뭐였을까요? 눌러서 확인"));
  c.onclick=()=>{ S.show=!S.show; render(); }; app.append(c);
  const mv=d=>{ S.i=Math.max(0,Math.min(S.ids.length-1,S.i+d)); S.show=false; render(); };
  const acts=el("div","acts arrows");
  const prev=el("button","nav","‹ 이전"); prev.type="button"; prev.disabled=S.i===0; prev.onclick=()=>mv(-1);
  const next=el("button","nav","다음 ›"); next.type="button"; next.disabled=S.i>=S.ids.length-1; next.onclick=()=>mv(1);
  acts.append(prev,next); app.append(acts);
}

/* ---------- 공부 기록 옮기기 (계정 없이 새 폰으로) ---------- */
const TX_MERGE={myvoc:"voc", days:"set", cbm:"set", qbm:"qbm", vochide:"set", mycards:"arr", clips:"byid", screens:"byid", yt:"byvid"};
function txKeys(){ const out=[]; try{ for(let i=0;i<localStorage.length;i++){ const k=localStorage.key(i); if(k && k.startsWith("bandup-") && k.endsWith("-"+slug) && !k.startsWith("bandup-stat-") && !k.startsWith("bandup-mtsave-")) out.push(k); } }catch(_){ } return out; }
async function txPack(){ const data={}; for(const k of txKeys()) data[k.slice(7,-(slug.length+1))]=store.get(k,null);
  const json=JSON.stringify({v:1,slug,at:Date.now(),data}); let bytes=new TextEncoder().encode(json), z="0";
  try{ if(window.CompressionStream){ bytes=new Uint8Array(await new Response(new Blob([bytes]).stream().pipeThrough(new CompressionStream("gzip"))).arrayBuffer()); z="1"; } }catch(_){ }
  let bin=""; for(let i=0;i<bytes.length;i+=8192) bin+=String.fromCharCode.apply(null,bytes.subarray(i,i+8192)); return "BANDUP"+z+":"+btoa(bin); }
async function txUnpack(code){ const m=String(code||"").replace(/\s+/g,"").match(/BANDUP([01]):([A-Za-z0-9+/=]+)/); if(!m) throw new Error("코드 형식이 달라요");
  const bin=atob(m[2]); let bytes=new Uint8Array(bin.length); for(let i=0;i<bin.length;i++) bytes[i]=bin.charCodeAt(i);
  if(m[1]==="1") bytes=new Uint8Array(await new Response(new Blob([bytes]).stream().pipeThrough(new DecompressionStream("gzip"))).arrayBuffer());
  return JSON.parse(new TextDecoder().decode(bytes)); }
function txMerge(pack){ let n=0; for(const [name,val] of Object.entries(pack.data||{})){ if(val==null) continue; const k=`bandup-${name}-${slug}`; const cur=store.get(k,null); const mode=TX_MERGE[name]; let out;
    if(cur==null) out=val;
    else if(mode==="voc"){ const seen=new Set(cur.map(x=>String(x.w).toLowerCase())); out=[...cur]; for(const x of val) if(!seen.has(String(x.w).toLowerCase())){ out.push(x); seen.add(String(x.w).toLowerCase()); } }
    else if(mode==="set"||mode==="arr"){ const key=x=>typeof x==="object"? JSON.stringify(x) : String(x); const seen=new Set(cur.map(key)); out=[...cur]; for(const x of val) if(!seen.has(key(x))){ out.push(x); seen.add(key(x)); } if(name==="days") out.sort(); }
    else if(mode==="sent"){ const seen=new Set(cur.map(x=>String(x.en).toLowerCase())); out=[...cur, ...val.filter(x=>!seen.has(String(x.en).toLowerCase()))]; }
    else if(mode==="byid"||mode==="byvid"){ const k= mode==="byid"? (x=>String(x&&x.id)) : (x=>String(x&&x.vid)); const m=new Map(cur.map(x=>[k(x),x])); for(const x of (Array.isArray(val)?val:[])) m.set(k(x),x); out=[...m.values()]; if(mode==="byid") out.sort((a,b)=>(a.id>b.id)-(a.id<b.id)); }
    else if(mode==="qbm"){ const seen=new Set(cur.map(x=>x.q)); out=[...cur, ...val.filter(x=>!seen.has(x.q))]; }
    else if(cur && val && typeof cur==="object" && typeof val==="object" && !Array.isArray(cur)){ out={...cur}; for(const [kk,vv] of Object.entries(val)){ const c=out[kk]; const t=x=>x&&typeof x==="object"? String(x.last||x.at||x.t||x.d||"")+"|"+String(1e6+(x.reviews||0)) : ""; if(c==null || t(vv)>t(c)) out[kk]=vv; } }
    else out=val;
    store.set(k,out); n++; } return n; }
/* ---------- 계정 · 클라우드 저장 (Supabase) ---------- */
const CAP_LINK="https://www.icloud.com/shortcuts/a034d02d908b4729b7f1854081444002";
const SB_URL="https://qbqttaqipapmeutdrvdc.supabase.co", SB_KEY="eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InFicXR0YXFpcGFwbWV1dGRydmRjIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTQyNjEyNTEsImV4cCI6MjEwOTgzNzI1MX0.5Cd_ytAu7Vz4PNCEoXxkXkEL_aOmvrBYcLm5uYxgRwU";
const SB_AUTH="bandup-auth";
function cloudSess(){ return store.get(SB_AUTH,null); }
function cloudSave(r){ const se={at:r.access_token, rt:r.refresh_token, exp:Date.now()+((r.expires_in||3600)-60)*1000, uid:r.user&&r.user.id, email:r.user&&r.user.email}; try{ localStorage.setItem(SB_AUTH,JSON.stringify(se)); }catch(_){ } return se; }
async function sbAuth(path,body){ const r=await fetch(SB_URL+"/auth/v1/"+path,{method:"POST",headers:{apikey:SB_KEY,"Content-Type":"application/json"},body:JSON.stringify(body)}); const j=await r.json().catch(()=>({})); if(!r.ok) throw new Error(j.msg||j.error_description||j.message||("오류 "+r.status)); return j; }
async function cloudToken(){ let se=cloudSess(); if(!se) return null; if(Date.now()>se.exp){ try{ se=cloudSave(await sbAuth("token?grant_type=refresh_token",{refresh_token:se.rt})); }catch(e){ return null; } } return se; }
async function sbRest(path,opt){ const se=await cloudToken(); if(!se) throw new Error("로그인이 필요해요"); const r=await fetch(SB_URL+"/rest/v1/"+path,{...opt,headers:{apikey:SB_KEY,Authorization:"Bearer "+se.at,"Content-Type":"application/json",...((opt||{}).headers||{})}}); if(!r.ok){ const t=await r.text(); throw new Error(t||("오류 "+r.status)); } const t=await r.text(); return t? JSON.parse(t) : null; }
const cloudDirty=new Set(); let cloudTimer=null, cloudBusy=false, cloudPulling=false, cloudLast=0, cloudErr="";
function cloudKeyOk(k){ return D && D.cloud && k && k.startsWith("bandup-") && k.endsWith("-"+slug) && !k.startsWith("bandup-stat-") && !k.startsWith("bandup-mtsave-"); }
window.__bsSet=k=>{ if(cloudPulling || !cloudKeyOk(k) || !cloudSess()) return; cloudDirty.add(k); clearTimeout(cloudTimer); cloudTimer=setTimeout(cloudPush,2500); };
async function cloudPush(){ if(cloudBusy || !cloudDirty.size) return; const se=cloudSess(); if(!se) return; cloudBusy=true; const ks=[...cloudDirty]; cloudDirty.clear();
  try{ const now=new Date().toISOString(); await sbRest("progress?on_conflict=user_id,k",{method:"POST",headers:{Prefer:"resolution=merge-duplicates,return=minimal"},body:JSON.stringify(ks.map(k=>({user_id:se.uid,k,v:store.get(k,null),updated_at:now})))}); cloudLast=Date.now(); cloudErr=""; }
  catch(e){ ks.forEach(k=>cloudDirty.add(k)); cloudErr="저장하지 못했어요. 인터넷 연결을 확인해 주세요."; }
  cloudBusy=false; if(cloudDirty.size){ clearTimeout(cloudTimer); cloudTimer=setTimeout(cloudPush,5000); } }
async function cloudSync(full){ if(!D || !D.cloud || !cloudSess()) return false; let changed=false;
  try{ const rows=await sbRest("progress?select=k,v&k=like.*-"+encodeURIComponent(slug),{method:"GET"}); const data={};
    for(const r of rows||[]) if(cloudKeyOk(r.k)) data[r.k.slice(7,-(slug.length+1))]=r.v;
    const before=txKeys().map(k=>localStorage.getItem(k)).join("|");
    cloudPulling=true; try{ txMerge({data}); } finally{ cloudPulling=false; }
    changed=before!==txKeys().map(k=>localStorage.getItem(k)).join("|");
    const have=new Set(Object.keys(data).map(n=>`bandup-${n}-${slug}`)); for(const k of txKeys()){ if(full || changed || !have.has(k)) cloudDirty.add(k); }
    await cloudPush(); cloudLast=Date.now(); cloudErr=""; }
  catch(e){ cloudErr="동기화하지 못했어요. 잠시 후 다시 시도해 주세요."; }
  return changed; }
function cloudBoot(){ if(!D || !D.cloud || !cloudSess()) return; cloudSync(false).then(ch=>{ if(ch){ try{ srs=store.get(`bandup-srs-${slug}`,srs); }catch(_){ } location.reload(); } });
  let lastPull=Date.now(); document.addEventListener("visibilitychange",()=>{ if(document.visibilityState==="hidden"){ cloudPush(); return; } if(Date.now()-lastPull<60000) return; lastPull=Date.now(); cloudSync(false).then(ch=>{ if(ch && !MT && !REC) location.reload(); }); }); }
function renderCloud(app){
  const se=cloudSess(); const p=el("div","panel txbox");
  if(!se && D.pub){ pubButtons(p); app.append(p); return; }
  if(!se){
    p.append(el("b",null,"이메일로 로그인"), el("p","small muted","로그인하면 단어장, 복습 일정, 북마크, 공부한 날이 자동으로 저장돼요. 폰을 바꿔도 같은 이메일로 로그인하면 그대로 이어져요."));
    const ie=el("input","txin"); ie.type="email"; ie.placeholder="이메일"; ie.autocomplete="email"; ie.autocapitalize="off";
    const ip=el("input","txin"); ip.type="password"; ip.placeholder="비밀번호 (6자 이상)"; ip.autocomplete="current-password";
    const msg=el("p","small txmsg",""); const row=el("div","acts arrows");
    const bIn=el("button","btn primary","로그인"); bIn.type="button"; const bUp=el("button","nav","처음이에요 · 가입"); bUp.type="button";
    const act=async up=>{ const em=ie.value.trim(), pw=ip.value; if(!/^\S+@\S+\.\S+$/.test(em)){ msg.textContent="이메일을 확인해 주세요."; return; } if(pw.length<6){ msg.textContent="비밀번호는 6자 이상이에요."; return; }
      bIn.disabled=bUp.disabled=true; msg.textContent= up? "가입하는 중…" : "로그인하는 중…";
      try{ const r= up? await sbAuth("signup",{email:em,password:pw}) : await sbAuth("token?grant_type=password",{email:em,password:pw});
        if(!r.access_token){ msg.textContent="가입 확인 메일을 확인해 주세요."; bIn.disabled=bUp.disabled=false; return; }
        cloudSave(r); msg.textContent="기록을 맞추는 중…"; await cloudSync(true); location.reload(); }
      catch(e){ const t=String(e.message||""); msg.textContent= /Invalid login/i.test(t)? "이메일이나 비밀번호가 맞지 않아요." : /already registered/i.test(t)? "이미 가입된 이메일이에요. 로그인을 눌러 주세요." : ("문제가 생겼어요: "+t); bIn.disabled=bUp.disabled=false; } };
    bIn.onclick=()=>act(false); bUp.onclick=()=>act(true); ip.onkeydown=e=>{ if(e.key==="Enter") act(false); };
    row.append(bUp,bIn); p.append(ie,ip,row,msg); app.append(p); return;
  }
  p.append(el("b",null,"☁️ 자동 저장 중"), el("p","small muted",`${se.email||"로그인한"} 계정에 공부 기록이 자동으로 저장돼요. 다른 폰에서도 같은 ${D.pub?"계정으":"이메일"}로 로그인하면 이어서 공부할 수 있어요.`));
  const st=el("p","small txmsg", cloudErr || (cloudLast? `마지막 저장: ${new Date(cloudLast).toLocaleTimeString("ko-KR",{hour:"2-digit",minute:"2-digit"})}` : ""));
  const row=el("div","acts arrows"); const bS=el("button","btn primary","지금 동기화"); bS.type="button";
  bS.onclick=async()=>{ bS.disabled=true; st.textContent="동기화하는 중…"; const ch=await cloudSync(true); if(ch){ location.reload(); return; } st.textContent= cloudErr || "최신 상태예요."; bS.disabled=false; };
  const bO=el("button","nav","로그아웃"); bO.type="button"; bO.onclick=async()=>{ await cloudPush(); try{ await fetch(SB_URL+"/auth/v1/logout",{method:"POST",headers:{apikey:SB_KEY,Authorization:"Bearer "+se.at}}); }catch(_){ } try{ localStorage.removeItem(SB_AUTH); }catch(_){ } render(); };
  row.append(bO,bS); p.append(row,st);
  const del=el("button","linkbtn txdel","계정 삭제"); del.type="button";
  del.onclick=async()=>{ if(!del.classList.contains("sure")){ del.classList.add("sure"); del.textContent="정말 삭제할까요? 서버에 저장된 기록이 모두 지워져요. 한 번 더 누르면 삭제돼요."; return; }
    del.disabled=true; try{ await sbRest("rpc/delete_my_account",{method:"POST",body:"{}"}); try{ localStorage.removeItem(SB_AUTH); }catch(_){ } st.textContent="계정을 삭제했어요. 이 폰의 기록은 그대로 남아 있어요."; setTimeout(render,1500); }
    catch(e){ st.textContent="삭제하지 못했어요. 잠시 후 다시 시도해 주세요."; del.disabled=false; } };
  p.append(del); app.append(p);
}
/* ---------- 어디서든 저장 (inbox) ---------- */
let inboxBusy=false, inboxLast=0;
const IS_MOBILE=/iPhone|iPad|iPod|Android/i.test(navigator.userAgent||"") || (navigator.maxTouchPoints>1 && /Macintosh/.test(navigator.userAgent||""));
function capGo(kind,id){ if(kind==="screen"){ scrSel=[]; go("screens"); } else { if(!clips().some(x=>x.id===id)) return; ytStop(); ytState={clip:id}; go("yt"); } window.scrollTo(0,0); }
function capPending(){ try{ const j=JSON.parse(sessionStorage.getItem("bandup-jump")||"null"); sessionStorage.removeItem("bandup-jump"); if(j && Date.now()-j.t<20000) capGo(j.kind,j.id); }catch(_){ } }
function capJump(kind,id){ if(["cards","review","mock","words","profile"].includes(view.tab)) return; try{ sessionStorage.setItem("bandup-jump",JSON.stringify({kind,id,t:Date.now()})); }catch(_){ } setTimeout(()=>{ if(kind==="screen"){ scrSel=[]; go("screens"); } else { ytStop(); ytState={clip:id}; go("yt"); } window.scrollTo(0,0); },250); }
async function inboxPull(force){ if(!D || !D.inbox || inboxBusy || (!IS_MOBILE && !force)) return; inboxBusy=true; inboxLast=Date.now(); let rows=null;
  try{ const r=await fetch(SB_URL+"/rest/v1/rpc/bu_take",{method:"POST",headers:{apikey:SB_KEY,Authorization:"Bearer "+SB_KEY,"Content-Type":"application/json"},body:JSON.stringify({p_token:D.inbox})}); if(r.ok) rows=await r.json(); }catch(_){ }
  if(!rows || !rows.length){ inboxBusy=false; return; }
  const key=`bandup-myvoc-${slug}`; const mine=store.get(key,[]); const have=new Set(vocAll().map(x=>String(x.w).toLowerCase())); const added=[];
  { const yv=[]; rows=rows.filter(r=>{ const t=String(r.txt||"").trim(); const id=D.yt && /youtu\.?be/i.test(t) && t.split(/\s+/).length<=12? ytId(t) : null; if(id){ yv.push(id); return false; } return true; });
    if(yv.length){ const last=yv[yv.length-1]; yv.forEach(id=>{ if(!ytVids().some(x=>x.vid===id)) ytSave({vid:id,title:"유튜브 영상",at:Date.now(),lines:[]}); }); toast("🎬 공유한 영상을 열어요",true); setTimeout(()=>ytOpen(last),300); } }
  const scr=store.get(`bandup-screens-${slug}`,[]); let nscr=0, nsent=0;
  let lastScene=null; { let ni=0; rows=rows.filter(r=>{ const t=String(r.txt||""); const g=D.yt && /\n/.test(t.trim())? igScreen(t) : null; if(g){ lastScene=sceneAdd({src:"인스타 릴스",acct:g.acct,text:ocrClean(t).split("\n").filter(x=>!g.acct || x.replace(/^@/,"").toLowerCase()!==g.acct.toLowerCase()).join("\n"),at:r.created_at}); ni++; return false; } return true; });
    if(ni){ toast(`📸 릴스 장면 ${ni}개를 내 클립에 저장했어요`,true); if(lastScene) capJump("clip",lastScene.id); } }
  const yts=[]; rows=rows.filter(r=>{ const t=String(r.txt||""); const ys=D.yt && /\n/.test(t.trim())? ytScreen(t) : null; if(ys){ yts.push({...ys, r}); return false; } return true; });
  if(yts.length){ toast(`✂️ 유튜브 클립 ${yts.length}개 저장하는 중…`,true);
    (async()=>{ const cache={}; let ok=0, miss=0, noTime=0, lastC=null;
      for(const y of yts){ const f= cache[y.q]!==undefined? cache[y.q] : (cache[y.q]=await ytSearch(y.q));
        if(f && f.id){ if(!ytVids().some(x=>x.vid===f.id)) ytSave({vid:f.id,title:f.title||y.q,at:Date.now(),lines:[]}); lastC=clipAdd({vid:f.id,title:f.title||y.q,t:y.start,at:y.r.created_at,text:ytSceneText(String(y.r.txt||""),[f.title,y.q])}); ok++; if(!y.start) noTime++; }
        else { lastC=sceneAdd({src:"유튜브",text:ocrClean(String(y.r.txt||"")),at:y.r.created_at}); miss++; } }
      if(ok) toast(`✂️ 클립 ${ok}개 저장했어요`+(noTime? ` (${noTime}개는 시간을 못 읽어서 처음부터)` : "")+" · 🎬 영상으로 공부",true); if(miss) toast(`영상은 못 찾아서 화면 글만 ${miss}개 저장했어요`,false);
      if(lastC) capJump("clip",lastC.id); })(); }
  rows=rows.filter(r=>{ const t=String(r.txt||""); if(/\n/.test(t.trim()) || t.trim().split(/\s+/).length>25){ scr.push({id:Date.now()+Math.random(),at:r.created_at,text:t}); nscr++; return false; } return true; });
  if(nscr){ store.set(`bandup-screens-${slug}`,scr); toast(`📸 화면 ${nscr}개를 가져왔어요. 모르는 단어를 골라 보세요`,true); capJump("screen"); }
  rows.sort((a,b)=>String(a.created_at)<String(b.created_at)?-1:1).forEach((r,i)=>{ let w=String(r.txt||"").replace(/\s+/g," ").trim().replace(/^["“‘']+|["”’']+$/g,""); if(w.split(" ").length<5){ w=w.replace(/^[^A-Za-z]+|[^A-Za-z]+$/g,""); if(!/\s/.test(w) && /^[A-Z][a-z'’-]+$/.test(w)) w=w.toLowerCase(); } if(!w || !/[A-Za-z]/.test(w) || have.has(w.toLowerCase())) return;
    const it={w,ko:"",ex: w.split(" ").length>=5? w : "",t:Date.now()+i,inbox:1}; mine.push(it); added.push(it); have.add(w.toLowerCase()); });
  store.set(key,mine);
  if(added.length){ toast(`📥 밖에서 저장한 ${added.length}개를 단어장에 담았어요`,true); if(view.tab==="vocab"||view.tab==="home") render(); }
  for(const it of added){ const r=await vocLookup(it.w); const m=store.get(key,[]); const y=m.find(z=>z.t===it.t); if(!y) continue; y.ko=r.ko||y.ko; if(!y.ex) y.ex=r.ex||""; if(r.base){ y.base=r.base; y.form=r.form; } if(r.src==="d") y.src="d"; y.tried=today(); store.set(key,m); }
  inboxBusy=false; if(added.length && view.tab==="vocab") render(); }
function inboxBookmarklet(){ return "javascript:(function(){var s=String(window.getSelection()).trim();if(!s){s=prompt('밴드업에 저장할 영어 단어나 문장');}if(!s)return;window.open('https://pekay0147.github.io/bandup/save.html#t="+D.inbox+"&x='+encodeURIComponent(s),'bandup','width=380,height=220');})();"; }
async function inboxSend(txt){ const r=await fetch(SB_URL+"/rest/v1/rpc/bu_add",{method:"POST",headers:{apikey:SB_KEY,Authorization:"Bearer "+SB_KEY,"Content-Type":"application/json"},body:JSON.stringify({p_token:D.inbox,p_txt:txt})}); if(!r.ok) throw new Error(r.status); }
async function openMini(){
  let w=null; try{ if(window.documentPictureInPicture) w=await documentPictureInPicture.requestWindow({width:300,height:380}); }catch(_){ w=null; }
  if(!w) w=window.open("","bandupmini","width=320,height=420"); if(!w){ toast("팝업이 막혔어요. 주소창 오른쪽에서 팝업을 허용해 주세요.",false); return; }
  const doc=w.document; doc.title="밴드업";
  doc.head.innerHTML='<meta charset="utf-8"><title>밴드업</title><style>body{margin:0;font:14px/1.45 -apple-system,BlinkMacSystemFont,"Apple SD Gothic Neo",sans-serif;background:#f5f4fa;color:#1d1d24;padding:12px;display:grid;gap:10px}.dz{border:2px dashed #4457e8;border-radius:14px;background:#fff;padding:18px 10px;text-align:center;display:grid;gap:4px}.dz.on{background:#eef0ff}.dz b{font-size:15px}.dz span{color:#777;font-size:12px}button{font:inherit;font-weight:700;border:0;border-radius:12px;padding:11px;background:#4457e8;color:#fff;cursor:pointer}input{font:inherit;padding:10px;border:1px solid #ddd;border-radius:10px}ul{margin:0;padding:0;list-style:none;display:grid;gap:4px;max-height:140px;overflow:auto}li{background:#fff;border-radius:8px;padding:6px 10px;font-size:13px}li.no{color:#d33}.h{font-weight:800;color:#4457e8}</style>';
  doc.body.innerHTML='<div class="h">Band<sup>up</sup> 단어 저장</div><div class="dz" id="dz"><b>📥 여기로 끌어다 놓기</b><span>영어 단어나 문장을 드래그해서 놓으면 저장돼요</span></div><button id="pb">📋 복사한 단어 저장</button><input id="ti" placeholder="직접 입력 후 Enter"><ul id="ls"></ul>';
  const ls=doc.getElementById("ls"), dz=doc.getElementById("dz");
  const save=async t=>{ t=String(t||"").replace(/\s+/g," ").trim(); if(!t || !/[A-Za-z]/.test(t)) return; const li=doc.createElement("li"); li.textContent="… "+t; ls.prepend(li); try{ await inboxSend(t); li.textContent="✓ "+t; }catch(_){ li.textContent="✕ "+t+" (다시 시도)"; li.className="no"; } };
  dz.addEventListener("dragover",e=>{ e.preventDefault(); dz.classList.add("on"); }); dz.addEventListener("dragleave",()=>dz.classList.remove("on"));
  dz.addEventListener("drop",e=>{ e.preventDefault(); dz.classList.remove("on"); save(e.dataTransfer.getData("text/plain")||e.dataTransfer.getData("text")); });
  doc.getElementById("pb").onclick=async()=>{ try{ const t=await w.navigator.clipboard.readText(); if(!t.trim()){ save(""); return; } save(t); }catch(_){ const li=doc.createElement("li"); li.className="no"; li.textContent="복사한 내용을 읽지 못했어요. 끌어다 놓거나 직접 입력해 주세요."; ls.prepend(li); } };
  const ti=doc.getElementById("ti"); ti.onkeydown=e=>{ if(e.key==="Enter"){ save(ti.value); ti.value=""; } };
}
function slowBtn(text){ const b=el("button","spk slow","🐢"); b.type="button"; b.setAttribute("aria-label","천천히 듣기"); b.onclick=e=>{ e.stopPropagation(); speak(text,true); }; return b; }

/* ---------- 영상으로 공부 (유튜브 이중자막 플레이어) ---------- */
const YTK=()=>`bandup-yt-${slug}`;
let ytState=null, ytP=null, ytTimer=null, ytApiP=null;
function ytApi(){ if(window.YT && YT.Player) return Promise.resolve(); if(ytApiP) return ytApiP;
  ytApiP=new Promise(res=>{ const prev=window.onYouTubeIframeAPIReady; window.onYouTubeIframeAPIReady=()=>{ try{ prev&&prev(); }catch(_){ } res(); }; const sc=document.createElement("script"); sc.src="https://www.youtube.com/iframe_api"; document.head.append(sc); }); return ytApiP; }
function ytId(u){ u=String(u||"").trim(); const m=u.match(/(?:youtu\.be\/|[?&]v=|shorts\/|embed\/|live\/)([A-Za-z0-9_-]{11})/) || u.match(/^([A-Za-z0-9_-]{11})$/); return m? m[1] : null; }
function ytFmt(t){ t=Math.max(0,Math.floor(t)); return Math.floor(t/60)+":"+String(t%60).padStart(2,"0"); }
function ytParse(raw){ const lines=String(raw||"").replace(/\r/g,"").split("\n").map(x=>x.trim()).filter(Boolean); const out=[]; let cur=null;
  const sec=x=>x.split(":").map(Number).reduce((a,b)=>a*60+b,0);
  for(const ln of lines){
    let m=ln.match(/^((?:\d{1,2}:)?\d{1,2}:\d{2})(?:[.,]\d+)?\s*-->/); if(m){ cur={t:sec(m[1]),text:""}; out.push(cur); continue; }
    if(/^WEBVTT|^NOTE\b|^\d+$/.test(ln)) continue;
    m=ln.match(/^\[?((?:\d{1,2}:)?\d{1,2}:\d{2})\]?(?:\s+(.*))?$/); if(m){ cur={t:sec(m[1]),text:m[2]||""}; out.push(cur); continue; }
    if(/^\d+\s*(초|분|시간|seconds?|minutes?|hours?)\b/i.test(ln)) continue;
    if(cur) cur.text=(cur.text+" "+ln).trim(); }
  return out.map(x=>({t:x.t, text:x.text.replace(/<[^>]+>/g,"").replace(/\[[^\]]*\]|\([^)]*(music|applause|laugh)[^)]*\)/gi,"").replace(/\s+/g," ").trim()})).filter(x=>/[A-Za-z]/.test(x.text)).sort((a,b)=>a.t-b.t); }
function ytMerge(segs){ const punct=segs.filter(x=>/[.!?]["”’']?$/.test(x.text)).length > segs.length*.25; const out=[]; let cur=null;
  for(const x of segs){ if(!cur){ cur={...x}; continue; } const wc=cur.text.split(" ").length; const end= punct? /[.!?]["”’']?$/.test(cur.text) : wc>=9;
    if(end || wc>=26){ out.push(cur); cur={...x}; } else cur.text+=" "+x.text; }
  if(cur) out.push(cur); return out; }
function ytVids(){ return store.get(YTK(),[]); }
/* 뒷면 탭으로 찍은 유튜브 화면 → 제목으로 영상 찾기 */
const YT_UI=/조회수|views|구독|subscribe|쇼츠|shorts|댓글|comments|좋아요|공유|share|리믹스|remix|저장|save|오프라인|download|클립|clip|감사|thanks/gi;
function ytScreen(t){ t=String(t||""); const hits=new Set((t.match(YT_UI)||[]).map(x=>x.toLowerCase())).size; if(hits<3) return null;
  const lines=t.split(/\n+/).map(x=>x.trim()).filter(Boolean); const isUI=x=>/^(조회수|구독|좋아요|싫어요|공유|리믹스|저장|오프라인 저장|클립|감사|댓글|홈|Shorts|구독함|나|Home|Subscriptions|You|Share|Remix|Save|Download|Clip|Thanks|Comments)\b/i.test(x) || /^[\d.,]+\s*[천만억KMB]?$/.test(x) || /^\d{1,2}:\d{2}/.test(x) || x.length<4;
  let title=""; const vi=lines.findIndex(x=>/조회수\s*[\d.,]+|[\d.,]+\s*[천만억KMB]?\s*(회|views)\b/i.test(x));
  if(vi>=0){ const pre=lines[vi].split(/조회수|[\d.,]+\s*[천만억KMB]?\s*(?:회|views)/i)[0].trim(); if(pre.length>=8) title=pre;
    else if(vi>0 && !isUI(lines[vi-1])){ title=lines[vi-1]; if(vi>1 && !isUI(lines[vi-2]) && lines[vi-1].length<25 && lines[vi-2].length>8) title=lines[vi-2]+" "+title; } }
  if(!title){ const c=lines.filter(x=>!isUI(x) && x.split(/\s+/).length>=3 && !/@|#|http/.test(x)); title=c.sort((a,b)=>b.length-a.length)[0]||""; }
  title=title.replace(/\s*(…|\.\.\.)?\s*(더보기|more)$/i,"").trim(); if(title.length<4) return null;
  const tm=t.match(/(\d{1,2}:\d{2}(?::\d{2})?)\s*\/\s*(\d{1,2}:\d{2}(?::\d{2})?)/); const start=tm? tm[1].split(":").map(Number).reduce((a,b)=>a*60+b,0) : 0;
  return {q:title, start}; }
async function ytSearchList(q){ const qq=encodeURIComponent(q);
  const EP=[[`https://pipedapi.kavin.rocks/search?q=${qq}&filter=videos`,"p"],[`https://api.piped.private.coffee/search?q=${qq}&filter=videos`,"p"],[`https://pipedapi.adminforge.de/search?q=${qq}&filter=videos`,"p"],[`https://inv.nadeko.net/api/v1/search?q=${qq}&type=video`,"i"],[`https://yewtu.be/api/v1/search?q=${qq}&type=video`,"i"],[`https://invidious.nerdvpn.de/api/v1/search?q=${qq}&type=video`,"i"]];
  for(const [u,k] of EP){ try{ const ac=new AbortController(); const tid=setTimeout(()=>ac.abort(),6000); const j=await fetch(u,{signal:ac.signal}).then(r=>r.ok? r.json():null); clearTimeout(tid); if(!j) continue;
      const out= k==="p"? (j.items||[]).filter(x=>/[?&]v=/.test(x.url||"")).map(x=>({id:ytId(x.url), title:x.title, by:x.uploaderName||"", d:x.duration||0}))
        : (Array.isArray(j)? j : []).filter(x=>x.videoId).map(x=>({id:x.videoId, title:x.title, by:x.author||"", d:x.lengthSeconds||0}));
      if(out.length) return out.slice(0,20); }catch(_){ } }
  return null; }
let ytFind={q:"",res:null,busy:false,err:""};
async function ytSearch(q){ const qq=encodeURIComponent(q);
  const EP=[[`https://pipedapi.kavin.rocks/search?q=${qq}&filter=videos`,"p"],[`https://api.piped.private.coffee/search?q=${qq}&filter=videos`,"p"],[`https://pipedapi.adminforge.de/search?q=${qq}&filter=videos`,"p"],[`https://inv.nadeko.net/api/v1/search?q=${qq}&type=video`,"i"],[`https://yewtu.be/api/v1/search?q=${qq}&type=video`,"i"],[`https://invidious.nerdvpn.de/api/v1/search?q=${qq}&type=video`,"i"]];
  for(const [u,k] of EP){ try{ const ac=new AbortController(); const tid=setTimeout(()=>ac.abort(),6000); const j=await fetch(u,{signal:ac.signal}).then(r=>r.ok? r.json():null); clearTimeout(tid); if(!j) continue;
      if(k==="p"){ const it=(j.items||[]).find(x=>/[?&]v=/.test(x.url||"")); if(it) return {id:ytId(it.url), title:it.title}; }
      else { const it=(Array.isArray(j)? j : []).find(x=>x.videoId); if(it) return {id:it.videoId, title:it.title}; } }catch(_){ } }
  return null; }
const CLK=()=>`bandup-clips-${slug}`;
function clips(){ return store.get(CLK(),[]); }
function clipAdd(o){ const t=o.t||0; const c={id:Date.now()*1000+Math.floor(Math.random()*1000), vid:o.vid, text:o.text||"", title:o.title||"유튜브 영상", s:Math.max(0,t-10), e:t? t+2 : 15, at:o.at||new Date().toISOString(), note:"", noTime:!t}; const L=clips(); L.push(c); store.set(CLK(),L); return c; }
function clipSave(c){ const L=clips(); const i=L.findIndex(x=>x.id===c.id); if(i>=0){ L[i]=c; store.set(CLK(),L); } }
function renderClip(app,c){
  const S=ytState; S.rate=S.rate||1;
  const back=el("button","back","‹ 내 클립"); back.type="button"; back.onclick=()=>{ ytStop(); ytState=null; render(); }; app.append(back);
  const fr=el("div","ytframe clframe"); const host=el("div"); host.id="ytplayer"; fr.append(host); app.append(fr);
  app.append(el("p","cltitle",c.title));
  const tm=el("p","cltime",""); const track=el("div","trtrack"); const sel=el("div","trsel"); const h1=el("div","trh"); const h2=el("div","trh"); const ph=el("div","trph"); track.append(sel,ph,h1,h2);
  app.append(tm,track);
  const ctl=el("div","clctl"); const bPlay=el("button","btn primary clplay","▶ 재생"); bPlay.type="button"; const bRate=el("button","ytb clrate",S.rate+"x"); bRate.type="button"; ctl.append(bPlay,bRate); app.append(ctl);
  const foot=el("div","clfoot"); const full=el("button","cllink","전체 영상 보기"); full.type="button"; full.onclick=()=>{ ytStop(); ytOpen(c.vid,c.s+2); };
  const del=el("button","cllink","지우기"); del.type="button"; del.onclick=()=>{ store.set(CLK(),clips().filter(x=>x.id!==c.id)); ytStop(); ytState=null; render(); }; foot.append(full,del); app.append(foot); if(c.text) app.append(sceneText(c.text));
  let dur=0, W={a:0,b:1}, drag=null, lastSeek=0, playing=false;
  const win=()=>{ const pad=Math.max(15,(c.e-c.s)); W.a=Math.max(0,c.s-pad); W.b=dur? Math.min(dur,c.e+pad) : c.e+pad; };
  const pct=t=>Math.max(0,Math.min(100,(t-W.a)/(W.b-W.a)*100));
  const paint=()=>{ sel.style.left=pct(c.s)+"%"; sel.style.width=(pct(c.e)-pct(c.s))+"%"; h1.style.left=pct(c.s)+"%"; h2.style.left=pct(c.e)+"%"; tm.textContent=`${ytFmt(c.s)} – ${ytFmt(c.e)}`; };
  const seek=(t,f)=>{ try{ ytP.seekTo(t,!!f); }catch(_){ } };
  const play=()=>{ seek(c.s,true); try{ ytP.playVideo(); }catch(_){ } };
  const tAt=ev=>{ const r=track.getBoundingClientRect(); return W.a+Math.max(0,Math.min(r.width,ev.clientX-r.left))/r.width*(W.b-W.a); };
  track.onpointerdown=ev=>{ ev.preventDefault(); const t=tAt(ev); drag= Math.abs(t-c.s)<=Math.abs(t-c.e)? "s" : "e"; try{ ytP.pauseVideo(); }catch(_){ } track.setPointerCapture(ev.pointerId); track.onpointermove(ev); };
  track.onpointermove=ev=>{ if(!drag) return; const t=tAt(ev); if(drag==="s") c.s=Math.max(0,Math.min(t,c.e-1)); else c.e=Math.max(t,c.s+1); paint(); ph.style.left=pct(drag==="s"?c.s:c.e)+"%"; const n=Date.now(); if(n-lastSeek>120){ lastSeek=n; seek(drag==="s"?c.s:c.e,false); } };
  const up=()=>{ if(!drag) return; const k=drag; drag=null; c.s=Math.round(c.s*10)/10; c.e=Math.round(c.e*10)/10; c.noTime=false; clipSave(c); win(); paint(); if(k==="s") play(); else { seek(Math.max(c.s,c.e-3),true); try{ ytP.playVideo(); }catch(_){ } } };
  track.onpointerup=up; track.onpointercancel=up;
  bPlay.onclick=()=>{ if(playing){ try{ ytP.pauseVideo(); }catch(_){ } } else play(); };
  bRate.onclick=()=>{ S.rate= S.rate===1? .75 : S.rate===.75? .5 : 1; bRate.textContent=S.rate+"x"; try{ ytP.setPlaybackRate(S.rate); }catch(_){ } };
  win(); paint();
  const startLoop=()=>{
    ytTimer=setInterval(()=>{ if(view.tab!=="yt" || !(ytState&&ytState.clip)){ ytStop(); return; } if(!ytP || !ytP.getCurrentTime || drag) return; const t=ytP.getCurrentTime();
      ph.style.left=pct(t)+"%"; if(playing && (t>=c.e || t<c.s-1)) seek(c.s,true); },100);
  };
  ytApi().then(()=>{ if(view.tab!=="yt" || !document.getElementById("ytplayer")) return;
    ytP=new YT.Player("ytplayer",{width:"100%",height:"100%",videoId:c.vid,playerVars:{start:Math.floor(c.s),controls:0,disablekb:1,fs:0,playsinline:1,rel:0,modestbranding:1,cc_load_policy:1,cc_lang_pref:"en",hl:"en",iv_load_policy:3},
      events:{ onReady:e=>{ try{ e.target.setPlaybackRate(S.rate); dur=e.target.getDuration()||0; win(); paint(); }catch(_){ } },
        onStateChange:e=>{ playing= e.data===1; bPlay.textContent= playing? "⏸ 멈춤" : "▶ 재생"; if(playing && !dur){ try{ dur=ytP.getDuration()||0; win(); paint(); }catch(_){ } } },
        onError:e=>{ fr.textContent=""; fr.append(el("p","yterr", e.data===101||e.data===150? "이 영상은 다른 곳에서 재생이 막혀 있어요." : "영상을 불러오지 못했어요.")); } }});
    startLoop(); });
}
function ytOpen(vid,start){ const old=ytVids().find(x=>x.vid===vid); const v={vid, title:(old&&old.title)||"유튜브 영상", at:Date.now(), lines: old? old.lines : []}; ytSave(v); ytState={vid, start:start||0}; go("yt");
  if(!old || old.title==="유튜브 영상") fetch("https://noembed.com/embed?url="+encodeURIComponent("https://www.youtube.com/watch?v="+vid)).then(r=>r.json()).then(j=>{ if(j && j.title){ const L=ytVids(); const y=L.find(x=>x.vid===vid); if(y){ y.title=j.title; store.set(YTK(),L); const h=document.querySelector(".yttitle"); if(h) h.textContent=j.title; } } }).catch(()=>{}); }
function ytSave(v){ const L=ytVids().filter(x=>x.vid!==v.vid); L.push(v); store.set(YTK(),L); }
const OCR_UI=/^(좋아요|싫어요|댓글|공유|리믹스|저장|오프라인 저장|클립|감사|구독|구독중|구독함|팔로우|팔로잉|메시지|원본 오디오|홈|쇼츠|Shorts|릴스|Reels|검색|탐색|프로필|나|Home|Subscribe|Subscribed|Follow|Following|Like|Dislike|Comments?|Share|Remix|Save|Download|Thanks|Original audio|Search|Explore|Profile|You|Send|더보기|more|LIVE|Sponsored|광고)$/i;
function ocrClean(t){ return String(t||"").split(/\n+/).map(x=>x.trim()).filter(x=>x.length>=2 && /[A-Za-z]{2}/.test(x) && !OCR_UI.test(x) && !/^[\d\s:.,%/·•|]+[천만억KMB]?(\s*(회|views?|likes?|comments?))?$/i.test(x) && !/^(\d{1,2}:\d{2})(\s|$)/.test(x) && !/^[\d.,]+\s*[천만억KMB]?$/.test(x) && !/(LTE|5G|Wi-?Fi)$/i.test(x)).map(x=>x.replace(/\s*(…|\.\.\.)\s*(더보기|more)\s*$/i,"").trim()).filter(Boolean).join("\n"); }
function ytSceneText(raw,drop){ const L=String(raw).split(/\n+/).map(x=>x.trim()); const vi=L.findIndex(x=>/조회수\s*[\d.,]+|[\d.,]+\s*[천만억KMB]?\s*(회|views)\b/i.test(x)); const skip=new Set((drop||[]).filter(Boolean).map(x=>x.toLowerCase()));
  const keep=L.filter((x,i)=>!(vi>=0 && (i===vi || i===vi+1)) && !skip.has(x.toLowerCase())); return ocrClean(keep.join("\n")); }
function igScreen(t){ t=String(t||""); if(/조회수|구독|subscribe|\bviews\b/i.test(t)) return null; const hits=new Set((t.match(/팔로우|follow|원본 오디오|original audio|릴스|reels|좋아요|댓글|공유|리믹스|instagram/gi)||[]).map(x=>x.toLowerCase())).size; if(hits<2) return null;
  const lines=t.split(/\n+/).map(x=>x.trim()); let acct=""; for(let i=0;i<lines.length;i++){ const m=lines[i].match(/^@?([a-z0-9._]{3,30})\s*[•·]?\s*(팔로우|Follow)?$/i); if(m && /[a-z]/.test(m[1]) && !OCR_UI.test(m[1]) && (m[2] || /팔로우|follow/i.test(lines[i+1]||"") || /[._\d]/.test(m[1]))){ acct=m[1]; break; } }
  return {acct}; }
function sceneAdd(o){ const d=new Date(); const c={id:Date.now()*1000+Math.floor(Math.random()*1000), kind:"scene", src:o.src||"화면", acct:o.acct||"", vid:"", title:"", text:o.text||"", s:0, e:0, at:o.at||d.toISOString()};
  const first=(c.text.split("\n").find(x=>x.split(/\s+/).length>=3)||c.text.split("\n")[0]||"").slice(0,80); c.title=first||`${c.src} 장면`; const L=clips(); L.push(c); store.set(CLK(),L); return c; }
function sceneText(text){ const box=el("div","panel sctext"); box.append(el("b","sch","화면 속 영어"), el("p","small muted","모르는 단어를 누르세요. 붙어 있는 단어를 이어서 누르면 표현으로 찾아 줘요."));
  const paras=scrParas(text); if(!paras.length){ box.append(el("p","muted small","읽힌 영어가 없어요.")); return box; }
  paras.forEach(line=>{ const wrap=el("div","scpara"); const row=el("p","scrline"); const toks=line.split(/\s+/); let sel=[]; const btns=[];
    const mbox=el("div","ytwbox"); const tr=el("p","scrtr","");
    const show=async()=>{ const words=sel.map(i=>btns[i].dataset.w); btns.forEach((b,i)=>{ if(b) b.classList.toggle("sel",sel.includes(i)); }); if(!words.length){ mbox.classList.remove("on"); return; } const w=words.join(" ");
      mbox.textContent=""; const hd=el("div","ytwh"); hd.append(el("b",null,w), speakBtn(w)); const mean=el("span","small muted","뜻 찾는 중…"); mbox.append(hd,mean); mbox.classList.add("on");
      const has=vocAll().some(x=>String(x.w).toLowerCase()===w.toLowerCase()); const ab=el("button","scradd"+(has?" done":""), has? "✓ 단어장에 있어요" : "+ 단어장"); ab.type="button"; ab.disabled=has; ab.onclick=()=>{ if(vocQuickAdd(w, w.split(" ").length>=5)){ ab.textContent="✓ 담았어요"; ab.disabled=true; ab.classList.add("done"); } }; hd.append(ab);
      const r=await vocLookup(w).catch(()=>({})); if(sel.map(i=>btns[i].dataset.w).join(" ")===w) mean.textContent=(r&&r.ko)||"뜻을 찾지 못했어요"; };
    toks.forEach(tok=>{ const m=tok.match(/^([^A-Za-z]*)([A-Za-z][A-Za-z'’-]*[A-Za-z]|[A-Za-z])([^A-Za-z]*)$/); if(!m){ row.append(el("span","scrw plain",tok)); btns.push(null); return; }
      const i=btns.length; const b=el("button","scrw",tok); b.type="button"; b.dataset.w=m[2].replace(/’/g,"'"); btns.push(b);
      b.onclick=()=>{ if(sel.includes(i)){ sel= (i===sel[0]||i===sel[sel.length-1])? sel.filter(x=>x!==i) : [i]; } else if(sel.length && (i===sel[0]-1 || i===sel[sel.length-1]+1)){ sel.push(i); sel.sort((a,b)=>a-b); } else sel=[i]; show(); };
      row.append(b); });
    wrap.append(row,tr,mbox); if(line.split(/\s+/).length>=2){ const TR=store.get("bandup-tr",{}); if(TR[line]) tr.textContent=TR[line]; else trOne(line).then(k=>{ tr.textContent=k||""; }); }
    box.append(wrap); });
  return box; }
function renderScene(app,c){
  const back=el("button","back","‹ 내 클립"); back.type="button"; back.onclick=()=>{ ytState=null; render(); }; app.append(back);
  const hd=el("div","schead"); hd.append(el("span","scsrc",`📸 ${c.src}${c.acct? " · @"+c.acct : ""}`), el("span","small muted",new Date(c.at).toLocaleString("ko-KR",{month:"numeric",day:"numeric",hour:"2-digit",minute:"2-digit"}))); app.append(hd);
  app.append(sceneText(c.text));
  const foot=el("div","clfoot"); const op=el("a","cllink", c.acct? "인스타에서 계정 열기" : ""); if(c.acct){ op.href=`https://www.instagram.com/${c.acct}/`; op.target="_blank"; op.rel="noopener"; }
  const del=el("button","cllink","지우기"); del.type="button"; del.onclick=()=>{ store.set(CLK(),clips().filter(x=>x.id!==c.id)); ytState=null; render(); }; foot.append(op,del); app.append(foot); }
function ytStop(){ clearInterval(ytTimer); ytTimer=null; try{ if(ytP) ytP.destroy(); }catch(_){ } ytP=null; }
function renderYt(app){
  ytStop();
  if(ytState && ytState.clip){ const c=clips().find(x=>x.id===ytState.clip); if(c) return c.kind==="scene"? renderScene(app,c) : renderClip(app,c); ytState=null; }
  if(ytState && ytState.vid){ const v=ytVids().find(x=>x.vid===ytState.vid); if(v) return renderYtPlayer(app,v); ytState=null; }
  const back=el("button","back","‹ 홈"); back.type="button"; back.onclick=()=>go("home"); app.append(back);
  pageHead(app,"영상으로 공부",null);
  { const f=el("form","ytsearch"); const i=el("input","txin"); i.type="search"; i.placeholder="🔎 유튜브 검색 (예: daily english vlog)"; i.value=ytFind.q; i.enterKeyHint="search"; const b=el("button","btn primary","검색"); b.type="submit"; f.append(i,b); app.append(f);
    f.onsubmit=async e=>{ e.preventDefault(); const q=i.value.trim(); if(!q) return; i.blur(); ytFind={q,res:null,busy:true,err:""}; render();
      const r=await ytSearchList(q); ytFind.busy=false; ytFind.res=r||[]; ytFind.err= r? "" : "검색이 잠시 안 돼요. 조금 뒤에 다시 해 주세요."; if(view.tab==="yt" && !(ytState&&(ytState.vid||ytState.clip))) render(); };
    if(ytFind.busy) app.append(el("p","muted small ytempty","검색 중…"));
    else if(ytFind.err) app.append(el("p","small txmsg",ytFind.err));
    else if(ytFind.res){ if(!ytFind.res.length) app.append(el("p","muted small ytempty","결과가 없어요."));
      else { const box=el("div","box ytlist ytres"); ytFind.res.forEach(v=>{ const r=el("div","ytrow"); const im=el("img","ytthumb"); im.src=`https://i.ytimg.com/vi/${v.id}/mqdefault.jpg`; im.alt=""; im.loading="lazy"; const t=el("div","mst"); t.append(el("b",null,v.title), el("span",null,[v.by, v.d? ytFmt(v.d) : ""].filter(Boolean).join(" · "))); r.append(im,t); r.onclick=()=>{ if(!ytVids().some(x=>x.vid===v.id)) ytSave({vid:v.id,title:v.title,at:Date.now(),lines:[]}); ytOpen(v.id); }; box.append(r); });
        const cl=el("button","cllink","검색 닫기"); cl.type="button"; cl.onclick=()=>{ ytFind={q:"",res:null,busy:false,err:""}; render(); }; app.append(box,cl); } } }
  const thumbRow=(vid,title,sub,on,thumb)=>{ const r=el("div","ytrow"); const im=el("img","ytthumb"); im.src= thumb!==undefined? (thumb||"icons/icon-192.png") : `https://i.ytimg.com/vi/${vid}/mqdefault.jpg`; im.alt=""; im.loading="lazy"; const t=el("div","mst"); t.append(el("b",null,title), el("span",null,sub)); r.append(im,t); r.onclick=on; return r; };
  const C=clips().slice().reverse();
  app.append(el("h2","sec-t",`✂️ 내 클립`));
  if(C.length){ const box=el("div","box ytlist"); C.forEach(c=>box.append(thumbRow(c.vid,c.title,c.kind==="scene"? `📸 ${c.src||"화면"}${c.acct? " · @"+c.acct : ""}` : `${ytFmt(c.s)} – ${ytFmt(c.e)}`,()=>{ ytState={clip:c.id}; render(); window.scrollTo(0,0); }, c.kind==="scene"? "" : undefined))); app.append(box); }
  else app.append(el("p","muted small ytempty", D.inbox? "유튜브나 릴스를 보다가 폰 뒷면을 톡톡 치면 그 장면이 여기 저장돼요." : "영상에서 ✂️를 누르면 그 장면이 여기 저장돼요."));
  const V=ytVids().slice().sort((a,b)=>b.at-a.at);
  if(V.length){ app.append(el("h2","sec-t","최근 본 영상")); const box=el("div","box ytlist"); V.slice(0,10).forEach(v=>box.append(thumbRow(v.vid,v.title,"",()=>{ ytState={vid:v.vid}; render(); window.scrollTo(0,0); }))); app.append(box); }
  if(D.inbox){ const sh=el("details","ytmore ytset"); sh.append(el("summary",null,"뒷면 톡톡 설정 방법"));
    const ol=el("ol","ibsteps"); for(const t of ["어제 만든 '화면 저장' 단축어를 그대로 써요. (없으면 단축어 앱 → ＋ → ① 스크린샷 찍기 ② 이미지에서 텍스트 추출 ③ URL 콘텐츠 가져오기: 아래 URL, 방법 POST, JSON 필드 p_txt = '이미지에서 추출한 텍스트')","설정 → 손쉬운 사용 → 터치 → 뒷면 탭 → 이중 탭이나 삼중 탭 → 그 단축어","치고 나서 밴드업이 바로 열리게 하려면: 단축어 맨 아래에 동작 'URL 열기' 추가 → 아래 '밴드업 주소' 붙여 넣기. (사파리로 열려요)","유튜브는 영상 아래 제목과 재생 바가 보일 때, 릴스는 자막이 화면에 떠 있을 때 치세요."]) ol.append(el("li",null,t));
    sh.append(ol, copyRow("URL", SB_URL+"/rest/v1/rpc/bu_save?apikey="+SB_KEY), copyRow("밴드업 주소", location.href.split("#")[0].split("?")[0])); app.append(sh); }
}
function renderYtPlayer(app,v){
  const S=ytState; S.i=S.i??-1; S.loop=null; S.ko=S.ko??true; S.rate=S.rate||1;
  const back=el("button","back","‹ 영상 목록"); back.type="button"; back.onclick=()=>{ ytStop(); ytState=null; render(); }; app.append(back);
  const stick=el("div","ytstick"); const fr=el("div","ytframe"); const host=el("div"); host.id="ytplayer"; fr.append(host); stick.append(fr);
  const cur=el("div","ytcur"); const cen=el("p","ytcen",""); const cko=el("p","ytcko",""); const wbox=el("div","ytwbox"); cur.append(cen,cko,wbox);
  const ctl=el("div","ytctl"); const B=(t,lab)=>{ const b=el("button","ytb",t); b.type="button"; b.setAttribute("aria-label",lab); return b; };
  const bPrev=B("⏮","이전 문장"), bLoop=B("🔁","이 문장 반복"), bNext=B("⏭","다음 문장"), bRate=B(S.rate===1?"1x":S.rate+"x","속도"), bKo=B("한글","한국어 자막 켜기/끄기")
  const bClip=B("✂️","여기서 클립 만들기"); bClip.onclick=()=>{ let t=0; try{ t=ytP.getCurrentTime()||0; }catch(_){ } const cl=clipAdd({vid:v.vid,title:v.title,t:Math.max(t,1)}); try{ ytP.pauseVideo(); }catch(_){ } ytStop(); ytState={clip:cl.id}; render(); window.scrollTo(0,0); };
  bKo.classList.toggle("on",S.ko); ctl.append(bPrev,bLoop,bNext,bRate,bKo,bClip); stick.append(cur,ctl); app.append(stick);
  app.append(el("p","yttitle",v.title));
  const L=v.lines; const rows=[];
  const trQ=[]; let trBusy=false; const trPump=async()=>{ if(trBusy) return; trBusy=true; while(trQ.length){ const i=trQ.shift(); if(L[i].ko) continue; const k=await trOne(L[i].text); if(k){ L[i].ko=k; const r=rows[i]; if(r) r.querySelector(".ytko").textContent=k; if(i===S.i) cko.textContent=S.ko? k : ""; } } trBusy=false; };
  const want=i=>{ if(i<0||!L[i]) return; const TR=store.get("bandup-tr",{}); if(TR[L[i].text]){ L[i].ko=TR[L[i].text]; return; } if(!trQ.includes(i)) trQ.push(i); trPump(); };
  const showWord=async w=>{ wbox.textContent=""; const hd=el("div","ytwh"); hd.append(el("b",null,w), speakBtn(w)); const mean=el("span","small muted","뜻 찾는 중…"); wbox.append(hd,mean); wbox.classList.add("on");
    const r=await vocLookup(w).catch(()=>({})); mean.textContent=(r&&r.ko)||"뜻을 찾지 못했어요";
    const has=vocAll().some(x=>String(x.w).toLowerCase()===w.toLowerCase()); const ab=el("button","scradd"+(has?" done":""), has? "✓ 단어장에 있어요" : "+ 단어장"); ab.type="button"; ab.disabled=has; ab.onclick=()=>{ if(vocQuickAdd(w,false)){ ab.textContent="✓ 담았어요"; ab.disabled=true; ab.classList.add("done"); } }; hd.append(ab); };
  const paintCur=()=>{ const ln=L[S.i]; cen.textContent=""; wbox.textContent=""; wbox.classList.remove("on");
    if(!L.length){ cen.append(el("span","small muted","영상 안에 영어 자막이 나와요. '한글'을 누르면 한국어 자막으로 바뀌어요. 스크립트를 넣으면 문장별 번역·반복·담기도 돼요.")); cko.textContent=""; return; }
    if(!ln){ cen.append(el("span","small muted","▶ 재생하면 자막이 여기 나와요")); cko.textContent=""; return; }
    for(const tok of ln.text.split(" ")){ const m=tok.match(/^([^A-Za-z]*)([A-Za-z][A-Za-z'’-]*[A-Za-z]|[A-Za-z])([^A-Za-z]*)$/); if(!m){ cen.append(document.createTextNode(tok+" ")); continue; }
      const b=el("button","ytw",tok); b.type="button"; b.onclick=()=>{ try{ ytP.pauseVideo(); }catch(_){ } showWord(m[2].replace(/’/g,"'")); }; cen.append(b, document.createTextNode(" ")); }
    cko.textContent= S.ko? (ln.ko||"") : ""; want(S.i); want(S.i+1); want(S.i+2); };
  const setI=(i,scroll)=>{ if(i===S.i) return; if(rows[S.i]) rows[S.i].classList.remove("on"); S.i=i; if(rows[i]){ rows[i].classList.add("on"); if(scroll && lst){ const r=rows[i]; const top=r.offsetTop-lst.offsetTop-lst.clientHeight/3; lst.scrollTo({top, behavior:"smooth"}); } } paintCur(); bLoop.classList.toggle("on", S.loop!=null && S.loop===i); };
  const idxAt=t=>{ let lo=0, hi=L.length-1, ans=-1; while(lo<=hi){ const m=(lo+hi)>>1; if(L[m].t<=t+.15){ ans=m; lo=m+1; } else hi=m-1; } return ans; };
  const seekI=i=>{ if(!L[i] || !ytP) return; try{ ytP.seekTo(Math.max(0,L[i].t-.15),true); ytP.playVideo(); }catch(_){ } setI(i,true); };
  bPrev.onclick=()=>{ if(!L.length) return; const t=ytP&&ytP.getCurrentTime? ytP.getCurrentTime() : 0; let i=S.i; if(i>=0 && t-L[i].t<1.2) i--; seekI(Math.max(0,i)); };
  bNext.onclick=()=>{ if(L.length) seekI(Math.min(L.length-1,S.i+1)); };
  bLoop.onclick=()=>{ if(S.i<0) return; S.loop= S.loop===S.i? null : S.i; bLoop.classList.toggle("on",S.loop!=null); if(S.loop!=null) seekI(S.loop); toast(S.loop!=null? "🔁 이 문장을 계속 반복해요" : "반복 끔",true); };
  bRate.onclick=()=>{ S.rate= S.rate===1? .75 : S.rate===.75? .5 : 1; bRate.textContent=S.rate+"x"; try{ ytP.setPlaybackRate(S.rate); }catch(_){ } };
  const ccSet=()=>{ if(L.length || !ytP || !ytP.setOption) return; try{ ytP.loadModule && ytP.loadModule("captions"); ytP.setOption("captions","track", S.ko? {languageCode:"en", translationLanguage:{languageCode:"ko"}} : {languageCode:"en"}); }catch(_){ } };
  if(!L.length){ S.ko=false; bKo.classList.remove("on"); [bPrev,bLoop,bNext].forEach(b=>b.style.display="none"); bClip.textContent="✂️ 여기서 클립"; }
  bKo.onclick=()=>{ S.ko=!S.ko; ccSet(); bKo.classList.toggle("on",S.ko); paintCur(); document.querySelectorAll(".ytko").forEach(x=>x.classList.toggle("off",!S.ko)); };
  let lst=null;
  if(L.length){ lst=el("div","ytlst"); const io=("IntersectionObserver" in window)? new IntersectionObserver(es=>es.forEach(e=>{ if(e.isIntersecting) want(+e.target.dataset.i); }),{root:lst}) : null;
    const TR=store.get("bandup-tr",{});
    L.forEach((ln,i)=>{ if(!ln.ko && TR[ln.text]) ln.ko=TR[ln.text]; const r=el("div","ytrowl"); r.dataset.i=i; const tm=el("span","yttm",ytFmt(ln.t)); const tx=el("div","yttx"); tx.append(el("span","yten",ln.text), el("span","ytko"+(S.ko?"":" off"),ln.ko||""));
      r.append(tm,tx); r.onclick=()=>seekI(i); rows.push(r); lst.append(r); if(io) io.observe(r); });
    app.append(lst); }
  const more=el("details","ytmore"); more.append(el("summary",null, L.length? "자막 다시 붙여 넣기" : "📋 자막(스크립트) 붙여 넣기")); const ta=el("textarea","msinp ytta"); ta.rows=5; ta.placeholder="0:00\nHey guys…"; const sb=el("button","btn","자막 넣기"); sb.type="button"; const sm=el("p","small txmsg","");
  sb.onclick=()=>{ const segs=ytParse(ta.value); if(!segs.length){ sm.textContent="시간(0:05 같은)이 있는 스크립트를 붙여 넣어 주세요."; return; } v.lines=ytMerge(segs); ytSave(v); S.i=-1; render(); };
  more.append(ta,sb,sm); app.append(more);
  paintCur();
  ytApi().then(()=>{ if(view.tab!=="yt" || !document.getElementById("ytplayer")) return;
    const st0=Math.max(0,Math.floor((S.start||0)-2)); S.start=0;
    ytP=new YT.Player("ytplayer",{width:"100%",height:"100%",videoId:v.vid,playerVars:{start:st0,playsinline:1,rel:0,modestbranding:1,cc_load_policy:L.length?0:1,cc_lang_pref:"en",hl:"en",iv_load_policy:3},
      events:{ onReady:e=>{ try{ e.target.setPlaybackRate(S.rate); }catch(_){ } },
        onStateChange:e=>{ if(e.data===1 && !L.length && !S.cc){ S.cc=1; ccSet(); } },
        onError:e=>{ const c=e.data; fr.textContent=""; fr.append(el("p","yterr", c===101||c===150? "이 영상은 올린 사람이 다른 곳에서 재생하지 못하게 막아 두었어요. 다른 영상을 골라 주세요." : "영상을 불러오지 못했어요. 링크를 확인해 주세요.")); } }});
    ytTimer=setInterval(()=>{ if(view.tab!=="yt" || !document.getElementById("ytplayer") && !document.querySelector(".ytframe iframe")){ ytStop(); return; }
      if(!ytP || !ytP.getCurrentTime || !L.length) return; const t=ytP.getCurrentTime();
      if(S.loop!=null && L[S.loop]){ const end=L[S.loop+1]? L[S.loop+1].t : L[S.loop].t+6; if(t>=end-.05 || t<L[S.loop].t-1){ try{ ytP.seekTo(Math.max(0,L[S.loop].t-.15),true); }catch(_){ } return; } }
      const i=idxAt(t); if(i!==S.i) setI(i,true); },200); });
}



/* ---------- 그럴싸한 오답 보기 고르기 (단어 퀴즈·젤리 공통) ----------
   품사·구/단어·철자 모양(앞뒤 글자)·길이가 비슷한 걸 우선. 후보 = 내 단어장 + 사전(glossary). 뜻이 같거나 겹치면 제외. */
const DX_SKIP=new Set(["관사","대명사","전치사","접속사","감탄사","조동사"]);
function dxPos(w,ko){ const g=G&&G[String(w).toLowerCase()]; if(g&&g[0]) return g[0].replace(/\s.*$/,"");
  if(/\s/.test(String(w).trim())) return "구"; const k=String(ko||"").trim().replace(/[\(\[].*?[\)\]]/g,"").split(/[,/·]/)[0].trim();
  if(/다$/.test(k)) return "동사"; if(/(한|인|적인|운|은|는|ㄴ)$/.test(k)) return "형용사"; if(/게$|히$|로$/.test(k)) return "부사"; return "명사"; }
const dxNorm=t=>String(t||"").replace(/\s+/g," ").trim().toLowerCase();
function dxKoShort(ko){ return String(ko||"").split(/,\s*/).slice(0,2).join(", ").trim(); }
function dxLev(a,b){ if(Math.abs(a.length-b.length)>3) return 9; const d=Array.from({length:b.length+1},(_,i)=>i); for(let i=1;i<=a.length;i++){ let p=d[0]; d[0]=i; for(let j=1;j<=b.length;j++){ const t=d[j]; d[j]=Math.min(d[j]+1,d[j-1]+1,p+(a[i-1]===b[j-1]?0:1)); p=t; } } return d[b.length]; }
/* 뜻의 분야(자연·음식·사람·직업…)가 같은 단어를 오답으로 우선: 'water(물)'에 '불·바다·얼음'처럼 헷갈리는 보기가 나오게 */
const DX_F=[["nature","물 불 비 눈 강 산 숲 땅 흙 돌 풀 꽃 해 달 별 섬 빛 열","바다 호수 하늘 공기 바람 구름 얼음 나무 자연 날씨 햇빛 햇볕 폭풍 번개 안개 온도 기온 계절 봄 여름 가을 겨울 해변 모래 파도 언덕 들판 사막 연기 먼지 가스 증기 홍수 가뭄 지진 기후 풍경 경치 시골 정원 식물 씨앗 잎 뿌리 태양 지구 우주 행성","water|river|sea|ocean|lake|rain|snow|wind|cloud|sky|air|fire|ice|tree|forest|mountain|hill|weather|sun|moon|star|beach|sand|wave|storm|flower|plant|grass|season|spring|summer|autumn|winter|smoke|dust|gas|steam|flood|climate|scenery|landscape|garden|seed|leaf|earth|space|planet|light|heat"],["food","밥 빵 차 술 국 쌀 면 맛 떡 콩 꿀 잼","음식 고기 생선 과일 채소 야채 우유 커피 맥주 와인 주스 수프 설탕 소금 기름 국수 계란 달걀 치즈 버터 케이크 과자 간식 디저트 식사 아침 점심 저녁 요리 식당 메뉴 재료 양념 후추 소스 샐러드 사과 바나나 딸기 포도 감자 양파 마늘 당근 토마토 닭 돼지 소고기 해산물 음료 초콜릿 사탕 아이스크림 피자 햄버거 샌드위치 라면 김치 반찬 식욕 배고","food|bread|rice|meat|fish|fruit|vegetable|milk|coffee|tea|beer|wine|juice|soup|sugar|salt|oil|noodle|egg|cheese|butter|cake|snack|dessert|meal|breakfast|lunch|dinner|restaurant|menu|ingredient|sauce|salad|apple|banana|potato|onion|garlic|chicken|pork|beef|seafood|drink|chocolate|candy|pizza|sandwich|dish|cuisine|recipe|flavou?r|taste|appetite"],["people","형 딸 남 님","아버지 어머니 엄마 아빠 부모 누나 언니 오빠 동생 아들 아이 아기 남편 아내 할머니 할아버지 삼촌 이모 고모 사촌 친척 가족 친구 이웃 남자 여자 사람 소년 소녀 어른 손님 낯선 조카 형제 자매 쌍둥이 연인 애인 부부 어린이 청소년 노인 성인 주민 시민 관광객 승객 고객 환자 방문객 동반자 룸메이트 지인 조상 세대","father|mother|dad|mom|mum|parent|brother|sister|son|daughter|child|kid|baby|husband|wife|grandm|grandf|grandp|uncle|aunt|cousin|relative|family|friend|neighbou?r|man|woman|person|people|boy|girl|adult|guest|stranger|nephew|niece|sibling|twin|couple|teenager|elderly|resident|citizen|tourist|passenger|customer|patient|visitor|companion|acquaintance|ancestor|generation"],["jobs","","작가 의사 간호사 선생 교사 교수 학생 경찰 요리사 가수 배우 화가 기자 변호사 판사 군인 농부 운전사 기사 직원 사장 상사 동료 비서 과학자 기술자 예술가 선수 감독 점원 종업원 바리스타 약사 치과 조종사 승무원 소방관 정치인 대통령 회계사 디자이너 개발자 사진작가 음악가 번역 통역 강사 코치 심판 관리자 매니저 고용주 근로자 노동자 전문가 초보자 자원봉사 시인 소설가 편집자 연구원 은퇴자 지원자 후보자","writer|author|doctor|nurse|teacher|professor|student|police|chef|cook|singer|actor|actress|painter|journalist|reporter|lawyer|judge|soldier|farmer|driver|employee|staff|boss|colleague|coworker|secretary|scientist|engineer|artist|athlete|player|director|clerk|waiter|waitress|barista|pharmacist|dentist|pilot|firefighter|politician|president|accountant|designer|developer|photographer|musician|translator|instructor|coach|referee|manager|employer|worker|expert|beginner|volunteer|poet|novelist|editor|researcher|retiree|applicant|candidate"],["body","몸 코 입 귀 손 발 팔 목 등 배 피 뼈 병 약 이 혀 뇌 살 침 땀 털 숨","머리 얼굴 다리 어깨 심장 피부 건강 질병 통증 치료 수술 감기 기침 부상 상처 근육 무릎 손가락 발가락 허리 가슴 눈물 증상 알레르기 두통 복통 불면 비만 체중 다이어트 운동 헬스 병원 진료 처방 백신 암 당뇨 혈압 면역 수면 잠 피로 뇌진탕 가려","body|head|face|eye|nose|mouth|ear|hand|foot|feet|leg|arm|neck|shoulder|back|stomach|heart|blood|bone|skin|health|disease|illness|pain|medicine|treatment|surgery|cold|cough|injury|wound|muscle|knee|finger|toe|chest|tear|symptom|allergy|headache|insomnia|obesity|weight|diet|exercise|hospital|prescription|vaccine|cancer|diabetes|immune|sleep|fatigue|concussion|itch|brain|tongue|breath|sweat"],["feeling","","기쁜 기쁨 행복 슬픈 슬픔 화난 분노 걱정 불안 초조 긴장 두려 무서 놀란 놀라 지루 지친 피곤 외로 부끄 창피 당황 자랑 질투 부러 실망 만족 감동 감사 미안 후회 그리 우울 신나 흥분 편안 차분 짜증 답답 뿌듯 설레 감정 기분 스트레스 안도 혼란 좌절 절망 희망 자신감 용기 죄책 수치 향수 공감 동정 애정 사랑 미움 증오","happy|happiness|joy|sad|angry|anger|worr|anxi|nervous|afraid|scared|fear|surpris|bored|boring|tired|lonely|embarrass|ashamed|proud|pride|jealous|envy|disappoint|satisf|moved|grateful|sorry|regret|miss|depress|excit|relax|calm|annoy|frustrat|thrill|emotion|mood|feeling|stress|relief|confus|despair|hope|confiden|courage|guilt|shame|homesick|empath|sympath|affection|love|hate"],["time","때 날 달 해 밤 낮 주 초 분 전 후","시간 시대 순간 오늘 내일 어제 아침 저녁 오전 오후 새벽 주말 평일 휴일 연휴 방학 휴가 올해 작년 내년 과거 현재 미래 최근 요즘 나중 이전 이후 동안 기간 일정 마감 기한 세기 연도 날짜 요일 월요일 생일 기념일 하루 매일 매주 매년 항상 가끔 자주 종종 드물 이미 아직 곧 방금 즉시 마침내 결국 처음 마지막 잠시 영원 일찍 늦게 정시","time|era|age|moment|today|tomorrow|yesterday|morning|evening|afternoon|night|dawn|weekend|weekday|holiday|vacation|year|past|present|future|recent|lately|later|before|after|during|period|schedule|deadline|century|date|day|week|month|hour|minute|second|birthday|anniversary|daily|weekly|always|sometimes|often|rarely|already|yet|soon|immediately|finally|eventually|first|last|forever|early|late|punctual"],["place","집 방 길 곳 문 벽 층 역 절 탑 성 궁 밭 논","건물 아파트 주택 사무실 학교 대학 병원 교회 도서관 박물관 미술관 극장 영화관 공원 광장 시장 가게 상점 백화점 마트 은행 우체국 경찰서 공항 항구 정류장 다리 거리 도로 골목 도시 마을 동네 지역 나라 국가 수도 고향 교외 시내 중심 장소 위치 현장 부엌 주방 거실 침실 화장실 욕실 지하 옥상 계단 복도 입구 출구 창문 지붕 마당 주차장 카페 호텔 숙소 농장 공장 체육관 수영장 경기장 놀이터 궁전 사원 유적 관광지 이웃 근처","house|home|room|building|apartment|flat|office|school|university|college|hospital|church|library|museum|gallery|theat|cinema|park|square|market|shop|store|mall|supermarket|bank|post office|station|airport|port|harbou?r|stop|bridge|street|road|alley|city|town|village|neighbou?rhood|area|region|country|nation|capital|hometown|suburb|downtown|cent(re|er)|place|location|site|kitchen|living room|bedroom|bathroom|toilet|basement|roof|stairs|corridor|entrance|exit|window|door|wall|floor|yard|parking|caf|hotel|accommodation|farm|factory|gym|pool|stadium|playground|palace|temple|landmark"],["transport","차 배 표","자동차 버스 지하철 기차 열차 비행기 택시 자전거 오토바이 트럭 운전 교통 통근 출퇴근 환승 승차 탑승 좌석 요금 티켓 여권 비자 수하물 짐 여행 관광 항공 노선 주차 신호등 횡단보도 고속도로 교통체증 연착 지연 출발 도착 편도 왕복 예약 예매 목적지 여정 일정표 지도 길찾기","car|bus|subway|underground|metro|train|plane|flight|taxi|cab|bike|bicycle|motorcycle|truck|drive|traffic|commut|transfer|board|seat|fare|ticket|passport|visa|luggage|baggage|travel|trip|journey|tour|airline|route|park|highway|motorway|delay|depart|arriv|one-way|return|book|reserv|destination|itinerary|map|transport|vehicle|ship|boat|ferry"],["money","돈 값 빚 세 삯","가격 비용 요금 월급 급여 임금 수입 소득 지출 예산 저축 대출 이자 세금 할인 환불 영수증 현금 카드 계좌 은행 투자 주식 이익 손해 손실 경제 무역 수출 수입 사업 거래 판매 구매 쇼핑 소비 고객 시장 상품 제품 브랜드 광고 계약 보험 연금 재산 부자 가난 비싼 싼 저렴 사치 팁 기부 보증금 집세 임대 물가","money|price|cost|fee|salary|wage|pay|income|expense|budget|saving|loan|interest|tax|discount|refund|receipt|cash|card|account|bank|invest|stock|profit|loss|econom|trade|export|import|business|deal|sale|sell|buy|purchase|shopping|consum|customer|product|goods|brand|advert|contract|insurance|pension|wealth|rich|poor|expensive|cheap|affordable|luxury|tip|donat|deposit|rent|afford|debt|bargain|worth"],["study","책 글 말 펜 시 답","공부 학습 수업 강의 숙제 과제 시험 성적 점수 학점 졸업 입학 전공 과목 수학 과학 역사 영어 언어 문법 단어 어휘 발음 문장 읽기 쓰기 듣기 말하기 교육 지식 연구 논문 보고서 발표 토론 질문 대답 설명 예시 연습 복습 암기 필기 노트 교과서 사전 학위 장학금 등록금 학기 방학 동아리 교실 칠판 지도교수 유학 교환학생 자격증 기술 재능 능력 실력 이론 개념 주제 요약 번역 독서 문학 소설 시험기간","study|learn|class|lesson|lecture|homework|assignment|exam|test|grade|score|credit|graduat|major|subject|math|science|history|english|language|grammar|word|vocabulary|pronunc|sentence|read|writ|listen|speak|educat|knowledge|research|paper|essay|report|presentation|debate|question|answer|explain|example|practi[cs]e|review|memori[sz]e|note|textbook|dictionary|degree|scholarship|tuition|semester|term|club|classroom|abroad|certificate|skill|talent|ability|theory|concept|topic|summar|translat|literature|novel|poem"],["work","일 팀 직 업","직업 직장 회사 업무 근무 출근 퇴근 야근 회의 미팅 보고 프로젝트 마감 승진 해고 사직 퇴사 은퇴 취업 구직 면접 이력서 경력 경험 지원 채용 고용 계약 휴직 휴학 교대 근무시간 사무 부서 본사 지점 동업 창업 협력 협업 책임 의무 역할 임무 성과 실적 목표 계획 전략 관리 운영 조직 기업 산업 분야 전문 자영업 파업 노조 복지 출장 재택","job|work|career|office|company|firm|duty|shift|overtime|meeting|report|project|deadline|promot|fire|resign|quit|retire|employ|hire|recruit|interview|resume|cv|experience|apply|contract|leave|department|branch|headquarters|startup|cooperat|collaborat|responsib|role|task|mission|performance|goal|plan|strategy|manag|operat|organi[sz]|corporat|industry|field|profession|strike|union|welfare|business trip|remote|workload|colleague|occupation"],["tech","폰 앱 웹 칩","컴퓨터 노트북 휴대폰 핸드폰 스마트폰 전화 인터넷 온라인 웹사이트 이메일 메시지 문자 채팅 소셜 미디어 영상 동영상 사진 카메라 화면 스크린 키보드 마우스 배터리 충전 와이파이 데이터 파일 프로그램 소프트웨어 기술 기계 로봇 인공지능 기기 장치 전자 디지털 게임 텔레비전 라디오 뉴스 신문 잡지 방송 광고 팟캐스트 유튜브 검색 다운로드 업로드 비밀번호 계정 알림 링크 댓글 구독 스트리밍 헤드폰 이어폰 태블릿 가상 해킹 보안","computer|laptop|phone|mobile|smartphone|call|internet|online|website|email|message|text|chat|social media|video|photo|camera|screen|keyboard|mouse|battery|charg|wifi|data|file|program|software|technolog|machine|robot|ai|device|gadget|electronic|digital|game|tv|television|radio|news|newspaper|magazine|broadcast|podcast|youtube|search|download|upload|password|account|notification|link|comment|subscri|stream|headphone|earphone|tablet|virtual|hack|security|app|scroll"],["home","컵 솥 칼 붓 못 줄 끈 통 병 판 틀 솔 빗 종 초 등","가구 의자 책상 탁자 테이블 침대 소파 옷장 서랍 선반 거울 시계 램프 전등 커튼 카펫 이불 베개 담요 수건 비누 샴푸 칫솔 치약 휴지 쓰레기 접시 그릇 숟가락 젓가락 포크 냄비 프라이팬 냉장고 세탁기 청소기 전자레인지 오븐 에어컨 난방 선풍기 열쇠 자물쇠 가방 지갑 우산 상자 봉투 병 캔 도구 연장 망치 가위 풀 테이프 종이 연필 공책 장난감 인형 선물 물건 물품 소지품 짐 설거지 빨래 청소 집안일 다림질 정리 쓰레기통 재활용 주전자 피처 머그 빨대","furniture|chair|desk|table|bed|sofa|couch|wardrobe|closet|drawer|shelf|mirror|clock|watch|lamp|curtain|carpet|rug|blanket|pillow|towel|soap|shampoo|toothbrush|tissue|rubbish|trash|garbage|plate|bowl|dish|spoon|chopstick|fork|knife|pot|pan|fridge|refrigerator|washing machine|vacuum|microwave|oven|air conditioner|heater|fan|key|lock|bag|wallet|purse|umbrella|box|envelope|bottle|can|tool|hammer|scissors|glue|tape|paper|pencil|pen|notebook|toy|doll|gift|present|thing|stuff|item|belongings|chore|laundry|housework|iron|tidy|bin|recycl|kettle|jug|mug|cup|straw"],["clothes","옷 신 띠 천 실 솜 털","바지 치마 셔츠 티셔츠 재킷 코트 외투 스웨터 원피스 드레스 정장 양복 교복 유니폼 속옷 양말 신발 구두 운동화 부츠 샌들 슬리퍼 모자 장갑 목도리 스카프 넥타이 벨트 안경 선글라스 시계 반지 목걸이 귀걸이 팔찌 보석 화장 화장품 향수 머리카락 헤어 스타일 패션 유행 옷차림 의류 단추 지퍼 주머니 소매 사이즈 치수 세탁 다림질 맞다 어울리","clothes|clothing|pants|trousers|jeans|skirt|shirt|t-shirt|jacket|coat|sweater|jumper|dress|suit|uniform|underwear|sock|shoe|sneaker|trainer|boot|sandal|slipper|hat|cap|glove|scarf|tie|belt|glasses|sunglasses|ring|necklace|earring|bracelet|jewel|makeup|cosmetic|perfume|hair|style|fashion|trend|outfit|button|zip|pocket|sleeve|size|fit|suit|wear"],["animal","개 소 말 닭 새 쥐 곰 용 뱀 벌 양","동물 고양이 강아지 돼지 토끼 호랑이 사자 코끼리 원숭이 여우 늑대 사슴 기린 고래 상어 물고기 거북 개구리 곤충 벌레 나비 모기 파리 개미 거미 새끼 애완 반려 가축 야생 동물원 수의사 먹이 사료 둥지 꼬리 날개 깃털 발톱 멸종 서식지 종 캥거루 코알라","animal|cat|dog|puppy|kitten|cow|horse|pig|rabbit|tiger|lion|elephant|monkey|fox|wolf|deer|giraffe|whale|shark|fish|turtle|frog|insect|bug|butterfly|mosquito|fly|ant|spider|bird|chicken|mouse|rat|bear|snake|bee|sheep|pet|livestock|wild|zoo|vet|feed|nest|tail|wing|feather|claw|extinct|habitat|species|kangaroo|koala|wildlife"],["v_move","","가다 오다 걷다 달리다 뛰다 서다 앉다 눕다 일어나다 일어서다 올라가다 내려가다 들어가다 나가다 나오다 돌아가다 돌아오다 떠나다 도착하다 출발하다 움직이다 이동하다 멈추다 따라가다 지나가다 건너다 넘다 오르다 내리다 타다 날다 헤엄치다 수영하다 기다 미끄러지다 넘어지다 떨어지다 돌다 돌리다 흔들다 밀다 당기다 끌다 던지다 잡다 놓다 들다 옮기다 나르다 운반하다 도망치다 쫓다 서두르다 산책하다 방문하다 여행하다 돌아다니다 헤매다 다가가다 물러나다 피하다","^(go|come|walk|run|jump|stand|sit|lie|get up|climb|enter|leave|return|arrive|depart|move|stop|follow|pass|cross|ride|fly|swim|crawl|slip|fall|turn|spin|shake|push|pull|drag|throw|catch|hold|lift|carry|escape|chase|hurry|rush|stroll|visit|travel|wander|get around|approach|avoid|dip|pour|swirl)"],["v_speak","","말하다 이야기하다 얘기하다 대화하다 묻다 물어보다 대답하다 답하다 설명하다 발표하다 주장하다 제안하다 추천하다 권하다 조언하다 충고하다 설득하다 약속하다 거절하다 동의하다 반대하다 논쟁하다 다투다 싸우다 불평하다 칭찬하다 비판하다 비난하다 사과하다 감사하다 인사하다 부르다 외치다 소리치다 속삭이다 언급하다 알리다 전하다 보고하다 발음하다 번역하다 통역하다 표현하다 묘사하다 강조하다 요청하다 부탁하다 명령하다 경고하다 농담하다 거짓말하다 수다 떨다 야단치다 혼내다 연락하다 전화하다 무시하다","^(say|tell|talk|speak|chat|ask|answer|reply|respond|explain|present|claim|argue|suggest|recommend|advise|persuade|convince|promise|refuse|decline|agree|disagree|object|quarrel|fight|complain|praise|compliment|critici[sz]e|blame|apologi[sz]e|thank|greet|call|shout|yell|whisper|mention|inform|notify|report|pronounce|translate|interpret|express|describe|emphasi[sz]e|request|order|warn|joke|lie|tell off|contact|ignore|ghost|lash out|fess up)"],["v_think","","생각하다 믿다 알다 모르다 이해하다 기억하다 잊다 잊어버리다 배우다 깨닫다 알아차리다 알아내다 발견하다 찾다 추측하다 예상하다 기대하다 상상하다 꿈꾸다 바라다 원하다 희망하다 결정하다 결심하다 선택하다 고르다 비교하다 판단하다 평가하다 고려하다 의심하다 궁금하다 집중하다 계획하다 준비하다 분석하다 해결하다 인식하다 인정하다 받아들이다 여기다 간주하다 헷갈리다 혼동하다 망설이다 주저하다 고민하다 후회하다 반성하다 확인하다 확신하다","^(think|believe|know|understand|remember|forget|learn|reali[sz]e|notice|figure out|find out|discover|find|guess|expect|predict|imagine|dream|wish|want|hope|decide|choose|pick|compare|judge|evaluate|appraise|assess|consider|doubt|wonder|concentrate|focus|plan|prepare|analy[sz]e|solve|recogni[sz]e|admit|accept|regard|put .* down to|confuse|hesitate|regret|reflect|check|confirm|assume|suppose)"],["v_house","","씻다 닦다 청소하다 치우다 정리하다 빨다 세탁하다 말리다 다리다 요리하다 끓이다 굽다 볶다 튀기다 찌다 자르다 썰다 섞다 젓다 붓다 따르다 담다 채우다 비우다 열다 닫다 잠그다 켜다 끄다 꽂다 뽑다 걸다 놓다 두다 넣다 꺼내다 버리다 고치다 수리하다 설치하다 조립하다 꾸미다 장식하다 심다 기르다 키우다 가꾸다 물을 주다 먹이다 돌보다 쓸다 털다 문지르다 헹구다 데우다 식히다 얼리다 녹이다 맛보다 차리다 설거지하다 포장하다 싸다 풀다 묶다 접다 펴다","^(wash|wipe|clean|tidy|dry|iron|cook|boil|bake|roast|fry|steam|cut|chop|slice|mix|stir|pour|fill|empty|open|close|shut|lock|turn on|turn off|switch|plug|hang|put|place|take out|throw away|fix|repair|install|assemble|decorate|plant|grow|raise|water|feed|look after|take care|sweep|dust|scrub|rinse|heat|cool|freeze|melt|taste|serve|set the table|do the dishes|pack|wrap|unpack|tie|fold|brush|dip)"],["v_change","","만들다 짓다 세우다 건설하다 생산하다 제조하다 개발하다 발명하다 창조하다 디자인하다 바꾸다 변하다 변화하다 변경하다 고치다 개선하다 향상시키다 발전하다 성장하다 자라다 늘다 증가하다 줄다 감소하다 줄이다 늘리다 확대하다 축소하다 시작하다 끝내다 마치다 완성하다 계속하다 유지하다 중단하다 취소하다 연기하다 미루다 나빠지다 악화되다 좋아지다 회복하다 파괴하다 부수다 망가뜨리다 깨다 무너지다 사라지다 나타나다 생기다 일어나다 발생하다 퍼지다 확산되다 대체하다 교체하다 적응하다 조정하다 전환하다","^(make|build|construct|produce|manufacture|develop|invent|create|design|change|alter|modify|improve|enhance|grow|increase|rise|decrease|decline|drop|reduce|cut down|expand|shrink|start|begin|finish|end|complete|continue|keep|maintain|stop|cancel|postpone|put off|delay|deteriorate|worsen|recover|destroy|break|ruin|collapse|disappear|vanish|appear|emerge|occur|happen|spread|replace|adapt|adjust|convert|switch|linger|last)"],["a_quality","","좋은 나쁜 훌륭한 멋진 대단한 굉장한 놀라운 끔찍한 형편없는 완벽한 평범한 특별한 독특한 흔한 드문 이상한 정상적인 중요한 필요한 유용한 쓸모없는 편리한 불편한 효과적인 효율적인 가능한 불가능한 쉬운 어려운 간단한 복잡한 안전한 위험한 깨끗한 더러운 새로운 오래된 낡은 현대적인 전통적인 유명한 인기있는 비슷한 다른 같은 정확한 틀린 옳은 진짜 가짜 진정한 분명한 확실한 애매한 적절한 적합한 충분한 부족한 다양한 풍부한 해로운 이로운 건강한 신선한 맛있는 맛없는 매운 달콤한 쓴 짠 싱거운 순한 부드러운 딱딱한 거친 매끄러운 충격적인 불규칙한 견딜","^(good|bad|great|wonderful|amazing|awesome|terrible|awful|horrible|horrendous|perfect|ordinary|special|unique|common|rare|strange|weird|normal|important|necessary|useful|useless|convenient|inconvenient|effective|efficient|possible|impossible|easy|difficult|hard|simple|complex|complicated|safe|dangerous|clean|dirty|new|old|modern|traditional|famous|popular|similar|different|same|accurate|wrong|right|real|fake|genuine|clear|obvious|vague|appropriate|suitable|enough|sufficient|various|rich|harmful|beneficial|healthy|fresh|delicious|tasty|spicy|sweet|bitter|salty|bland|mild|soft|hard|rough|smooth|savou?ry|erratic|unbearable|versatile|stinky|fragrant)"],["a_person","","친절한 상냥한 착한 못된 무례한 예의 정직한 솔직한 성실한 게으른 부지런한 똑똑한 영리한 현명한 어리석은 멍청한 용감한 겁많은 소심한 수줍은 내성적인 외향적인 활발한 조용한 시끄러운 수다스러운 재미있는 유머 진지한 엄격한 너그러운 관대한 이기적인 겸손한 거만한 자신감 책임감 인내심 참을성 끈기 고집 까다로운 꼼꼼한 덜렁 신중한 충동적인 낙천적인 긍정적인 부정적인 비관적인 순진한 성숙한 유치한 독립적인 의존적인 사교적인 창의적인 열정적인 야심 냉정한 다정한 따뜻한 차가운 예민한 민감한 무뚝뚝한 태연한 취약한 믿을 신뢰 충실한 변덕","^(kind|nice|gentle|mean|rude|polite|honest|frank|diligent|hard-working|lazy|smart|clever|wise|intelligent|stupid|silly|foolish|brave|coward|timid|shy|introvert|extrovert|outgoing|active|lively|quiet|noisy|talkative|funny|humorous|serious|strict|generous|selfish|humble|modest|arrogant|confident|responsible|patient|impatient|persistent|stubborn|picky|fussy|meticulous|careless|careful|cautious|impulsive|optimistic|positive|negative|pessimistic|naive|mature|childish|independent|dependent|sociable|creative|passionate|ambitious|cold|warm|sensitive|blunt|nonchalant|vulnerable|reliable|trustworthy|loyal|moody|punctual|bossy|down to earth)"],["society","법 죄 표 권 군 왕","정부 정치 사회 문화 경제 환경 오염 공해 재활용 쓰레기 에너지 자원 전쟁 평화 범죄 경찰 법률 규칙 규정 정책 제도 권리 의무 자유 평등 차별 인권 선거 투표 국민 시민 인구 세대 이민 난민 빈곤 복지 교육 의료 종교 전통 관습 풍습 역사 유산 언어 민족 국제 세계 지구 기후변화 온난화 멸종 보호 보존 발전 개발 도시화 세계화 불평등 실업 고령화 저출산 공동체 지역사회 자원봉사 기부 금지 허가 벌금 처벌 감옥 재판 소송 뉴스 언론 여론 캠페인 시위 수출 무역","^(government|politic|society|social|culture|econom|environment|pollut|recycl|energy|resource|war|peace|crime|law|rule|regulation|policy|system|right|duty|freedom|equal|discriminat|election|vote|citizen|population|generation|immigra|refugee|poverty|welfare|religion|tradition|custom|history|heritage|ethnic|international|global|world|climate change|warming|protect|conserv|preserv|develop|urban|globali[sz]|inequal|unemploy|aging|community|charity|ban|permit|fine|punish|prison|trial|press|media|public opinion|campaign|protest|export|trade)"],["leisure","춤 공 붓 끈","취미 여가 휴식 운동 스포츠 축구 야구 농구 배구 테니스 탁구 골프 수영 달리기 조깅 등산 하이킹 요가 헬스 자전거 스키 스케이트 낚시 캠핑 소풍 산책 여행 관광 음악 노래 악기 피아노 기타 드럼 바이올린 춤 댄스 그림 미술 사진 영화 드라마 연극 공연 콘서트 전시 축제 파티 게임 보드게임 퍼즐 독서 소설 만화 수집 원예 요리 베이킹 뜨개질 공예 쇼핑 경기 시합 대회 우승 팀 선수 관중 응원 연습 훈련 오락 놀이 장난감 휴가 명절 기념 행사 모임 동호회 카라오케 노래방","^(hobby|leisure|rest|exercise|sport|soccer|football|baseball|basketball|volleyball|tennis|golf|swim|run|jog|hik|climb|yoga|gym|cycl|ski|skate|fish|camp|picnic|walk|travel|tour|music|song|sing|instrument|piano|guitar|drum|violin|danc|paint|draw|art|photo|movie|film|drama|play|performance|concert|exhibition|festival|party|game|puzzle|read|novel|comic|collect|garden|cook|bak|knit|craft|shop|match|competition|tournament|win|team|audience|cheer|practice|train|entertain|toy|event|gathering|club|karaoke)"]];
const DX_FC=DX_F.map(([n,ex,pre,en])=>[n,new Set(ex.split(" ").filter(Boolean)),pre.split(" ").filter(Boolean),new RegExp(en[0]==="^"? en+"(s|es|d|ed|ing)?( |$)" : "(^| )("+en+")(s|es)?( |$)","i")]);
const dxFCache=new Map();
function dxFields(w,ko){ const key=w+"|"+ko; if(dxFCache.has(key)) return dxFCache.get(key);
  const T=String(ko||"").split(",")[0].replace(/[~()\[\].·/=]/g," ").split(/\s+/).filter(Boolean), lw=dxNorm(w), out=new Set();
  for(const [n,ex,pre,en] of DX_FC){ if(T.some(t=>ex.has(t)) || T.some(t=>pre.some(p=>t.startsWith(p))) || en.test(lw)) out.add(n); }
  dxFCache.set(key,out); return out; }
function dxSameField(q,x){ const a=dxFields(q.w,q.ko); if(!a.size) return false; const b=dxFields(x.w,x.ko); for(const f of a) if(b.has(f)) return true; return false; }
function dxScore(q,x){ const a=dxNorm(q.w), b=dxNorm(x.w); let s=0;
  if(dxPos(q.w,q.ko)===dxPos(x.w,x.ko)) s+=4; if(/\s/.test(a)===/\s/.test(b)) s+=3;
  if(dxSameField(q,x)) s+=8;
  let p=0; while(p<a.length&&p<b.length&&a[p]===b[p]) p++; if(p>=3) s+=1;
  let e=0; while(e<a.length&&e<b.length&&a[a.length-1-e]===b[b.length-1-e]) e++; if(e>=3) s+=1;
  if(Math.abs(a.length-b.length)<=2) s+=1; if(a.length>4 && dxLev(a,b)<=2) s+=1; if(x.mine) s+=1;
  return s+Math.random()*1.5; }

/* 뜻이 비슷한 보기 막기: 같은 '의미 묶음'에 들어가는 단어끼리는 보기로 같이 안 나오게 */
const DX_CL=[
 ["like","좋아|관심|열광|빠져|빠지|좋아하|애호|즐기|즐겨|팬|흥미|매료|반하|미치|열정|열중|몰두","interest|into|keen|fond|crazy about|mad about|fan of|passionate|enjoy|love|hooked|obsess|addicted|appeal|attract|fascinat"],
 ["dislike","싫어|싫다|못 참|못참|질색|짜증|거슬|혐오|꺼리","hate|dislike|can't stand|cannot stand|loathe|annoy|get on my nerves|irritat|sick of|fed up"],
 ["freq","가끔|때때로|이따금|종종|자주|띄엄띄엄|했다 안 했다|매번|항상|늘|언제나|매일|하루도|보통|대개|대체로|거의","sometimes|occasionally|from time to time|now and then|now and again|on and off|every now|often|frequently|always|usually|daily|every single day|more often than not|regularly|on a daily basis|once in a blue moon|hardly ever|rarely|seldom"],
 ["soon","금방|곧|즉시|순식간|바로|당장|빨리|신속","in no time|immediately|instantly|right away|soon|quickly|in a flash|straight away"],
 ["happy","기쁜|기뻐|행복|신나|들뜬|황홀|만족","happy|delighted|thrilled|over the moon|on cloud nine|excited|pleased|satisfied|content"],
 ["sad","슬픈|우울|속상|낙담|실망","sad|depressed|down|upset|disappoint|discourag|gloomy|miserable"],
 ["worry","걱정|불안|초조|긴장|두려|무서|겁","anxious|anxiety|worried|nervous|scared|afraid|fear|frighten|tense|uneasy"],
 ["tired","피곤|지친|지치|녹초|기진|탈진|진이 빠|힘이 빠","tired|exhausted|worn out|drained|burned out|burnt out|knackered|run down"],
 ["angry","화나|화가|분노|짜증|열받","angry|mad at|furious|lose my temper|annoyed"],
 ["easy","쉬운|쉽|간단","easy|simple|piece of cake|effortless"],
 ["hard","어려운|어렵|힘든|힘겨|고생","difficult|hard|tough|challenging|struggle"],
 ["important","중요|핵심|필수","important|crucial|essential|vital|key|significant"],
 ["understand","이해|알아듣|파악|알아채|알아내","understand|get it|figure out|realis|realiz|notice|grasp|make sense"],
 ["remember","기억|떠오르|생각나|상기","remember|recall|remind|memory|come to mind|as far as I"],
 ["try","시도|해 보|해보|도전|노력|애쓰","try|attempt|have a go|give it a go|give it a shot|effort|strive"],
 ["stop","그만|멈추|중단|포기|끊","stop|quit|give up|cut down|cut back|drop out"],
 ["think","생각|여기|간주|보다|판단","think|consider|reckon|regard|find|believe|suppose"],
 ["help","돕|도와|도움|지원","help|assist|support|give a hand"],
 ["big","큰|거대|막대|엄청","huge|big|enormous|massive|giant|vast"],
 ["small","작은|조그|사소","small|tiny|little|minor"],
 ["money","돈|비싼|저렴|싼|가격|비용","expensive|pricey|cheap|cost|price|afford"],
 ["meet","만나|어울리|사귀|친해|잘 지내","get on with|get along|hang out|meet|socialis|socializ|make friends|hit it off"],
];
function dxClusters(w,ko){ const W=String(w||"").toLowerCase(), K=String(ko||""); const out=new Set();
  for(const [id,kr,en] of DX_CL){ if(new RegExp(kr).test(K) || new RegExp("\\b("+en+")").test(W)) out.add(id); } return out; }
function dxKoTokens(ko){ return new Set(String(ko||"").replace(/[~()\[\],.·/]/g," ").split(/\s+/).map(t=>t.replace(/(하다|되다|하는|한|적인|의|을|를|이|가|에|게|다)$/,"")).filter(t=>t.length>=2)); }
function dxSimilar(q,x){ const a=dxClusters(q.w,q.ko), b=dxClusters(x.w,x.ko); for(const c of a) if(b.has(c)) return true;
  const ta=dxKoTokens(q.ko), tb=dxKoTokens(x.ko); for(const t of ta) if(tb.has(t)) return true; return false; }
function dxPick(q,pool,mode,n){ // mode 1: 보기 = 뜻, mode 2: 보기 = 영어
  const lab=o=>dxNorm(mode===1?dxKoShort(o.ko):o.w); const qk=dxNorm(dxKoShort(q.ko)), qw=dxNorm(q.w);
  const cand=[...pool.map(x=>({...x,mine:true}))];
  const qPos=dxPos(q.w,q.ko), infl=w=>/(ed|ing|s)$/.test(w) && !/(ss|us|is)$/.test(w), qInfl=infl(qw), past=k=>/(았|었|였|했|랐|렸|났|갔|왔|졌|켰|쳤)다/.test(k);
  if(G && !/\s/.test(qw)) for(const [w,v] of Object.entries(G)){ if(!v||!v[1]||w.length<4||DX_SKIP.has(v[0])) continue;
    if(dxPos(w,v[1])!==qPos) continue; if(infl(w)!==qInfl) continue; if(past(v[1])!==past(q.ko||"")) continue; cand.push({w,ko:v[1]}); }
  const ok=x=>{ const xw=dxNorm(x.w), xk=dxNorm(dxKoShort(x.ko)); if(!xw||!xk||xw===qw||xk===qk) return false; if(xk.includes(qk)||qk.includes(xk)) return false; if(dxSimilar(q,x)) return false; return true; };
  let okc=cand.filter(ok); { const same=okc.filter(x=>dxSameField(q,x)); const seen=new Set(same.map(lab)); if(seen.size>=n) okc=same; }
  const scored=okc.map(x=>({x,s:dxScore(q,x)})).sort((a,b)=>b.s-a.s).slice(0,10);
  const out=[], used=new Set([mode===1?qk:qw]);
  for(const {x} of scored.sort(()=>Math.random()-.5)){ if(out.length>=n) break; const L=lab(x); if(used.has(L)) continue; used.add(L); out.push({...x, ko: mode===1? dxKoShort(x.ko) : x.ko}); }
  return out; }
/* ---------- 단어장 퀴즈: 내 단어장(선생님 단어 + 내가 담은 단어) 4지선다 ---------- */
/* 내 단어장 4지선다. 단어장만 출제하며 보기는 기기 안에서 만든다. */
const focusedVocabulary = window.BANDUP_VOCAB_CHOICES === true;
function quizGloss(ko){
  const full=String(ko||"").trim();
  const short=full.replace(/\s*\([^()]*\)\s*$/,"").split(/[,，;/·](?![^()]*\))/)[0].trim();
  if(short==="의"&&full.includes("올바름"))return "올바름";
  if(short==="(~에게) 돌리다"&&full.includes("전가하다"))return "전가하다";
  return short||full;
}
function makeVocabPicker(pool,dict){
  // 같은 상황에서 쓰이지만 의미가 다른 표현들. 각 줄의 첫 글자는 품사.
  const rows=[
    "n anxiety=불안|frustration=좌절감|guilt=죄책감|resentment=분개|despair=절망|embarrassment=당혹감",
    "a inadequate=부족한|inappropriate=부적절한|inaccurate=부정확한|inconsistent=일관성 없는|inefficient=비효율적인|inaccessible=접근하기 어려운",
    "n disposition=기질|motivation=동기|attitude=태도|preference=선호|conviction=신념|perception=인식",
    "a anxious=불안해하는|frustrated=좌절한|embarrassed=당황한|disappointed=실망한|irritated=짜증이 난|relieved=안도하는",
    "a discouraging=낙담하게 하는|distracting=집중을 방해하는|disturbing=불안하게 하는|misleading=오해를 부르는|uplifting=기분을 북돋우는|confusing=혼란을 주는",
    "a mere=~에 불과한|sole=유일한|sheer=순전한|actual=실제의|entire=전체의",
    "n struggle=애씀|setback=차질|burden=부담|sacrifice=희생|resistance=저항|ordeal=시련",
    "r emphatically=단호하게|implicitly=암묵적으로|reluctantly=마지못해|deliberately=의도적으로|repeatedly=거듭해서|explicitly=명시적으로",
    "n routine visit=정기 방문(검진)|follow-up visit=후속 진료|emergency visit=응급 진료|home visit=방문 진료|initial consultation=첫 진료",
    "n intestine=창자|stomach=위장|liver=간|pancreas=췌장|kidney=신장|esophagus=식도",
    "a treatable=치료할 수 있는|preventable=예방할 수 있는|contagious=전염되는|hereditary=유전되는|detectable=발견할 수 있는|reversible=원상 회복이 가능한",
    "r to no avail=소용없이|at all costs=무슨 수를 써서라도|by sheer luck=순전히 운으로|against all odds=온갖 역경을 딛고|with ease=수월하게",
    "v cry out=부르짖다|cry off=약속을 취소하다|speak up=의견을 밝히다|call back=다시 전화하다|cry over=슬퍼하다|speak out against=공개적으로 반대하다",
    "n unbelief=불신|disobedience=불순종|indifference=무관심|ignorance=무지|defiance=반항",
    "n future grace=앞으로 받을 은혜|divine mercy=신의 자비|eternal glory=영원한 영광|lasting peace=지속되는 평안|unconditional love=조건 없는 사랑",
    "n greatness=위대함|goodness=선함|kindness=친절함|faithfulness=신실함|holiness=거룩함|righteousness=의로움",
    "n salvation=구원|repentance=회개|forgiveness=용서|revelation=계시|resurrection=부활|temptation=유혹",
    "v neglect=소홀히 하다|reject=거절하다|postpone=연기하다|regret=후회하다|object=반대하다|suspect=의심하다",
    "n last will and testament=유언장|power of attorney=위임장|certificate of inheritance=상속 증명서|deed of gift=증여 증서|contract of sale=매매 계약서",
    "n deed=(부동산) 증서|lease=임대차 계약서|warrant=영장|affidavit=진술 선서서|receipt=영수증|permit=허가증",
    "n file drawer=서류 서랍|file folder=서류철|paper tray=서류 받침대|file divider=서류 분류판|storage box=보관 상자",
    "a forgiven=용서받은|reconciled=화해한|condemned=정죄받은|betrayed=배신당한|blessed=축복받은",
    "a almighty=전능한|omniscient=모든 것을 아는|eternal=영원한|merciful=자비로운|omnipresent=어디에나 존재하는",
    "v impute=~의 탓으로 돌리다|dispute=이의를 제기하다|refute=반박하다|accuse=고발하다|exempt=면제하다",
    "n wrath=진노|grief=비탄|contempt=경멸|regret=후회|dread=공포|envy=시기심",
    "a indwelling=내주하는|enduring=지속되는|surrounding=주위를 에워싼|transforming=변화를 일으키는|guiding=인도하는",
    "n radiance=광채|reflection=반사|refraction=굴절|transparency=투명도|shadow=그림자|contrast=대비",
    "n throne=왕좌|crown=왕관|sceptre=왕홀|reign=통치 기간|palace=궁전|dynasty=왕조",
    "a inexhaustible=무궁무진한|indispensable=없어서는 안 될|irreplaceable=대체할 수 없는|incomparable=비할 데 없는|immeasurable=측정할 수 없는|irreversible=되돌릴 수 없는",
    "v escape=벗어나다|pursue=뒤쫓다|endure=견디다|confront=맞서다|surrender=항복하다|rescue=구출하다",
    "n judgment=심판|testimony=증언|evidence=증거|allegation=혐의 제기|appeal=항소|defence=변호",
    "a sour=언짢은|gloomy=우울한|hostile=적대적인|indifferent=무관심한|suspicious=의심하는",
    "a blood-earnest=목숨 걸 만큼 진지한|half-hearted=성의가 부족한|cold-hearted=인정이 없는|strong-willed=의지가 굳은|light-hearted=마음이 가벼운",
    "v deflect=빗나가게 하다|reflect=반사하다|refract=굴절시키다|absorb=흡수하다|diffuse=분산시키다",
    "a fleeting=순식간에 지나가는|recurring=되풀이되는|lingering=오래 남는|gradual=점진적인|impending=임박한",
    "v gouge out=도려내다|carve into=새겨 넣다|peel off=껍질을 벗기다|slice up=얇게 썰다|grind down=갈아서 줄이다",
    "v lure away=꾀어 끌어내다|drive away=쫓아내다|turn away=돌려보내다|keep away=가까이 오지 못하게 하다|give away=공짜로 나눠 주다",
    "a malicious=악의적인|reckless=무모한|deceptive=기만적인|conceited=자만하는|condescending=거들먹거리는|vindictive=복수심에 찬",
    "v defrost=해동하다|refrigerate=냉장하다|dehydrate=건조시키다|reheat=다시 데우다|preheat=예열하다|freeze=얼리다",
    "n mannerism=특유의 버릇|posture=자세|expression=표정|physique=체격|accent=말투의 억양",
    "n look-alike=닮은 사람|stand-in=대역|copycat=따라 하는 사람|impostor=사칭하는 사람|onlooker=구경꾼",
    "n application=지원서|résumé=이력서|certificate=증명서|recommendation=추천|contract=계약서|questionnaire=설문지",
    "r on the daily=매일|on occasion=가끔|on the hour=매시 정각에|every other day=이틀에 한 번|once in a blue moon=아주 드물게|once a week=일주일에 한 번",
    "n occupation=직업|qualification=자격|promotion=승진|vacancy=공석|recruitment=채용|resignation=사직",
    "a singular=단수의|plural=복수의|possessive=소유격의|comparative=비교급의|passive=수동태의|countable=셀 수 있는",
    "a burned out=완전히 지친|stressed out=스트레스에 시달리는|fed up=진저리가 난|left out=소외된|locked in=완전히 집중한|worked up=흥분한",
    "v cross-check=교차 확인하다|double-count=중복 계산하다|cross-examine=반대 심문하다|cross out=줄을 그어 지우다|proofread=교정하다",
    "v prioritize=우선순위를 정하다|categorize=범주별로 분류하다|delegate=업무를 위임하다|coordinate=일정을 조율하다|allocate=할당하다|schedule=일정을 잡다",
    "v blow someone away=깜짝 놀라게 하다|let someone down=실망시키다|cheer someone up=기운을 북돋우다|wear someone out=녹초로 만들다|calm someone down=진정시키다",
    "v tell on=고자질하다|tell off=꾸짖다|tell apart=구별하다|count on=의지하다|pick on=괴롭히다",
    "a prosperous=번영한|impecunious=무일푼의|profitable=수익성이 있는|insolvent=지급 불능인|frugal=검소한|indebted=빚을 진",
    "v stub one's toe=발가락을 찧다|sprain one's ankle=발목을 삐다|scrape one's knee=무릎이 까지다|bump one's head=머리를 부딪히다|bruise one's shin=정강이에 멍이 들다",
    "v test the waters=반응을 떠보다|break the ice=어색함을 깨다|take the plunge=과감히 뛰어들다|play it safe=안전한 길을 택하다|weigh the options=선택지를 저울질하다|take the lead=주도권을 잡다",
    "v be accustomed to=~에 익숙하다|be committed to=~에 전념하다|be opposed to=~에 반대하다|be prone to=~하는 경향이 있다|be entitled to=~할 자격이 있다|be exposed to=~에 노출되다",
    "a goated=최고인|overrated=과대평가된|underrated=과소평가된|overhyped=과장 홍보된|trending=유행하는",
    "n vessel=그릇|lid=뚜껑|handle=손잡이|rim=가장자리|spout=주둥이",
    "r less and less=점점 덜|more and more=점점 더|more or less=대략|no less than=무려|at the very least=적어도",
    "p despite=~에도 불구하고|due to=~ 때문에|instead of=~ 대신에|regardless of=~와 관계없이|apart from=~을 제외하고|prior to=~에 앞서",
    "v link back to=~로 다시 연결하다|trace back to=~까지 거슬러 추적하다|refer back to=~을 다시 참조하다|fall back on=~에 의지하다|cut back on=~을 줄이다",
    "a muddled=뒤죽박죽인|misguided=잘못 판단한|biased=편향된|incomplete=불완전한|exaggerated=과장된",
    "v improvise=즉흥으로 하다|rehearse=예행연습을 하다|compose=작곡하다|revise=수정하다|recite=암송하다",
    "n improvisation=즉흥|rehearsal=예행연습|interpretation=해석|adaptation=각색|composition=작곡",
    "v enhance=향상시키다|maintain=유지하다|undermine=약화시키다|measure=측정하다|restrict=제한하다|restore=복원하다",
    "v act up=말썽 부리다|act as=~의 역할을 하다|act on=~에 따라 행동하다|play along=장단을 맞추다|show off=과시하다",
    "n stuffy nose=막힌 코|runny nose=콧물|sore throat=인후통|dry cough=마른기침|watery eyes=눈물 고임|high fever=고열",
    "v be for real=장난치지 마|get real=현실을 직시해|take it easy=진정해|keep it down=목소리를 낮춰|hang in there=조금만 버텨",
    "v hurt one's pride=자존심을 상하게 하다|swallow one's pride=자존심을 굽히다|lose one's temper=화를 터뜨리다|keep one's word=약속을 지키다|change one's mind=마음을 바꾸다",
    "v annihilate=전멸시키다|assimilate=동화시키다|intimidate=겁을 주다|isolate=고립시키다|dominate=지배하다|retaliate=보복하다",
    "n complement=보완물|compliment=칭찬|component=구성 요소|substitute=대체물|counterpart=대응물|comparison=비교",
    "n geek=덕후|novice=초보자|prodigy=신동|slacker=게으름뱅이|critic=비평가",
    "n nerd=공부벌레|dropout=중도 탈락자|bully=남을 괴롭히는 사람|rebel=반항아|loner=혼자 지내는 사람",
    "n dork=괴짜|braggart=허풍쟁이|coward=겁쟁이|snob=속물|gossip=수다쟁이",
    "v stem from=~에서 비롯되다|lead to=~로 이어지다|depend on=~에 달려 있다|contribute to=~에 기여하다|differ from=~와 다르다|consist of=~로 구성되다",
    "v be satisfied with=~에 만족하다|be concerned with=~에 관여하다|be familiar with=~에 익숙하다|be faced with=~에 직면하다|be associated with=~와 연관되다",
    "v end up=결국 ~하게 되다|give up=포기하다|keep up=속도를 맞추다|set up=설립하다|take up=새로 시작하다|put up=게시하다",
    "v go out with=~와 놀러 나가다|get along with=~와 잘 지내다|fall out with=~와 사이가 틀어지다|catch up with=~와 밀린 이야기를 나누다|make up with=~와 화해하다",
    "v hit A against B=A를 B에 부딪히다|lean A against B=A를 B에 기대다|pull A away from B=A를 B에서 떼어 내다|push A towards B=A를 B 쪽으로 밀다|wrap A around B=A로 B를 감싸다",
    "n the chances of=~할 가능성|the risks of=~할 위험|the consequences of=~의 결과|the benefits of=~의 이점|the causes of=~의 원인",
    "v sneeze=재채기하다|cough=기침하다|sniff=코를 훌쩍이다|yawn=하품하다|wheeze=쌕쌕거리다|hiccup=딸꾹질하다",
    "v make a plan=계획을 세우다|make a decision=결정을 내리다|make a prediction=예측하다|make an attempt=시도하다|make a commitment=약속하다|make a request=요청하다",
    "n Heavenly Father=하나님 아버지|Holy Spirit=성령|Guardian Angel=수호천사|Good Shepherd=선한 목자|Promised Land=약속의 땅",
    "r the other day=며칠 전에|the following day=그다음 날|the day before=그 전날|the next morning=다음 날 아침에|the day after tomorrow=모레",
    "r in no time=금방|in good time=여유 있게 미리|in the meantime=그동안에|from time to time=때때로|at the last minute=마지막 순간에|in due course=때가 되면",
    "v forfeit=권리나 자격을 잃다|retain=보유하다|waive=자발적으로 포기하다|transfer=양도하다|revoke=취소하다",
    "v reinstate=원래 자리로 복귀시키다|reassign=다른 직무로 옮기다|dismiss=해고하다|suspend=정직시키다|promote=승진시키다|demote=강등시키다",
    "a resilient=회복력 있는|vulnerable=취약한|persistent=끈기 있는|resistant=저항력이 있는|flexible=유연한|fragile=쉽게 부서지는",
    "a meticulous=꼼꼼한|cautious=조심스러운|decisive=결단력 있는|careless=부주의한|ambitious=야심 있는|curious=호기심 많은",
    "a ubiquitous=어디에서나 볼 수 있는|scarce=부족한|abundant=풍부한|exclusive=독점적인|diverse=다양한|rare=희귀한",
    "a ambiguous=여러 해석이 가능한|arbitrary=자의적인|implicit=암묵적인|explicit=명시적인|contradictory=모순되는|precise=정확한",
    "a inevitable=불가피한|predictable=예측 가능한|unlikely=가능성이 낮은|possible=가능한|optional=선택적인|unprecedented=전례 없는",
    "a plausible=그럴듯한|reliable=신뢰할 수 있는|relevant=관련 있는|conclusive=결정적인|controversial=논란이 되는|objective=객관적인",
    "a substantial=상당한|marginal=미미한|moderate=중간 정도의|constant=일정한|noticeable=눈에 띄는|proportional=비례하는",
    "a efficient=효율적인|effective=효과적인|feasible=실현 가능한|economical=경제적인|sustainable=지속 가능한|profitable=수익성이 있는",
    "a essential=필수적인|beneficial=유익한|detrimental=해로운|significant=중요한|urgent=긴급한|sufficient=충분한",
    "a temporary=일시적인|permanent=영구적인|frequent=빈번한|immediate=즉각적인|consecutive=연속적인|simultaneous=동시의",
    "a reluctant=꺼리는|willing=기꺼이 하는|eager=열망하는|indecisive=우유부단한|determined=결심이 확고한",
    "a adverse=불리한|diverse=다양한|averse=꺼리는|severe=심각한|reverse=반대의",
    "a considerable=상당한|considerate=사려 깊은|comparable=비교할 수 있는|compatible=양립할 수 있는|comprehensive=포괄적인",
    "v mitigate=완화하다|aggravate=악화시키다|prevent=예방하다|eliminate=제거하다|tolerate=감내하다|compensate=보상하다",
    "v increase=증가하다|decrease=감소하다|fluctuate=변동하다|stabilize=안정되다|peak=정점에 이르다|plateau=정체되다",
    "v expand=확장하다|reduce=줄이다|divide=나누다|combine=결합하다|distribute=분배하다|replace=대체하다",
    "v infer=추론하다|imply=암시하다|predict=예측하다|assume=가정하다|verify=검증하다|demonstrate=입증하다",
    "v analyze=분석하다|summarize=요약하다|compare=비교하다|classify=분류하다|evaluate=평가하다|interpret=해석하다",
    "v adapt=적응하다|adopt=채택하다|accept=받아들이다|abandon=버리다|apply=적용하다",
    "v affect=영향을 미치다|reflect=반영하다|detect=감지하다|select=선택하다|protect=보호하다|infect=감염시키다",
    "v acquire=습득하다|require=필요로 하다|inquire=문의하다|inspire=영감을 주다|expire=만료되다",
    "v imply=암시하다|emphasize=강조하다|acknowledge=인정하다|deny=부인하다|explain=설명하다|justify=정당화하다",
    "v implement=실행하다|propose=제안하다|amend=수정하다|enforce=강제 집행하다|abolish=폐지하다|approve=승인하다",
    "v preserve=보존하다|reserve=예약하다|observe=관찰하다|deserve=받을 자격이 있다|serve=제공하다",
    "v accumulate=축적하다|consume=소비하다|generate=생성하다|conserve=아껴 쓰다|deplete=고갈시키다",
    "v encourage=격려하다|persuade=설득하다|discourage=의욕을 꺾다|advise=조언하다|warn=경고하다|compel=강요하다",
    "v borrow=빌리다|lend=빌려주다|repay=상환하다|invest=투자하다|withdraw=인출하다|deposit=예금하다",
    "v remember=기억하다|remind=상기시키다|forget=잊다|recognize=알아보다|memorize=암기하다",
    "v look after=돌보다|look for=찾다|look into=조사하다|look down on=얕보다|look back=회상하다|look ahead=앞을 내다보다",
    "v put off=미루다|put on=입다|put out=불을 끄다|put away=치우다|put down=내려놓다|put aside=따로 모아 두다",
    "v take off=이륙하다|take over=인수하다|take after=닮다|take in=흡수하다|take apart=분해하다|take back=철회하다",
    "v give up=포기하다|give in=마지못해 따르다|give back=돌려주다|give out=나누어 주다|give off=내뿜다",
    "v turn down=거절하다|turn up=나타나다|turn into=~로 변하다|turn to=~에 의지하다|turn over=뒤집다",
    "v come up with=생각해 내다|put up with=참다|keep up with=보조를 맞추다|do away with=없애다|go along with=동의하다",
    "v run out of=~을 다 써 버리다|get out of=~을 피하다|make use of=~을 활용하다|get rid of=~을 없애다|take care of=~을 돌보다",
    "v cope with=~에 대처하다|comply with=~을 준수하다|interfere with=~을 방해하다|coincide with=~와 동시에 일어나다|collaborate with=~와 협력하다",
    "v result in=~을 초래하다|result from=~에서 기인하다|focus on=~에 집중하다|rely on=~에 의존하다|account for=~을 설명하다",
    "v carry out=수행하다|figure out=알아내다|rule out=배제하다|point out=지적하다|bring out=끌어내다|sort out=정리하다",
    "v break down=고장 나다|break out=발생하다|break up=헤어지다|break in=침입하다|break through=돌파하다",
    "v make ends meet=겨우 생계를 유지하다|cut corners=절차를 생략하다|tighten one's belt=허리띠를 졸라매다|break the bank=큰돈을 쓰다|foot the bill=비용을 부담하다",
    "v hit the books=열심히 공부하다|learn the ropes=일의 요령을 익히다|call it a day=오늘 일을 마치다|go the extra mile=한층 더 노력하다|burn the midnight oil=밤늦게까지 일하다",
    "n effect=효과|cause=원인|correlation=상관관계|factor=요인|mechanism=작용 원리|process=과정",
    "n hypothesis=가설|theory=이론|conclusion=결론|observation=관찰|experiment=실험|assumption=전제",
    "n research=연구|survey=설문 조사|analysis=분석|assessment=평가|comparison=비교|interpretation=해석",
    "n proportion=비율|average=평균|majority=과반수|frequency=빈도|quantity=수량|density=밀도",
    "n growth=성장|decline=감소|fluctuation=변동|stability=안정|recovery=회복|peak=정점",
    "n advantage=이점|drawback=단점|alternative=대안|priority=우선순위|obstacle=장애물|opportunity=기회",
    "n policy=정책|strategy=전략|regulation=규정|legislation=입법|reform=개혁|procedure=절차",
    "n access=접근|excess=초과|success=성공|progress=진전|process=과정",
    "n principle=원칙|principal=교장|priority=우선순위|privilege=특권|practice=관행",
    "n revenue=수입|profit=이익|expenditure=지출|budget=예산|debt=부채|investment=투자",
    "n inflation=물가 상승|recession=경기 침체|unemployment=실업|productivity=생산성|consumption=소비|competition=경쟁",
    "n tuition=수업료|scholarship=장학금|curriculum=교육 과정|assignment=과제|degree=학위|enrollment=등록",
    "n pollution=오염|emission=배출|extinction=멸종|erosion=침식|deforestation=삼림 벌채|conservation=보전",
    "n species=종|habitat=서식지|ecosystem=생태계|population=개체군|predator=포식자|prey=먹잇감",
    "n symptom=증상|diagnosis=진단|treatment=치료|prevention=예방|infection=감염|immunity=면역",
    "n apple=사과|pear=배|peach=복숭아|plum=자두|grape=포도|cherry=체리|orange=오렌지",
    "n water=물|steam=수증기|ice=얼음|mist=안개|dew=이슬|frost=서리",
    "r frequently=자주|occasionally=가끔|rarely=드물게|usually=보통|always=항상|never=결코 ~않다",
    "r gradually=점차적으로|rapidly=급속히|slightly=약간|significantly=상당히|steadily=꾸준히|temporarily=일시적으로",
    "r nevertheless=그럼에도 불구하고|therefore=그러므로|moreover=게다가|otherwise=그렇지 않으면|meanwhile=그동안에|similarly=마찬가지로",
    "p although=비록 ~이지만|unless=~하지 않는 한|because=~이기 때문에|whereas=~인 반면에|until=~할 때까지|provided that=~라는 조건으로",
    "a stationary=움직이지 않는|mobile=이동 가능한|rotating=회전하는|adjustable=조절할 수 있는|portable=휴대할 수 있는",
    "a diligent=근면한|creative=창의적인|punctual=시간을 잘 지키는|ambitious=야심 있는|independent=독립적인|obedient=순종적인",
    "a pragmatic=실용적인|idealistic=이상주의적인|theoretical=이론적인|intuitive=직관적인|systematic=체계적인|analytical=분석적인",
    "a elaborate=정교한|abstract=추상적인|superficial=피상적인|concrete=구체적인|simplistic=지나치게 단순한|conventional=관습적인",
    "a benevolent=자비로운|humble=겸손한|grateful=감사하는|sincere=진실한|selfish=이기적인|arrogant=거만한",
    "a sensible=분별 있는|sensitive=민감한|sociable=사교적인|optimistic=낙관적인|impulsive=충동적인|sentimental=감상적인",
    "a delicate=섬세한|durable=내구성이 강한|rigid=단단한|transparent=투명한|smooth=매끄러운",
    "a exhausted=지친|depressed=우울한|ashamed=부끄러운|overwhelmed=압도된|confused=혼란스러운|excited=신이 난",
    "a under the weather=몸이 안 좋은|out of breath=숨이 찬|on edge=긴장한|in good shape=건강한|over the moon=매우 기쁜",
    "a accurate=정확한|consistent=일관된|approximate=대략적인|detailed=상세한|representative=대표적인|biased=편향된",
    "a crucial=결정적으로 중요한|optional=선택적인|urgent=긴급한|trivial=사소한|complex=복잡한",
    "n cat=고양이|dog=개|rabbit=토끼|hamster=햄스터|parrot=앵무새|turtle=거북이",
    "n colour=색깔|brightness=밝기|saturation=채도|contrast=대비|texture=질감|pattern=무늬",
    "n sustainability=지속 가능성|biodiversity=생물 다양성|renewability=재생 가능성|efficiency=효율성|resilience=회복력|adaptability=적응력",
    "n perseverance=인내심|ambition=야망|confidence=자신감|curiosity=호기심|creativity=창의력|independence=독립심",
    "n increase in=~의 증가|decline in=~의 감소|change in=~의 변화|difference in=~의 차이|improvement in=~의 개선",
    "n a piece of cake=식은 죽 먹기|a tough nut to crack=풀기 어려운 문제|a blessing in disguise=전화위복|a waste of time=시간 낭비|a close call=아슬아슬한 상황",
    "n emission=배출|absorption=흡수|evaporation=증발|condensation=응결|radiation=복사",
    "n infrastructure=기반 시설|transportation=교통|urbanization=도시화|architecture=건축|construction=건설|housing=주거",
    "n solution=해결책|issue=쟁점|approach=접근 방식|purpose=목적|outcome=결과|limitation=한계",
    "n benefit=이익|risk=위험|loss=손실|reward=보상|expense=비용|incentive=장려책",
    "n responsibility=책임|authority=권한|freedom=자유|equality=평등|justice=정의|independence=독립",
    "n innovation=혁신|invention=발명|discovery=발견|development=개발|imitation=모방|automation=자동화",
    "n capacity=수용 능력|demand=수요|supply=공급|shortage=부족|surplus=잉여|resource=자원",
    "v obtain=얻다|retain=유지하다|regain=되찾다|donate=기부하다|exchange=교환하다|distribute=배분하다",
    "v establish=설립하다|expand=확장하다|merge=합병하다|operate=운영하다|dissolve=해산하다|reorganize=개편하다",
    "v facilitate=촉진하다|complicate=복잡하게 만들다|regulate=규제하다|obstruct=가로막다|initiate=개시하다|monitor=관찰하다",
    "v comply=준수하다|defy=거역하다|permit=허용하다|prohibit=금지하다|violate=위반하다|impose=부과하다",
    "v rise=오르다|fall=떨어지다|stabilize=안정되다|fluctuate=변동하다|recover=회복하다|peak=정점에 이르다",
    "v alleviate=경감하다|exacerbate=악화시키다|address=문제를 다루다|prevent=예방하다|eliminate=제거하다|ignore=무시하다",
    "v assess=평가하다|estimate=추정하다|calculate=계산하다|monitor=관찰하다|record=기록하다|classify=분류하다",
    "v concentrate=집중하다|distract=주의를 분산시키다|comprehend=이해하다|recall=기억해 내다|anticipate=예상하다",
    "v respond=응답하다|request=요청하다|inform=알리다|describe=묘사하다|argue=주장하다|question=의문을 제기하다",
    "v cope=대처하다|resist=저항하다|avoid=피하다|overcome=극복하다|prepare=준비하다|survive=살아남다",
    "v look forward to=~하기를 고대하다|look back on=~을 회상하다|look up to=~을 존경하다|look out for=~을 주의하다|look down on=~을 얕보다",
    "v take for granted=당연하게 여기다|take into account=고려하다|take advantage of=이용하다|take responsibility for=책임지다|take pride in=자랑스럽게 여기다",
    "v get over=극복하다|get by=그럭저럭 살아가다|get away=벗어나다|get together=모이다|get ahead=앞서 나가다",
    "v keep in touch=연락을 유지하다|lose touch=연락이 끊기다|stay on track=계획대로 진행하다|keep a promise=약속을 지키다|keep an eye on=주의 깊게 지켜보다",
    "v bring up=화제를 꺼내다|bring about=초래하다|bring back=되가져오다|bring in=도입하다|bring down=낮추다",
    "r on the other hand=반면에|as a result=그 결과|in addition=게다가|in other words=다시 말해서|for instance=예를 들어|in particular=특히",
    "r in contrast=대조적으로|in fact=사실은|in general=일반적으로|in conclusion=결론적으로|in advance=미리|in practice=실제로",
    "n color=색|brightness=밝기|saturation=채도|contrast=대비|texture=질감|pattern=무늬"
  ];
  // 철자 혼동 쌍은 영어 고르기에서만 사용한다.
  const pairs=[
    "accept except expect",
    "access excess assess",
    "adapt adopt adept",
    "affect effect infect",
    "advice advise devise",
    "allude elude",
    "allusion illusion",
    "alter altar",
    "angel angle",
    "anticipate participate",
    "anxious envious",
    "appraise apprise",
    "assent ascent accent",
    "attitude altitude aptitude",
    "bare bear",
    "breath breathe",
    "brake break",
    "casual causal",
    "cite site sight",
    "climate climax",
    "coarse course",
    "collaborate corroborate",
    "collective corrective",
    "collision collusion",
    "complement compliment component",
    "complementary complimentary",
    "comprehensive comprehensible",
    "conscious conscience",
    "consent content contest",
    "considerable considerate",
    "conviction convention",
    "council counsel",
    "credible credulous",
    "current currency",
    "custom costume",
    "dairy diary",
    "decease disease decrease",
    "defect deflect detect",
    "defrost deforest",
    "desert dessert",
    "device devise",
    "discreet discrete",
    "disposition deposition",
    "distinct extinct",
    "drought draught",
    "economic economical",
    "eligible illegible",
    "emigrate immigrate",
    "eminent imminent",
    "empathy sympathy",
    "emphatically empathetically",
    "enforce reinforce",
    "enhance entrance",
    "ensure ensue",
    "evidence eminence",
    "expand expend",
    "explicit implicit",
    "export import",
    "extend extent",
    "farther father",
    "fiction friction",
    "fleeing fleeting",
    "formally formerly",
    "formulate simulate",
    "historic historical",
    "human humane",
    "imply apply",
    "impute input",
    "improvise improve",
    "inadequate inaccurate",
    "inevitable invaluable",
    "intense intensive",
    "intention attention",
    "later latter",
    "lay lie",
    "loose lose",
    "medal metal",
    "medication meditation",
    "moral morale",
    "neglect reflect",
    "occupation operation",
    "opponent component",
    "persecute prosecute",
    "perspective prospective",
    "plain plane",
    "precede proceed",
    "prescribe proscribe",
    "price prize",
    "principal principle",
    "privacy piracy",
    "propose purpose",
    "prosperous preposterous",
    "quiet quite",
    "raise rise",
    "receipt recipe",
    "reinstate restate",
    "resilient resistant",
    "respectable respectful respective",
    "retain regain",
    "reveal repeal",
    "role roll",
    "salvation starvation",
    "sensible sensitive",
    "severe sincere",
    "singular similar",
    "sneeze squeeze",
    "stationary stationery",
    "statue statute status",
    "substantial substitute",
    "suit suite",
    "than then",
    "thorough through though",
    "throne thorn",
    "vessel vassal",
    "weather whether",
    "wrath wreath",
    "achieve archive",
    "acquire require inquire",
    "adequate inadequate",
    "attain retain",
    "assume assure",
    "awareness wariness",
    "adaptation adoption",
    "alleviate aggravate",
    "appliance compliance",
    "argument agreement",
    "available valuable",
    "classification clarification",
    "commitment committee",
    "compete complete",
    "comply imply",
    "conform confirm",
    "consume resume",
    "diligent delicate",
    "equality quality",
    "efficient effective",
    "elicit illicit",
    "environment entertainment",
    "exception exemption",
    "exhausted excited",
    "further future",
    "feasible flexible",
    "adverse averse",
    "indicate dedicate",
    "intensive extensive",
    "integrate imitate",
    "interpret interrupt",
    "involve evolve",
    "maintain contain",
    "mitigate migrate",
    "manner manor",
    "merit remit",
    "obtain retain",
    "oppose propose",
    "perceive receive",
    "permanent prominent",
    "policy police",
    "predict protect",
    "preserve reserve deserve",
    "prevent present",
    "priority property",
    "provide prove",
    "reduce produce",
    "resource recourse",
    "resource source",
    "restrict district",
    "scarce scare",
    "select collect",
    "sequence consequence",
    "specific scientific",
    "significant sufficient",
    "solution pollution",
    "stable staple",
    "sufficient efficient",
    "temporary contemporary",
    "treatment treaty",
    "visible viable"
  ];
  const english=s=>dxNorm(s).replace(/[’‘]/g,"'").replace(/[.!?]+$/,"").replace(/[-‐‑–]/g," ");
  const korean=s=>dxNorm(s).replace(/\([^)]*\)|\[[^\]]*\]|[\s~…·.!?]/g,"");
  const label=s=>korean(quizGloss(s));
  const meanings=s=>String(s||"").replace(/\([^)]*\)/g,"").split(/[,，;·/]/).map(korean).filter(Boolean);
  const shared=(a,b)=>a.some(k=>b.includes(k));
  const add=(map,k,v)=>{ if(!k)return; if(!map.has(k)) map.set(k,[]); map.get(k).push(v); };
  const groups=[];
  const byWord=new Map(), byMeaning=new Map(), traps=new Map(), bank=new Map(), saved=new Set();
  const remember=(w,ko,pos="")=>{
    const en=english(w), key=label(ko);
    if(!en||!key) return;
    const item={w,ko,en,key,pos};
    if(!bank.has(en)) bank.set(en,item);
    return item;
  };
  for(const o of pool){ saved.add(english(o.w)); remember(o.w,o.ko); }
  rows.forEach(row=>{
    const members=row.slice(2).split("|").map(pair=>remember(...pair.split("="),row[0]));
    groups.push(members);
    for(const item of members){ add(byWord,item.en,members); add(byMeaning,item.key,members); }
  });
  for(const row of pairs){
    const words=row.split(" ");
    for(const en of words) for(const w of words) if(en!==w) add(traps,en,w);
  }
  // 원형·영미 표기·띄어쓰기 차이와 자주 쓰이는 동의 표현은 오답에서 제외한다.
  const aliases=new Map();
  for(const group of [
    "obtain|attain|acquire|get|gain","stationary|still|motionless|fixed","find out|figure out|discover",
    "alleviate|mitigate|ease|relieve|lessen|reduce|decrease|diminish","increase|rise|grow|go up|climb",
    "decrease|decline|shrink|fall|drop|go down|reduce","give up|quit|abandon|surrender|give in",
    "stem from|arise from|result from|originate from|come from|derive from",
    "bring about|result in|lead to|cause","look after|take care of|care for",
    "be accustomed to|be used to|be familiar with","take off|remove","establish|found|set up|start","rise|arise|stand up|get up","put off|delay|postpone",
    "look into|investigate|examine","look for|seek|search for","turn down|reject|refuse|decline",
    "affect|influence|impact","essential|necessary|vital|crucial|important|indispensable|significant",
    "brief|temporary|ephemeral|transient|fleeting","anxiety|worry|concern|unease|fear",
    "anxious|nervous|worried|uneasy|afraid","happy|glad|delighted|joyful|pleased",
    "benefit|advantage|merit","disadvantage|drawback|downside","evidence|proof",
    "complement|supplement","geek|nerd|dork","occupation|job|profession|career",
    "tired|exhausted|drained|worn out|burned out|burnt out","improve|boost|enhance|strengthen",
    "in no time|right away|immediately|instantly","often|regularly|frequently",
    "rarely|seldom|hardly ever|once in a blue moon","occasionally|sometimes|on occasion|from time to time"
  ]) for(const w of group.split("|")) add(aliases,w,group);
  const base=en=>english(IRREG[en]?.[0]||en).replace(/([a-z]{3,})ies$/,"$1y").replace(/([a-z]{3,}[^siu])s$/,"$1");
  const forms=en=>[en,base(en),en.replace(/(?:ing|ed)$/,""),en.replace(/(?:ing|ed)$/,"e")];
  function posOf(o){
    if(o.pos) return o.pos;
    const k=o.key, g=G[o.en]?.[0]||"";
    if(/다$/.test(k)) return "v";
    if(/(으로|하게|하게끔|하게도|없이|로써|로서|히|씩|롭게|스레)$/.test(k))return "r";
    if(g==="명사"||/(ness|ment|tion|ity|ism|ship|ance|ence)$/.test(o.en))return "n";
    if(k.length>1&&/(한|된|은|운|진|난|픈|른|할|낼|긴|란|는|던|적인|뿐인|중인|같은|능력있는)$/.test(k))return "a";
    if(/(접속사|전치사)/.test(g)||/^~.*(에|에서|지만|동안|에도|까지)$/.test(quizGloss(o.ko))) return "p";
    if(/부사/.test(g)||/ly$/.test(o.en)&&!/(family|supply|apply|friendly|likely|lovely)$/.test(o.en)) return "r";
    if(/^형용사/.test(g)||/(able|ible|ous|ful|less|ive|ical|ant|ent)$/.test(o.en)&&!/(ment|plant|event|student|parent|client|agent|element|present|resident|accident|accountant|relative|alternative|incentive|representative)$/.test(o.en))return "a";
    if(/(에서|에게|으로|에|게|로)$/.test(k)&&k.length>=3&&/\s/.test(o.en))return "r";
    return "n";
  }
  const root=k=>k.replace(/(시키다|해지다|하다|되다|하는|되는|적인|스럽다|하기|한|된|을|를|다)$/,"");
  const shape=o=>o.en.split(" ").length;
  const posForm=o=>/(았|었|였|했|랐|렸|났|갔|왔|졌|켰|쳤|줬|봤|췄|됐)다$/.test(o.key)?"past":
    /ing$/.test(o.en)?"ing":/ed$/.test(o.en)?"ed":/들$/.test(o.key)?"plural":"base";
  const topics=[
    /식물|씨앗|작물|관목|나무|잎사귀|열매|뿌리|토양|경작|재배|농업|농사|가축/,
    /기술|발명|혁신|개발|디지털|장치|기기|시스템|전자|자동화|통신|통합|인터넷|물리적|소프트웨어|장비/,
    /대학|교육|학생|학습|시험|과제|평가|장학|졸업|교수|학위|수업|강의|공부|자격|능력|학문|학술/,
    /일정|동시|동일|유사|같은|다른|반대|비슷|일치|차이|달라|대조|비교|유일|독특|단독/,
    /정보|내용|문서|자료|데이터|수치|숫자|계산|비율|추정|통계|조사|측정|비중|평균|분석|정도|분포/,
    /이용|사용|활용|적용|실행|실천|운영|확립|설립|대체|공급|제공|배포|배분|제작|획득|얻다|제출|생산/,
    /사회|정치|공동체|인구|도시|건설|건축|시설|교통|도로|건물|주택|지역|국가|나라|문화|전통|역사|민족/,
    /목표|야망|자신감|꿈|동기|태도|감각|인내|호기심|열정|근면|성실|꾸준|신중|꼼꼼|성격|집중|노력|의지|도전|결심|태도/,
    /그러나|따라서|반면|그런데|그래서|결국|예를들|불구|게다가|한편|실제로|말해서|대조|결론|추가로/,
    /효율|비효|생산적|실용|유용|효과적|방식|방법|절차|단계|과정|전략|기법|기술적|가능성/,
    /사과$|포도|과일|딸기|파인애플|채소|과일|복숭아|오렌지|자두|레몬|과즙|망고/,
    /지적|제시|표시|가리키다|분류|정리|포함|구분|나누|결합|구성|분리|통합|혼합|묶다/,
    /기본|필수|근본|주요|주된|부분|전체|완전|최종|결정적|핵심|중요|특정|위주/,
    /경향|취향|특징|특성|방향|방식|유형|선택|습관|단점|장점|결점|이점|다양성|취약|장애물/,
    /완화|악화|경감|줄이|감소|약화|억제|예방|방지|제거|해소|해결|덜어|부작용|위험|피해/,
    /증가|감소|상승|하락|늘어|늘리|줄어|감축|확대|하강|안정|변화|변동|급등|급락|전환|성장|추세|확장|축소/,
    /오염|기후|지구|온난|자연|보호|환경|생태|지속가능|자원(?!봉사)|배출|탄소|에너지|재활용|생물|동물|멸종|보존|보전/,
    /이익|수익|수입|수출|비용|물가|지출|가격|저축|투자|경제|예산|세금|재정|임금|금융|소비|대출|거래|지불|부채/,
    /확실|명확|정확|정밀|구체적|모호|불분명|분명|뚜렷|애매|확인|추상|객관|주관|논리|타당|근거|증명|증거|입증|가설/,
    /판단|생각|분석|예상|예측|상상|믿다|추측|추론|이해|인지|기억|추정|가정|결론|평가|연구|검토|비교|해석|조사|관찰|검증/,
    /발생|기인|영향|유발|결과|야기|초래|이어지|원인|기여|효과|요인|비롯|상관|관계/,
    /성격|성향|태도|친절|친근|관대|이기적|침착|성실|사교|겸손|정직|인내|엄격|대담|신중|적극|자신감|열정|꼼꼼|배려/,
    /감정|고통|싫어|행복|슬픔|분노|두려|우울|실망|불안|기쁨|기대|당황|긴장|들뜬|초조|괴로|지친|좌절|짜증|두근|분개|걱정|후회|만족/,
    /의무|금지|허용|제한|필수|중요|핵심|필요|선택|강요|통제|규제|권리|자유|법률|정책|법적|제도|법안/,
    /지속(?!가능)|일시|영원|기간|오랫|잠깐|순간|매일|마침내|갑자기|우연히|천천히|빠르|자주|가끔|서서히|점차|한동안|나중|갑작|드물|항상|시간|즉시/,
    /부족|충분|풍부|많은|드문|희귀|적은|상당|수많|다양|과도|흔한|널리|빈번|보편|고갈|수량|이상|최소|최대|규모/,
    /대응(?!물)|대처|견디|참다|버티|저항|회복|극복|끈기|적응|감당|관리|다루|처리|인내|대비|준비/,
    /찬성|동의|거부|거절|제안|반대|지지|반박|요구|주장|강조|인정|언급|설명|설득|비난|비판|조언|논의|요청|전달|요약|의견|논쟁|암시|표현/,
    /신체|통증|감염|염증|기침|콧물|두통|증상|질병|치료|질환|환자|병원|건강|의료|통증|약물|수술|진단|검사|질환|진료/,
    /개선|강화|발전|달성|발달|촉진|성공|성취|장려|기여|높이다|향상|지원|유지|실패|방해|돕다|막다/,
    /직업|직장|근무|직무|고용|노동|사업|산업|업무|임무|계약|지원서|이력서|승진|관리자|상사|조직|계획|경영|회사|전략|배정/,
    /구원|회개|죄악|영광|은혜|예배|기도|하나님|거룩|믿음|긍휼|진노|용서|자비|신앙|영혼/
  ];
  let expanded=false;
  function expand(){
    if(expanded)return;
    for(const [w,entry] of Object.entries(dict||{})) if(entry?.ko)remember(w,entry.ko);
    for(const [w,entry] of Object.entries(G)) if(entry?.[1]&&!DX_SKIP.has(entry[0])&&!/숫자|수사|고유명사|줄임말|축약/.test(entry[0]))remember(w,entry[1]);
    for(const [en,ko] of IDIOMS)remember(en,ko);
    expanded=true;
  }
  function fields(o){
    if(!o.fields){
      o.fields=[...dxFields(o.w,quizGloss(o.ko))].filter(t=>t!=="animal"||!/^종(류|말|일|교|합|목)/.test(o.key));
      topics.forEach((re,i)=>{if(re.test(o.key))o.fields.push(i);});
    }
    return o.fields;
  }
  function pick(q,mode){
    const en=english(q.w), key=label(q.ko), target={en,key,w:q.w,ko:q.ko};
    const pos=posOf(target), count=shape(target), form=posForm(target);
    const banned=new Set([...forms(en),english(q.base)]);
    const senses=meanings(q.ko), forbidden=new Set(senses.map(root).filter(Boolean));
    const known=new Set([...senses,key]), seenEn=new Set([en]), selected=[];
    const put=o=>{
      if(!o||selected.length>=3||seenEn.has(o.en)||banned.has(o.en)||vqSame(q.w,o.w)) return;
      if(shared(aliases.get(en)||[],aliases.get(o.en)||[]))return;
      if(o.key){
        if(known.has(o.key)||forbidden.has(root(o.key))||shared(senses,meanings(o.ko)))return;
        if(senses.some(k=>k.length>1&&o.key.length>1&&(k.includes(o.key)||o.key.includes(k))))return;
        known.add(o.key);
      }
      if(mode===2&&saved.has(o.en)&&shared(senses,meanings(bank.get(o.en).ko)))return;
      if(selected.some(t=>vqSame(t.w,o.w)))return;
      seenEn.add(o.en); selected.push(o);
    };
    // 같은 철자에 직접 입력한 다른 뜻이 있으면 저장한 뜻과 품사를 먼저 본다.
    const exact=byWord.get(en)||[], translated=(byMeaning.get(key)||[]).filter(row=>
      mode===1 || row.some(o=>o.key===key&&(shape(o)===1)===(count===1)));
    const native=exact.filter(row=>row[0].pos===pos);
    const direct=exact.filter(row=>row.some(o=>o.en===en&&o.key===key));
    const matching=direct.length ? direct : native.length && !q.own ? native : translated.length ? translated : native;
    const related=new Set(matching.flat());
    const sameFamily=o=>shared(forms(o.en),[en,english(q.base)])||banned.has(base(o.en));
    if(mode===2){
      for(const word of (traps.get(en)||[])){
        put(bank.get(word)||{w:word,en:word,key:""});
        if(selected.length===2)break;
      }
    }
    const score=o=>{
      const a=mode===2?en:key, b=mode===2?o.en:o.key;
      let points=(saved.has(o.en)?2:0)+Math.random()*5;
      points+=Math.max(0,3-Math.abs(a.length-b.length));
      if(mode===2){
        const aw=en.split(" "),bw=o.en.split(" ");
        if(aw.length===bw.length)points+=2;
        if(count>1){
          points+=aw.filter(w=>bw.includes(w)).length*5;
          if(aw[0]===bw[0])points+=4;
        } else {
          if(en.slice(0,3)===o.en.slice(0,3))points+=5;
          if(en.slice(-3)===o.en.slice(-3))points+=4;
          if(en[0]===o.en[0])points+=2;
          if(a.length>=4&&a.length<30&&Math.abs(a.length-b.length)<=2){
            const d=dxLev(a,b); if(d<=2)points+=d===1?16:11;
          }
        }
      } else {
        if(key.slice(-2)===o.key.slice(-2))points+=2;
        if(quizGloss(q.ko).includes("~")===quizGloss(o.ko).includes("~"))points+=2;
      }
      return points;
    };
    const rank=(items,bonus)=>items.map(o=>({o,s:score(o)+bonus(o)})).sort((a,b)=>b.s-a.s);
    // 저장한 단어에 한두 글자만 다른 짝이 있으면 첫 번째 후보로 쓴다.
    if(mode===2&&!selected.length&&count===1&&en.length>=4&&en.length<=30){
      const close=[];
      for(const w of saved){
        const o=bank.get(w);
        if(!o||shape(o)!==1||posOf(o)!==pos||sameFamily(o)||Math.abs(w.length-en.length)>2)continue;
        if(w[0]!==en[0]&&w.slice(-3)!==en.slice(-3))continue;
        if(dxLev(w,en)>(en.length<6?1:2)||dxSimilar(target,o))continue;
        close.push(o);
      }
      for(const {o} of rank(close,()=>0)){put(o);if(selected.length)break;}
    }
    for(const {o} of rank([...related],()=>0))put(o);
    if(selected.length===3)return selected;
    expand();
    // 사전에 없는 새 단어도 뜻의 분야·품사·활용형과 구동사 틀을 비교한다.
    const candidates=[], qFields=fields(target);
    const qParts=en.split(" "), anchors=qParts.filter(w=>!["to","a","the","my","one's","an","of","in","on","for","be"].includes(w));
    for(const o of bank.values()){
      if(o.en===en||!/[가-힣]/.test(o.key)||o.key.length>24||!/^[a-z]/.test(o.en)||/[\d=]/.test(o.ko)||o.en.length>60)continue;
      if(o.pos!==pos&&posOf(o)!==pos)continue;
      if(banned.has(base(o.en))||o.en.length<=2&&en.length>3)continue;
      const length=shape(o);
      if((length===1)!==(count===1)&&pos!=="p")continue;
      if((form==="past") !== (posForm(o)==="past"))continue;
      if(pos==="v"&&count===1&&/[^sui]s$/.test(o.en)!==/[^sui]s$/.test(en))continue;
      candidates.push(o);
    }
    const bonus=o=>{
      let s=form===posForm(o)?6:0;
      if(qFields.length){
        for(const t of fields(o)) if(qFields.includes(t))s+=typeof t==="number"?25:14;
      }
      if(count>1){
        const parts=o.en.split(" ");
        if(anchors.some(a=>parts.includes(a)))s+=18;
        if(parts[0]===qParts[0]&&parts[0]!=="be")s+=10;
        if(parts.at(-1)===qParts.at(-1))s+=6;
        s-=Math.abs(parts.length-count)*4;
      } else {
        if(en.length>6&&o.en.length<5)s-=9;
        if(o.key.endsWith("들")!==key.endsWith("들"))s-=12;
      }
      if(o.key.length>key.length*2+2)s-=6;
      return s;
    };
    for(const {o} of rank(candidates,bonus)){
      if(selected.length===3)break;
      if(sameFamily(o)||dxSimilar(target,o))continue;
      put(o);
    }
    // 사전이 없는 오프라인 환경에서도 4지선다를 유지한다.
    if(selected.length<3){
      const backup=groups.filter(row=>row[0].pos===pos).flat();
      for(const {o} of rank(backup,bonus)){if(selected.length===3)break;put(o);}
    }
    return selected;
  }
  return {pick,dict};
}

let VQ=null;
function vqShuffle(a){ a=a.slice(); for(let i=a.length-1;i>0;i--){ const j=Math.floor(Math.random()*(i+1)); [a[i],a[j]]=[a[j],a[i]]; } return a; }
function vocQuiz(app,W){
  const seenW=new Set(); const pool=W.filter(w=>{ if(!w.w||!w.ko) return false; const k=String(w.w).toLowerCase().trim(); if(seenW.has(k)) return false; seenW.add(k); return true; }); // 같은 단어 중복 제거
  if(pool.length<4){ app.append(el("p","muted small","뜻이 있는 단어가 4개 이상 모이면 퀴즈를 풀 수 있어요.")); return; }
  const key=focusedVocabulary? JSON.stringify(pool.map(w=>[w.w,w.ko])) : pool.map(w=>w.w).join("|");
  /* 철자 쓰기(vocSpell 학생): 뜻을 보고 영어를 직접 써요. ~, -ing, someone 처럼 빈칸이 있는 표현은 빼요 */
  const spPool=D.vocSpell? pool.filter(w=>!/[~\/()…]|-ing\b|\bone's\b|\bsome(one|thing)\b|\bvs\b/i.test(w.w) && w.w.trim().length<=40) : [];
  const vqSize=()=>{ const n=Number(store.get(`bandup-vqsize-${slug}`,100)); return [10,20,50,100,0].includes(n)? n : 100; };
  /* 오늘 맞힌 단어(vocSpell 학생): 모드별로 기억해서 다음 판에서는 빼고 뽑아요. 틀린 단어는 다시 나와요. 날짜가 바뀌면 자동으로 비워져요 */
  const DK=`bandup-vqday-${slug}`, wk=w=>String(w.w).toLowerCase().trim();
  const dayGet=()=>{ const o=store.get(DK,null); return o && o.d===today()? o : {d:today()}; };
  const dayDone=m=>new Set(D.vocSpell? (dayGet()[m]||[]) : []);
  const dayMark=(m,w)=>{ if(!D.vocSpell) return; const o=dayGet(), a=o[m]||(o[m]=[]), k=wk(w); if(!a.includes(k)){ a.push(k); store.set(DK,o); } };
  const dayReset=m=>{ const o=dayGet(); delete o[m]; store.set(DK,o); };
  const left=m=>{ const dn=dayDone(m); return (m===3? spPool : pool).filter(w=>!dn.has(wk(w))); };
  const spDeck=()=>{ const n=vqSize(); const d=vqShuffle(left(3)); return n? d.slice(0,n) : d; };
  const deckFor=m=> m===3? spDeck() : vqShuffle(left(m));
  const fresh=m=>({key, mode:m, deck:deckFor(m), i:0, score:0, wrong:[], picked:null, opts:null});
  if(!VQ || VQ.key!==key){ VQ=fresh(1); }
  const Q=VQ; Q.mark=w=>dayMark(Q.mode,w);
  const ms=el("div","vqmode"); for(const [m,l] of (D.vocSpell? [[1,"뜻 고르기"],[2,"영어 고르기"],[3,"철자 쓰기"]] : [[1,"영어 보고 뜻 고르기"],[2,"뜻 보고 영어 고르기"]])){ const b=el("button",Q.mode===m?"on":null,l); b.type="button"; b.onclick=()=>{ VQ=fresh(m); render(); }; ms.append(b); }
  app.append(ms);
  if(D.vocSpell){ const all=(Q.mode===3? spPool : pool).length, dn=all-left(Q.mode).length;
    const row=el("div","vqday"); row.append(el("span","muted small",`오늘 맞힌 단어 ${dn} / ${all}개`));
    if(dn){ const rb=el("button","vqreset","오늘 기록 초기화"); rb.type="button"; rb.onclick=()=>{ dayReset(Q.mode); VQ=fresh(Q.mode); render(); }; row.append(rb); }
    app.append(row); }
  if(Q.mode===3 && spPool.length>10){ /* 한 번에 풀 개수: 매번 단어장에서 무작위로 뽑아요 */
    const row=el("div","pchips vqsize"); row.append(el("span","muted small","한 번에"));
    for(const n of [10,20,50,100,0]){ if(n && n>spPool.length && n!==100) continue; const b=el("button",null,n? n+"개" : `전체 ${spPool.length}개`); b.type="button"; b.setAttribute("aria-pressed",String(vqSize()===n));
      b.onclick=()=>{ store.set(`bandup-vqsize-${slug}`,n); VQ=fresh(3); render(); }; row.append(b); }
    app.append(row); }
  if(Q.mode===3 && !spPool.length){ app.append(el("p","muted small","철자 쓰기로 낼 수 있는 단어가 아직 없어요.")); return; }
  if(D.vocSpell && !Q.deck.length){ const c=el("div","panel vqres"); c.append(el("p","vqbig","오늘 단어 끝!"), el("p","muted small","이 모드의 단어를 오늘 전부 맞혔어요. 내일 다시 섞여 나와요."));
    const b=el("button","btn primary","처음부터 다시 풀기"); b.type="button"; b.onclick=()=>{ dayReset(Q.mode); VQ=fresh(Q.mode); render(); }; c.append(b); app.append(c); return; }
  if(Q.i>=Q.deck.length){
    const c=el("div","panel vqres"); c.append(el("p","muted small","결과"), el("p","vqbig",`${Q.score} / ${Q.deck.length}`));
    if(Q.wrong.length){ c.append(el("p","muted small",`틀린 단어 ${Q.wrong.length}개`)); const l=el("div","vqwl"); Q.wrong.forEach(w=>l.append(el("div",null,`${w.w} — ${w.ko}`))); c.append(l); }
    const r=el("div","acts arrows");
    if(Q.wrong.length){ const a=el("button","nav","틀린 것만 다시"); a.type="button"; a.onclick=()=>{ VQ={...Q, deck:vqShuffle(Q.wrong), i:0, score:0, wrong:[], picked:null, opts:null}; render(); }; r.append(a); }
    const b=el("button","btn primary",(Q.mode===3||D.vocSpell)?"새 단어로 다시":"처음부터"); b.type="button"; b.onclick=()=>{ VQ= (Q.mode===3||D.vocSpell)? fresh(Q.mode) : null; render(); }; r.append(b); c.append(r); app.append(c); return; }
  const q=Q.deck[Q.i];
  if(Q.mode===3){ vqSpell(app,Q,q); return; }
  if(!Q.opts){
    if(focusedVocabulary && (!Q.picker || Q.picker.dict!==DICT)) Q.picker=makeVocabPicker(pool,DICT);
    const others=focusedVocabulary? Q.picker.pick(q,Q.mode) : dxPick(q,pool.filter(x=>x!==q),Q.mode,3);
    Q.opts=vqShuffle([q,...others]);
  }
  const showKo=o=>focusedVocabulary&&!Q.picked?quizGloss(o.ko):o.ko;
  const pg=el("div","prog"); pg.append(el("span",null,`${Q.i+1} / ${Q.deck.length}`), el("span",null,`맞힘 ${Q.score}`)); app.append(pg);
  const bar=el("div","bar"); const bi=el("i"); bi.style.width=(Q.i/Q.deck.length*100)+"%"; bar.append(bi); app.append(bar);
  const c=el("div","panel vqcard");
  const top=el("div","vqtop"); top.append(el("p","vqw",Q.mode===1?q.w:showKo(q))); if(Q.mode===1) top.append(speakBtn(q.w)); c.append(top);
  if(Q.mode===1 && q.ex) c.append(el("p","muted small",q.ex)); else if(Q.mode===2) c.append(el("p","muted small","알맞은 영어 표현을 골라 보세요"));
  const box=el("div","vqopts");
  Q.opts.forEach(o=>{ const b=el("button",null,Q.mode===1?showKo(o):o.w); b.type="button";
    if(Q.picked){ if(o===q) b.classList.add("ok"); else if(o===Q.picked) b.classList.add("no"); b.disabled=true; }
    b.onclick=()=>{ if(Q.picked) return; Q.picked=o; if(o===q){ Q.score++; Q.mark(q); } else Q.wrong.push(q); touchDay(); render(); };
    box.append(b); });
  c.append(box);
  if(Q.picked){ if(Q.mode===2 && q.ex) c.append(el("p","muted small",q.ex));
    const n=el("button","btn primary",Q.i+1<Q.deck.length?"다음":"결과 보기"); n.type="button"; n.onclick=()=>{ Q.i++; Q.picked=null; Q.opts=null; render(); }; c.append(n); }
  app.append(c);
}
const vqNorm=t=>String(t).toLowerCase().replace(/[’`]/g,"'").replace(/[.!?,]+$/,"").replace(/\s+/g," ").trim();
function vqSpell(app,Q,q){
  const pg=el("div","prog"); pg.append(el("span",null,`${Q.i+1} / ${Q.deck.length}`), el("span",null,`맞힘 ${Q.score}`)); app.append(pg);
  const bar=el("div","bar"); const bi=el("i"); bi.style.width=(Q.i/Q.deck.length*100)+"%"; bar.append(bi); app.append(bar);
  const c=el("div","panel vqcard"), ans=q.w.trim(), done=Q.picked;
  c.append(el("p","vqw",q.ko), el("p","muted small","뜻에 맞는 영어를 직접 써 보세요"));
  const mask=h=>ans.split(" ").map(wd=>[...wd].map((ch,i)=>/[a-z0-9]/i.test(ch)? (h&&i===0? ch : "_") : ch).join(" ")).join("   ");
  const hint=el("p","vqmask",mask(Q.hint)); c.append(hint);
  const inp=document.createElement("input"); inp.type="text"; inp.className="vqin"; inp.autocomplete="off"; inp.autocapitalize="none"; inp.spellcheck=false; inp.setAttribute("autocorrect","off"); inp.setAttribute("aria-label","영어로 쓰기"); inp.placeholder="여기에 써요";
  const next=()=>{ Q.i++; Q.picked=null; Q.opts=null; Q.hint=false; render(); };
  const check=()=>{ if(Q.picked) return; const v=inp.value; if(!v.trim()){ inp.focus(); return; } const ok=vqNorm(v)===vqNorm(ans) || vqSame(ans,v); Q.picked={ok,typed:v.trim()}; if(ok){ Q.score++; Q.mark(q); } else Q.wrong.push(q); touchDay(); render(); };
  if(done){ inp.value=done.typed; inp.disabled=true; inp.classList.add(done.ok?"ok":"no"); }
  c.append(inp);
  if(!done){ const r=el("div","acts arrows"); const h=el("button","nav",Q.hint?"힌트 보는 중":"힌트 (첫 글자)"); h.type="button"; h.disabled=!!Q.hint; h.onclick=()=>{ Q.hint=true; hint.textContent=mask(true); h.disabled=true; h.textContent="힌트 보는 중"; inp.focus(); };
    const b=el("button","btn primary","확인"); b.type="button"; b.onclick=check; r.append(h,b); c.append(r);
    inp.onkeydown=e=>{ if(e.key==="Enter"){ e.preventDefault(); check(); } }; setTimeout(()=>{ try{ inp.focus({preventScroll:true}); }catch(_){ } },60); }
  else{ const res=el("div","vqtop"); res.append(el("p","vqans "+(done.ok?"ok":"no"),(done.ok?"정답! ":"정답: ")+ans), speakBtn(ans)); c.append(res);
    if(q.ex) c.append(el("p","muted small",q.ex));
    const n=el("button","btn primary",Q.i+1<Q.deck.length?"다음":"결과 보기"); n.type="button"; n.onclick=next; c.append(n); setTimeout(()=>{ try{ n.focus({preventScroll:true}); }catch(_){ } },60); }
  app.append(c);
}
/* ---------- 단어 바로 담기 · 캡처한 글 · 기록 옮기기 ---------- */
function vocAddKo(w,ko,ex){ w=String(w).replace(/\s+/g," ").trim(); if(!w) return false; const key=`bandup-myvoc-${slug}`; if(vocAll().some(x=>String(x.w).toLowerCase()===w.toLowerCase())) return false;
  const it={w,ko:ko||"",ex:ex||"",t:Date.now()}; const m=store.get(key,[]); m.push(it); store.set(key,m); return true; } // 첨삭의 형광 표현: AI 가 준 뜻을 그대로 담아요
function vocQuickAdd(w,sent){ w=String(w).replace(/\s+/g," ").trim(); if(!w) return false; const key=`bandup-myvoc-${slug}`; if(vocAll().some(x=>String(x.w).toLowerCase()===w.toLowerCase())) return false;
  const it={w,ko:"",ex: sent? w : "",t:Date.now()}; const m=store.get(key,[]); m.push(it); store.set(key,m);
  vocLookup(w).then(r=>{ const mm=store.get(key,[]); const y=mm.find(z=>z.t===it.t); if(!y) return; y.ko=r.ko||y.ko; if(!y.ex) y.ex=r.ex||""; if(r.base){ y.base=r.base; y.form=r.form; } if(r.src==="d") y.src="d"; y.tried=today(); store.set(key,mm); }); return true; }
let scrSel=[], scrTrQueue=[], scrTrBusy=false;
function scrParas(text){ const lines=String(text).split(/\n+/).map(x=>x.trim()).filter(x=>/[A-Za-z]{2}/.test(x)); const out=[];
  for(const ln of lines){ const prev=out[out.length-1]; const words=ln.split(/\s+/).length;
    if(prev && !/[.!?:]["”’']?$/.test(prev) && prev.split(/\s+/).length>=4 && (words>=2) && (/^[a-z(“"'‘]/.test(ln) || /[,;\-–—]$/.test(prev) || prev.length>35)) out[out.length-1]=prev+" "+ln;
    else out.push(ln); }
  return out; }
async function trOne(line){ const TR=store.get("bandup-tr",{}); if(TR[line]) return TR[line]; let t="";
  try{ const r=await fetch("https://translate.googleapis.com/translate_a/single?client=gtx&sl=en&tl=ko&dt=t&q="+encodeURIComponent(line)).then(x=>x.ok? x.json():null); t=r&&r[0]? r[0].map(x=>x[0]).join("").trim() : ""; }catch(_){ }
  if(!t){ try{ const mm=await fetch("https://api.mymemory.translated.net/get?langpair=en|ko&q="+encodeURIComponent(line.slice(0,480))).then(x=>x.ok? x.json():null); t=mm&&mm.responseData&&String(mm.responseData.translatedText||"").trim()||""; if(/MYMEMORY WARNING/i.test(t)) t=""; }catch(_){ } }
  if(t){ const T2=store.get("bandup-tr",{}); T2[line]=t; store.set("bandup-tr",T2); } return t; }
async function scrTranslate(){ if(scrTrBusy) return; scrTrBusy=true;
  while(scrTrQueue.length){ const [line,elx]=scrTrQueue.shift(); if(!elx.isConnected) continue; const t=await trOne(line); elx.textContent= t || "(번역을 불러오지 못했어요)"; }
  scrTrBusy=false; }
function renderScreens(app){
  const back=el("button","back","‹ 홈"); back.type="button"; back.onclick=()=>{ scrSel=[]; go("home"); }; app.append(back);
  const key=`bandup-screens-${slug}`; const list=store.get(key,[]).slice().reverse();
  pageHead(app,"캡쳐한 글","모르는 단어를 누르면 노랗게 골라져요. 붙어 있는 단어 여러 개를 고르면 표현(예: take for granted)으로 담겨요. 다 고르고 아래 '단어장에 담기'를 누르세요.");
  if(!list.length){ app.append(el("p","muted small","가져온 화면이 없어요.")); return; }
  const H=new Set(vocAll().map(x=>String(x.w).toLowerCase()));
  const bar=el("div","scrbar"); const bt=el("span","scrbt",""); const bb=el("button","btn primary","단어장에 담기"); bb.type="button"; const bc=el("button","nav","취소"); bc.type="button"; bar.append(bt,bc,bb);
  const paint=()=>{ document.querySelectorAll(".scrw.sel,.scrw.selL,.scrw.selR").forEach(x=>x.classList.remove("sel","selL","selR")); const ks=new Set(scrSel.map(x=>x.k)); scrSel.forEach(s=>{ const e=document.querySelector(`.scrw[data-k="${s.k}"]`); if(!e) return; e.classList.add("sel"); if(ks.has(s.line+"-"+(s.i-1))) e.classList.add("selL"); if(ks.has(s.line+"-"+(s.i+1))) e.classList.add("selR"); }); const g=scrGroups(); bt.textContent= g.length? g.join(" · ") : ""; bar.classList.toggle("on", scrSel.length>0); };
  const scrGroups=()=>{ const by={}; for(const s of scrSel){ (by[s.line]=by[s.line]||[]).push(s); } const out=[]; for(const ln of Object.keys(by)){ const arr=by[ln].sort((a,b)=>a.i-b.i); let cur=[arr[0]]; for(let j=1;j<arr.length;j++){ if(arr[j].i===cur[cur.length-1].i+1) cur.push(arr[j]); else { out.push(cur.map(x=>x.w).join(" ")); cur=[arr[j]]; } } out.push(cur.map(x=>x.w).join(" ")); } return out; };
  bc.onclick=()=>{ scrSel=[]; paint(); };
  bb.onclick=()=>{ let n=0; for(const g of scrGroups()){ const w= (!/\s/.test(g) && /^[A-Z][a-z'-]+$/.test(g))? g.toLowerCase() : g; if(vocQuickAdd(w, w.split(" ").length>=5)){ n++; } } scrSel.forEach(s=>{ const e=document.querySelector(`.scrw[data-k="${s.k}"]`); if(e) e.classList.add("on"); }); scrSel=[]; paint(); toast(n? `✓ ${n}개 담았어요` : "이미 단어장에 있어요",!!n); };
  list.forEach((sc,si)=>{ const p=el("div","panel scrbox"); const hd=el("div","scrhd"); hd.append(el("span","small muted", sc.at? new Date(sc.at).toLocaleString("ko-KR",{month:"numeric",day:"numeric",hour:"2-digit",minute:"2-digit"}) : ""));
    const del=el("button","vcx","다 했어요 · 지우기"); del.type="button"; del.onclick=()=>{ store.set(key,store.get(key,[]).filter(x=>x.id!==sc.id)); scrSel=[]; render(); }; hd.append(del); p.append(hd);
    scrParas(sc.text).forEach((line,li)=>{ const row=el("p","scrline"); const lk=si+"-"+li; let wi=0;
      for(const tok of line.split(/\s+/)){ const m=tok.match(/^([^A-Za-z]*)([A-Za-z][A-Za-z'’-]*[A-Za-z]|[A-Za-z])([^A-Za-z]*)$/); const i=wi++;
        if(!m){ row.append(el("span","scrw plain",tok)); continue; }
        const word=m[2].replace(/’/g,"'"), k=lk+"-"+i; const b=el("button","scrw"+(H.has(word.toLowerCase())?" on":""),tok); b.type="button"; b.dataset.k=k; b.dataset.i=i;
        b.onclick=()=>{ const at=scrSel.findIndex(x=>x.k===k); if(at>=0) scrSel.splice(at,1); else scrSel.push({k,line:lk,i,w:word}); paint(); };
        row.append(b); }
      const wrap=el("div","scrpara"); wrap.append(row);
      if(line.split(/\s+/).length>=3){ const tr=el("p","scrtr",""); const TR=store.get("bandup-tr",{}); if(TR[line]) tr.textContent=TR[line]; else scrTrQueue.push([line,tr]); wrap.append(tr);
        const sents=line.match(/[^.!?]+[.!?]+["”’']?|[^.!?]+$/g).map(x=>x.trim()).filter(x=>x.split(/\s+/).length>=3);
        const sl=el("div","scrsl"); const many=sents.length>1;
        (sents.length? sents : [line]).forEach(x=>{ const r=el("div","scrsr"); r.append(speakBtn(x,"이 문장 듣기"), slowBtn(x)); r.append(el("span","scrst"+(many?"":" one"), many? x : "이 문장 듣기"));
          sl.append(r); });
        wrap.append(sl); }
      p.append(wrap); });
    app.append(p); });
  app.append(el("div","scrspace"), bar); setTimeout(paint,0); scrTranslate();
}
function copyRow(label,val){ const r=el("div","ibrow"); r.append(el("span","small muted",label)); const v=el("code","ibval",val); const b=el("button","vcx","복사"); b.type="button"; b.onclick=async()=>{ try{ await navigator.clipboard.writeText(val); b.textContent="복사됨"; }catch(_){ const g=document.createRange(); g.selectNodeContents(v); const s=getSelection(); s.removeAllRanges(); s.addRange(g); b.textContent="선택됨 · 복사하세요"; } setTimeout(()=>{ b.textContent="복사"; },1800); }; const w=el("div","ibline"); w.append(v,b); r.append(w); return r; }
function renderInbox(app){
  const back=el("button","back","‹ 내 단어장"); back.type="button"; back.onclick=()=>go("vocab"); app.append(back);
  pageHead(app,"어디서든 바로 저장","유튜브·기사·책을 보다가 모르는 단어나 문장을 그 자리에서 밴드업 단어장에 저장해요. 다음에 앱을 열면 뜻과 예문이 채워져서 들어와 있어요.");
  const p1=el("div","panel txbox"); p1.append(el("b",null,"💻 컴퓨터 (크롬·사파리·엣지)"));
  const ol=el("ol","ibsteps"); for(const t of ["아래 코드를 복사해요.","브라우저 북마크바에서 오른쪽 클릭 → 페이지 추가(새 북마크). 이름은 '밴드업 저장', URL 칸에 복사한 코드를 붙여 넣어요.","이제 영어 사이트에서 단어나 문장을 드래그로 선택하고 북마크바의 '밴드업 저장'을 누르면 끝! 작은 창이 떴다가 저장되고 닫혀요.","유튜브는 영상 아래 '…더보기 → 스크립트 표시'를 열면 자막을 드래그할 수 있어요."]) ol.append(el("li",null,t));
  p1.append(ol, copyRow("북마크 URL에 넣을 코드", inboxBookmarklet()));
  if(!IS_MOBILE){ const mb=el("button","btn primary","🪟 작은 밴드업 창 띄우기"); mb.type="button"; mb.onclick=openMini; p1.append(el("p","small muted","또는 아래 버튼을 누르면 유튜브·기사 위에 항상 떠 있는 작은 창이 생겨요. 단어를 드래그해서 창에 끌어다 놓거나, 복사한 뒤 창의 버튼을 누르면 저장돼요. (크롬·엣지에서 가장 잘 돼요)"), mb); }
  if(!IS_MOBILE) app.append(p1);
  const pb=el("div","panel txbox"); pb.append(el("b",null,"📱 아이폰: 뒷면 두 번 톡톡 = 지금 화면 저장"), el("p","small muted","보던 화면 그대로 폰 뒷면을 두 번 치면 화면 속 글이 밴드업으로 들어가요. 나중에 밴드업을 열고 모르는 단어만 톡톡 누르면 끝. 처음 한 번만 설정해요 (1분)."));
  const olb=el("ol","ibsteps");
  if(D.capLink){ for(const t of ["아래 '단축어 받기'를 누르고 → '단축어 추가'를 눌러요.","아이폰 설정 → 손쉬운 사용 → 터치 → 뒷면 탭 → 이중 탭 → 방금 받은 단축어를 골라요.","아무 화면에서 폰 뒷면을 톡톡! 처음에 '허용하시겠습니까?'가 뜨면 '항상 허용'을 눌러요. 그다음부터는 안 물어봐요."]) olb.append(el("li",null,t));
    const gb=el("a","btn primary","⬇️ 단축어 받기"); gb.href=D.capLink; gb.target="_blank"; gb.rel="noopener"; pb.append(olb, gb); }
  else if(CAP_LINK){ for(const t of ["아래 '내 코드'를 복사해요.","'단축어 받기'를 누르고 → '단축어 추가'. 코드를 묻는 칸이 나오면 붙여 넣어요.","아이폰 설정 → 손쉬운 사용 → 터치 → 뒷면 탭 → 이중 탭 → '밴드업 캡쳐'를 골라요.","아무 화면에서 폰 뒷면을 톡톡! 처음에 '허용하시겠습니까?'가 뜨면 '항상 허용'을 눌러요. 그다음부터는 안 물어봐요."]) olb.append(el("li",null,t));
    const gb=el("a","btn primary","⬇️ 단축어 받기"); gb.href=CAP_LINK; gb.target="_blank"; gb.rel="noopener"; pb.append(olb, copyRow("내 코드", D.inbox), gb); }
  else { for(const t of ["단축어 앱 → 오른쪽 위 ＋ → 아래 검색창에서 동작 3개를 차례로 눌러 넣어요: ① 스크린샷 찍기 ② 이미지에서 텍스트 추출 ③ URL 콘텐츠 가져오기","③의 파란 'URL'을 눌러 아래 URL을 붙여 넣어요.","③을 펼쳐서 방법 GET → POST. 요청 본문 JSON에서 '새로운 필드 추가 → 텍스트'를 2번: 키 p_token, 값은 아래 '내 코드' / 키 p_txt, 값은 키보드 위 파란 '이미지에서 추출한 텍스트' → 완료","아이폰 설정 → 손쉬운 사용 → 터치 → 뒷면 탭 → 이중 탭 → 방금 만든 단축어.","처음 칠 때 '허용하시겠습니까?'가 뜨면 '항상 허용'. 끝!"]) olb.append(el("li",null,t));
    pb.append(olb, copyRow("URL", SB_URL+"/rest/v1/rpc/bu_save?apikey="+SB_KEY), copyRow("내 코드", D.inbox)); }
  app.append(pb); if(IS_MOBILE) app.append(p1);
  const p2=el("div","panel txbox"); p2.append(el("b",null,"📱 아이폰 (단축어 앱, 처음 한 번만 설정)"));
  const ol2=el("ol","ibsteps"); for(const t of ["'단축어' 앱 → 오른쪽 위 + → 이름을 '밴드업 저장'으로 정해요.","아래쪽 ⓘ(정보) → '공유 시트에서 보기'를 켜요. 받을 항목은 '텍스트'만 남겨요.","동작 추가에서 'URL 콘텐츠 가져오기'를 넣고, 아래 URL을 붙여 넣어요.","그 동작을 펼쳐서 방법: POST, 헤더 2개(apikey, Authorization)를 아래 값으로 추가해요.","요청 본문: JSON → 필드 2개 추가: p_token(텍스트) = 아래 토큰, p_txt(텍스트) = '단축어 입력'(변수).","끝! 이제 어떤 앱에서든 단어를 선택 → 공유 → '밴드업 저장'을 누르면 앱을 열지 않고 바로 저장돼요."]) ol2.append(el("li",null,t));
  p2.append(ol2, copyRow("URL", SB_URL+"/rest/v1/rpc/bu_add"), copyRow("헤더 apikey", SB_KEY), copyRow("헤더 Authorization", "Bearer "+SB_KEY), copyRow("p_token", D.inbox)); app.append(p2);
  const p3=el("div","panel txbox"); p3.append(el("b",null,"🧪 잘 되는지 시험해 보기"));
  const ti=el("input","txin"); ti.placeholder="예: burnout"; const tb=el("button","btn primary","보내 보기"); tb.type="button"; const tm=el("p","small txmsg","");
  tb.onclick=async()=>{ const v=ti.value.trim(); if(!v) return; tb.disabled=true; tm.textContent="보내는 중…";
    try{ const r=await fetch(SB_URL+"/rest/v1/rpc/bu_add",{method:"POST",headers:{apikey:SB_KEY,Authorization:"Bearer "+SB_KEY,"Content-Type":"application/json"},body:JSON.stringify({p_token:D.inbox,p_txt:v})}); if(!r.ok) throw 0; tm.textContent="보냈어요! 단어장으로 가져오는 중…"; await inboxPull(true); tm.textContent="✓ 단어장에 들어갔어요."; ti.value=""; }
    catch(_){ tm.textContent="보내지 못했어요. 인터넷 연결을 확인해 주세요."; } tb.disabled=false; };
  p3.append(ti,tb,tm); app.append(p3);
}
let txState=null;
function renderTransfer(app){
  const back=el("button","back","‹ 홈"); back.type="button"; back.onclick=()=>{ txState=null; go("home"); }; app.append(back);
  if(D.cloud){ pageHead(app,"계정 · 기록 저장","공부 기록을 계정에 안전하게 보관해요."); renderCloud(app); app.append(el("h2","sec-t","로그인 없이 옮기기 (백업 코드)")); }
  else pageHead(app,"공부 기록 옮기기","폰을 바꾸거나 앱을 다시 설치할 때 쓰세요. 단어장, 복습 일정, 북마크, 공부한 날이 그대로 옮겨져요.");
  const S=txState||(txState={});
  const p1=el("div","panel txbox"); p1.append(el("b",null,"1. 지금 쓰던 폰에서"), el("p","small muted","아래 버튼을 눌러 기록 코드를 복사한 뒤, 카카오톡 '나와의 채팅' 등에 붙여 넣어 두세요."));
  const mk=el("button","btn primary","기록 코드 복사하기"); mk.type="button"; const st1=el("p","small txmsg",S.msg1||"");
  mk.onclick=async()=>{ mk.disabled=true; st1.textContent="만드는 중…"; try{ const code=await txPack(); S.code=code; let ok=false;
      try{ await navigator.clipboard.writeText(code); ok=true; }catch(_){ }
      if(!ok && navigator.share){ try{ await navigator.share({text:code}); ok=true; }catch(_){ } }
      S.msg1= ok? `복사했어요 (단어 ${store.get(`bandup-myvoc-${slug}`,[]).length}개 포함). 새 폰 앱에서 붙여 넣으세요.` : "아래 코드를 길게 눌러 전체 복사해 주세요.";
      render(); }catch(e){ st1.textContent="코드를 만들지 못했어요."; mk.disabled=false; } };
  p1.append(mk, st1);
  if(S.code){ const ta=el("textarea","txcode"); ta.readOnly=true; ta.value=S.code; ta.rows=3; ta.onclick=()=>ta.select(); p1.append(ta); }
  app.append(p1);
  const p2=el("div","panel txbox"); p2.append(el("b",null,"2. 새 폰에서"), el("p","small muted","새 폰에서 내 밴드업 앱을 열고 여기로 와서, 복사해 둔 코드를 붙여 넣으세요. 새 폰에 있던 기록은 지워지지 않고 합쳐져요."));
  const ta2=el("textarea","txcode"); ta2.placeholder="BANDUP으로 시작하는 코드를 붙여 넣으세요"; ta2.rows=3; const st2=el("p","small txmsg",S.msg2||"");
  const im=el("button","btn primary","기록 가져오기"); im.type="button";
  im.onclick=async()=>{ const v=ta2.value.trim(); if(!v){ st2.textContent="코드를 붙여 넣어 주세요."; return; } im.disabled=true; st2.textContent="가져오는 중…";
    try{ const pk=await txUnpack(v); if(pk.slug && pk.slug!==slug){ st2.textContent="다른 사람 앱의 코드예요. 내 앱에서 만든 코드를 넣어 주세요."; im.disabled=false; return; }
      txMerge(pk); S.msg2=`가져왔어요! 단어장 ${store.get(`bandup-myvoc-${slug}`,[]).length}개, 공부한 날 ${store.get(`bandup-days-${slug}`,[]).length}일.`; location.hash=""; setTimeout(()=>location.reload(),1200); st2.textContent=S.msg2; }
    catch(e){ st2.textContent="코드를 읽지 못했어요. 처음부터 끝까지 전부 붙여 넣었는지 확인해 주세요."; im.disabled=false; } };
  p2.append(ta2, im, st2); app.append(p2);
}

/* ---------- deck (browse by session) ---------- */
function renderDeck(app){
  if(!deckState || deckState.key!==view.deck){
    const list = (view.deck==="rand"||view.deck==="wrong"||view.deck==="vocab"||view.deck==="bm") ? (view.ids||[]).map(getCard).filter(Boolean)
               : view.deck==="all" ? [...D.cards].sort(()=>Math.random()-.5) : D.cards.filter(c=>(c.sessions||[]).includes(view.deck));
    deckState={key:view.deck, ids:list.map(c=>c.id), i:0};
  }
  const back=el("button","back", view.deck==="vocab"? (view.backTo==="words"? "‹ 단어 공부" : "‹ 아이디어 · Part 1") : view.deck==="bm"? "‹ 북마크" : view.deck==="rand"? "‹ 랜덤 퀴즈 설정" : view.deck==="wrong"? "‹ 틀린 문장 모음" : "‹ 회차별"); back.type="button"; back.onclick=()=>{ if(view.deck==="vocab"){ if(view.backTo==="words"){ go("words"); return; } ideaPart="p1"; go("ideas"); return; } if(view.deck==="bm") cardMode="bm"; else if(view.deck==="rand") cardMode="random"; else if(view.deck==="wrong") cardMode="wrong"; else { cardMode="session"; if(typeof view.deck==="number") selSession=view.deck; } go("cards"); };
  const s=D.sessions.find(x=>x.no===view.deck);
  const ids=deckState.ids; if(!ids.length){ app.append(back); const e=el("div","empty"); e.append(el("p",null,"카드가 없어요.")); app.append(e); return; }
  const c=getCard(ids[deckState.i]);
  app.append(lessonBar(back.onclick, deckState.i+1, ids.length));
  const sc=flipCard(c); sc.onswipe=d=>move(d); app.append(sc);
  const acts=el("div","acts");
  const prev=el("button","nav","‹"); prev.type="button"; prev.setAttribute("aria-label","이전 카드"); prev.disabled=deckState.i===0; prev.onclick=()=>move(-1);
  const again=el("button","again","헷갈려요"); again.type="button"; again.setAttribute("aria-pressed",String(marks[c.id]==="again")); again.onclick=()=>markDeck(c,"again");
  const know=el("button","know","알았어요"); know.type="button"; know.setAttribute("aria-pressed",String(marks[c.id]==="know")); know.onclick=()=>markDeck(c,"know");
  const next=el("button","nav","›"); next.type="button"; next.setAttribute("aria-label","다음 카드"); next.disabled=deckState.i>=ids.length-1; next.onclick=()=>move(1);
  acts.classList.add("arrows"); acts.append(prev,next); app.append(acts);
  app.append(el("p","hint2","카드를 누르면 뒤집혀요 · 옆으로 밀어서 넘기기"));
}
function move(d){ const n=deckState.i+d; if(n<0||n>=deckState.ids.length) return; deckState.i=n; flipped=false; picked=null; render(); }
function markDeck(c,kind){
  marks[c.id] = marks[c.id]===kind ? undefined : kind; if(!marks[c.id]) delete marks[c.id];
  if(marks[c.id]) statCard(c.id, kind==="know"); else statKick();
  touchDay(); save();
  const last=deckState.i>=deckState.ids.length-1;
  if(marks[c.id] && !last){ deckState.i++; flipped=false; picked=null; render(); }
  else { render(); }
}

/* ---------- spaced review ---------- */
function reviewP1(n){
  const TR=store.get("bandup-tr",{}); const day=today();
  const ps=dyPick(dyPool("idea"),n,day+slug+"rv");
  const list=ps.map(p=>{ const id="rp-"+p.w.toLowerCase().replace(/[^a-z0-9]+/g,"-"); const tr=TR[p.ex];
    const c={id,kind:"ko",type:"표현",sessions:[],plabel:p.lab,en:p.ex,hint:p.w, ko: tr || `'${p.ko||p.w}' 표현을 넣어 영어로 말해 보세요`,
      gram:`<em>${p.w.replace(/[<>&]/g,"")}</em> = ${String(p.ko||"").replace(/[<>&]/g,"")}`+(p.q? `<br>이런 Part 1 질문에 답할 때 써요: <b>${String(p.q).replace(/[<>&]/g,"")}</b>` : "")};
    VCARDS[id]=c; return c; });
  setTimeout(()=>dyTranslate(list),800); return list;
}
/* 홈 '오늘의 복습' = 매일 바뀌는 10문제 (예전 큐카드 탭 '매일 연습') */
function dailyIds(){
  if(!D) return null;
  if(D.dailyFrom==="sessions"){ const pool=D.cards.filter(c=>(c.sessions||[]).length && D.sessions.some(x=>x.title==="Speaking Matrix" && (c.sessions||[]).includes(x.no))); return dyPick(pool,10,today()+slug+"sm").map(c=>c.id); }
  if(D.group==="ielts"){ const keep=dySrc; dySrc="mix"; const L=dyCards(); dySrc=keep; if(L.length) setTimeout(()=>dyTranslate(L),800); return L.map(c=>c.id); }
  return null;
}
function dailyLeft(){ const d=dailyIds(); if(!d || !d.length) return null; const t=today(); return d.filter(id=>(srs[id]||{}).last!==t); }
function reviewQueue(extra){
  if(!extra){ const left=dailyLeft(); if(left){ return left.length? left : dailyIds(); } }
  let pool = extra ? D.cards.filter(c=>isWriting(c) && ((srs[c.id]||{}).box||0)<MASTER) : dueCards();
  pool.sort((a,b)=>(rep(b)-rep(a)) || (((srs[a.id]||{}).box||0)-((srs[b.id]||{}).box||0)) || (marks[b.id]==="again")-(marks[a.id]==="again") || Math.random()-.5);
  if(extra) return pool.slice(0,10).map(c=>c.id);
  const isV=c=>/^(rv-|rvm-|bv-)/.test(c.id);
  const voc=pool.filter(isV), cue=pool.filter(c=>!isV(c));
  const p1=P1Q? reviewP1(5).filter(c=>!((srs[c.id]||{}).due>today())) : [];
  const out=[...p1.slice(0,5), ...voc.slice(0,5)]; for(const c of cue){ if(out.length>=DAILY) break; out.push(c); }
  for(const c of [...voc.slice(5)]){ if(out.length>=DAILY) break; out.push(c); }
  return dyPick(out.map(c=>c.id), out.length, today()+slug+"mix");
}
function renderReview(app){
  if(!reviewState){
    const ids = (view.ids && view.ids.length) ? view.ids : reviewQueue(view.extra);
    reviewState={ids, i:0, res:[]};
  }
  const R=reviewState;
  const c=R.ids[R.i] && getCard(R.ids[R.i]);
  if(!c){
  pageHead(app, view.extra? "약한 카드 연습" : "오늘의 복습", view.extra? "헷갈렸던 카드 10장을 다시 봐요." : (dailyIds()? "매일 바뀌는 오늘의 문장 10개예요." : `하루 ${DAILY}장씩, 다시 볼 때가 된 카드가 자동으로 나와요.`));
    const e=el("div","empty");
    if(R.res.length){ e.append(el("div","big","✓"), el("h2",null,"오늘 복습 끝!"), el("p",null,`${R.res.length}장을 복습했어요. 다음 복습 때 다시 나와요.`)); }
    else { e.append(el("div","big","✓"), el("h2",null,"오늘 복습할 카드가 없어요"), el("p",null,"내일 다시 열어 보세요.")); }
    const more=el("button","btn", dueCards().length? `남은 카드 이어서 하기 (${dueCards().length}장)` : "약한 카드 10장 더 하기"); more.type="button";
    more.onclick=()=>{ reviewState=null; view.extra=!dueCards().length; render(); };
    e.append(more); app.append(e); return;
  }
  app.append(lessonBar(()=>go("home"), R.i, R.ids.length));
  const sc=flipCard(c); sc.onswipe=d=>reviewMove(d); app.append(sc);
  const acts=el("div","acts arrows");
  const prev=el("button","nav","‹ 이전"); prev.type="button"; prev.disabled=R.i===0; prev.onclick=()=>reviewMove(-1);
  const next=el("button","nav", R.i+1<R.ids.length? "다음 ›" : "복습 끝내기"); next.type="button"; next.onclick=()=>reviewMove(1);
  acts.append(prev,next); app.append(acts);
  app.append(el("p","hint2","카드를 누르면 정답이 보여요 · 옆으로 밀어서 넘기기"));
}
function toast(msg,ok){ const t=el("div","toast "+(ok?"ok":"no"),msg); document.body.append(t); setTimeout(()=>t.remove(),1300); }
function reviewMove(d){ const R=reviewState; if(d<0){ if(R.i>0){ R.i--; flipped=false; picked=null; render(); } return; }
  const c=getCard(R.ids[R.i]); if(c && !R.res.some(r=>r.c.id===c.id)){ grade(c,true); R.res.push({ok:true,c}); }
  R.i++; flipped=false; picked=null; render(); window.scrollTo(0,0); }

/* ---------- notes ---------- */

/* ---------- ideas: Part 1 / Part 2 / Part 3 ---------- */
let ideaPart="p2", openKey=null, p2Query="", p3Query="", p3CatSel="all";

/* ---------- 내 실수 큐카드 (학생 파일 "mockCards": true) — 모의고사 AI 첨삭의 틀린 부분으로 '고쳐 보기' 카드 ---------- */
const MC_KEY=()=>`bandup-mcards-${slug}`, MC_OK=()=>`bandup-mcards-ok-${slug}`;
let MC_I=0, MC_FLIP=false, MC_LOADED=false;
function mcSent(text,from){ const t=String(text||""); const parts=t.split(/(?<=[.!?])\s+/); const lo=String(from).toLowerCase(); return (parts.find(x=>x.toLowerCase().includes(lo))||t).trim(); }
function mcHarvest(list){
  const C=store.get(MC_KEY(),{}); let ch=false;
  for(const m of list||[]) for(const a of (m.answers||[])){ const fx=a.fix&&a.fix.fixes; if(!fx||!fx.length||!a.text) continue;
    for(const f of fx){ if(!f||!f.from||!f.to) continue; const k=(f.from+"|"+f.to).toLowerCase().replace(/\s+/g," ");
      const seen=(m.id||"")+"|"+(a.i!=null?a.i:a.q);
      if(C[k]){ if(!(C[k].seen||[]).includes(seen)){ C[k].seen=[...(C[k].seen||[]),seen]; C[k].at=m.at||C[k].at; ch=true; } continue; }
      C[k]={from:f.from,to:f.to,type:f.type||"표현",why:f.why||"",sent:mcSent(a.text,f.from),q:a.q||"",at:m.at||"",seen:[seen]}; ch=true; } }
  if(ch) store.set(MC_KEY(),C); return C;
}
function mcMark(sent,from,cls){ const box=el("p","mcsent"); const i=sent.toLowerCase().indexOf(String(from).toLowerCase());
  if(i<0){ box.textContent=sent; return box; } box.append(document.createTextNode(sent.slice(0,i)), el("mark",cls,sent.slice(i,i+from.length)), document.createTextNode(sent.slice(i+from.length))); return box; }
function renderMockCards(app){
  app.append(el("h2",null,"내 실수 카드"));
  if(!MC_LOADED){ app.append(el("p","muted","불러오는 중…")); mhAll().then(l=>{ MH=l; MC_LOADED=true; if(view.tab==="cards" || (view.tab==="bm" && view.saved==="cards")) render(); }); if(D.sendRec && !MYREC) loadMyRec(); return; }
  const C=mcHarvest(mhList()); const ok=store.get(MC_OK(),[]);
  const all=Object.entries(C).map(([k,c])=>({k,...c,n:(c.seen||[]).length}));
  if(!all.length){ const p=el("div","panel"); p.append(el("p",null,"아직 카드가 없어요."), el("p","muted small","모의고사를 보면 AI가 고친 문장이 여기에 카드로 쌓여요. 자주 틀리는 실수가 맨 앞에 나와요."));
    const b=el("button","btn primary","모의고사 보러 가기"); b.type="button"; b.onclick=()=>go("home"); p.append(b); app.append(p); return; }
  const tc={}; for(const c of all) tc[c.type]=(tc[c.type]||0)+c.n;
  all.sort((a,b)=> (ok.includes(a.k)-ok.includes(b.k)) || (b.n-a.n) || (tc[b.type]-tc[a.type]) || String(b.at).localeCompare(String(a.at)));
  const sum=el("div","mcsum"); for(const [t,n] of Object.entries(tc).sort((a,b)=>b[1]-a[1])) sum.append(el("span","chip"+(n>=2?" hot":""),`${t} ${n}번`)); app.append(sum);
  const left=all.filter(c=>!ok.includes(c.k)).length;
  app.append(el("p","muted small",`카드 ${all.length}장 · 남은 카드 ${left}장`));
  if(MC_I>=all.length) MC_I=0; const c=all[MC_I];
  const card=el("div","panel mccard"); const top=el("div","mctop"); top.append(el("span","chip",c.type));
  if(c.n>=2) top.append(el("span","chip hot",`같은 실수 ${c.n}번`)); else if(tc[c.type]>=2) top.append(el("span","chip warm",`이 유형 ${tc[c.type]}번`));
  if(ok.includes(c.k)) top.append(el("span","chip ok","✓ 알았어요")); card.append(top);
  card.append(el("p","muted small","틀린 부분을 고쳐서 말해 보세요"), mcMark(c.sent,c.from,"bad"));
  if(MC_FLIP){ const fixed=c.sent.replace(new RegExp(c.from.replace(/[.*+?^${}()|[\]\\]/g,"\\$&"),"i"),c.to);
    card.append(el("p","muted small","고친 문장"), mcMark(fixed,c.to,"good")); if(c.why) card.append(el("p","mcwhy",c.why));
    if(c.q) card.append(el("p","muted small","질문: "+c.q)); }
  const row=el("div","acts arrows");
  if(!MC_FLIP){ const f=el("button","btn primary","정답 보기"); f.type="button"; f.onclick=()=>{ MC_FLIP=true; render(); }; row.append(f); }
  else { const nx=()=>{ MC_FLIP=false; MC_I=(MC_I+1)%all.length; touchDay(); render(); };
    const again=el("button","nav","다시 볼래요"); again.type="button"; again.onclick=()=>{ store.set(MC_OK(),ok.filter(x=>x!==c.k)); nx(); };
    const good=el("button","btn primary","알았어요"); good.type="button"; good.onclick=()=>{ if(!ok.includes(c.k)) store.set(MC_OK(),[...ok,c.k]); nx(); };
    row.append(again,good); }
  card.append(row); app.append(card);
  if(ok.length){ const r=el("button","nav small","알았어요 표시 모두 지우기"); r.type="button"; r.onclick=()=>{ store.set(MC_OK(),[]); MC_I=0; MC_FLIP=false; render(); }; app.append(r); }
}
/* ---------- 베타: 모의고사 큐카드 — 앞면은 모의고사 Part 1에서 내가 답한 질문, 뒷면은 내 답변과 더 좋은 답변 ---------- */
let ACK=null, ACBACK=false, ACOLD=false, ACBUSY=null, ACERR="", ACLOAD=false, ACURL=null;
const acKey=()=>`bandup-askfix-${slug}`;
// 예시로 보기: 주소 끝에 ?demo=1. 화면에만 보여 주고 아무것도 저장하지 않아요.
let ACDEMO=/[?&]demo=1/.test(location.search);
const AC_SAMPLE=[
 [1,"Weather","What kind of weather do you like best?","I like sunny weather because I can go outside and I feel happy when the sky is blue. But I can't stand the hot.",
  "I like sunny weather because I can go outside, and I feel happy when the sky is blue. But I can't stand the heat.",
  "I'm a big fan of sunny days because a clear blue sky always puts me in a good mood. That said, I can't stand the heat, so spring is perfect for me.",
  [["the hot","the heat","명사 자리라서 형용사 hot 대신 heat를 써요.","단어"]],[["puts me in a good mood","기분 좋게 만들다"],["That said","그렇긴 하지만"]]],
 [1,"Weather","Does the weather affect your mood?","Yes, it does. When it rains I feel tired and I don't want to go anywhere.",
  "Yes, it does. When it rains, I feel tired and I don't want to go anywhere.",
  "Yes, definitely. On rainy days I tend to feel a bit down, and all I want to do is stay in and take it easy.",
  [],[["tend to","~하는 편이다"],["take it easy","편히 쉬다"]]],
 [1,"Mornings","What do you usually do in the morning?","I usually woke up at 7 and drink a coffee. After that I am going to school by bus.",
  "I usually wake up at 7 and drink a coffee. After that, I go to school by bus.",
  "I usually get up at around seven and grab a coffee before I do anything else. Then I catch the bus to school and listen to a podcast on the way.",
  [["woke up","wake up","평소 습관이라 현재형을 써요.","시제"],["I am going","I go","매일 하는 일은 현재형으로 말해요.","시제"]],[["grab a coffee","커피 한 잔 하다"],["on the way","가는 길에"]]]];
const AC_DEMO_M={id:"demo",at:"2026-12-25T10:00:00",answers:AC_SAMPLE.map(([part,topic,q,text,corrected,better,fx,up],i)=>({i,part,topic,q,text,fix:{corrected,better,fixes:fx.map(([from,to,why,type])=>({from,to,why,type})),upgrades:up.map(([to,ko])=>({from:"",to,ko,why:""}))}}))};
function acDemo(on){ ACDEMO=on; ACK=null; ACBACK=false; if(!on && /demo=1/.test(location.search)) history.replaceState(history.state,"",location.pathname); render(); scrollTo(0,0); }
function acCards(){
  if(ACDEMO) return AC_DEMO_M.answers.map(a=>({k:mhAKey(AC_DEMO_M,a),m:AC_DEMO_M,a,fix:a.fix,part:a.part}));
  const F=store.get(acKey(),{}), out=[];
  for(const m of mhList()) for(const a of m.answers||[]){ if((a.part||1)!==1 || !a.q || !String(a.text||"").trim()) continue;
    const k=mhAKey(m,a), srv=(MYREC||[]).find(x=>x.m===m.id);
    // 기기에 저장된 기록에 '더 좋은 답변'이 없으면 서버에 남은 첨삭에서 찾아요
    const s=srv&&((srv.fixes&&srv.fixes[a.part]&&srv.fixes[a.part].items)||[]).find(x=>x.q===a.q&&(!x.text||x.text===a.text));
    const fix=[F[k],a.fix,s].find(x=>x&&x.better) || [F[k],a.fix,s].find(x=>x&&x.corrected) || null;
    out.push({k,m,a,fix,part:a.part||1}); }
  return out;
}
async function acAsk(c){
  if(ACBUSY) return; ACBUSY=c.k; ACERR=""; render();
  try{ const r=await aiFix(c.part,[{q:c.a.q,text:c.a.text}]), it=(r.items||[])[0]; if(!it) throw new Error("failed");
    const F=store.get(acKey(),{}); F[c.k]=it; const ks=Object.keys(F); if(ks.length>200) delete F[ks[0]]; store.set(acKey(),F);
  }catch(e){ ACERR=aiErrMsg(e); }
  ACBUSY=null; if(view.tab==="cards" || (view.tab==="bm" && view.saved==="cards")) render();
}
// 카드 속 단어 고르기: 누르면 뜻이 나오고 단어장에 담아요. 바로 옆 단어를 이어 누르면 표현으로 묶여요.
let ACSEL=null;
function acSelClear(){ if(!ACSEL) return; ACSEL.ws.forEach(w=>{ w.b.classList.remove("on"); if(w.gp) w.gp.classList.remove("on"); }); ACSEL.info.remove(); ACSEL=null; }
function acWords(text,ups,exOf){
  const p=el("p","aitxt acwords"), ws=[], low=text.toLowerCase(), marks=[];
  for(const u of ups||[]){ const i=low.indexOf(String(u.to||"").toLowerCase()); if(!u.to||i<0||marks.some(m=>i<m.e&&i+u.to.length>m.i)) continue; marks.push({i,e:i+u.to.length,u}); }
  let at=0; for(const m of text.matchAll(/[\p{L}\p{N}]+(?:['’\-][\p{L}\p{N}]+)*/gu)){ const s=m.index, e=s+m[0].length; let gp=null;
    const mk=marks.find(x=>s<x.e&&e>x.i); if(s>at){ const gap=text.slice(at,s); gp=el("span","acg"+(mk&&at>mk.i&&at<mk.e?" acmk":""),gap); p.append(gp); }
    const b=el("span","acw"+(mk?" acmk":""),m[0]); b.setAttribute("role","button"); b.tabIndex=0; b.onkeydown=e=>{ if(e.key==="Enter"||e.key===" "){ e.preventDefault(); b.click(); } }; const w={b,s,e,mk,gp}, n=ws.length; ws.push(w); b.onclick=()=>pick(n); p.append(b); at=e; }
  if(at<text.length) p.append(document.createTextNode(text.slice(at)));
  const range=mk=>{ const L=ws.map((w,i)=>w.mk===mk?i:-1).filter(i=>i>=0); return [L[0],L[L.length-1]]; };
  function pick(n){ const S=ACSEL&&ACSEL.ws===ws? ACSEL : null; let a=n, z=n;
    if(S && n===S.a-1){ a=n; z=S.z; } else if(S && n===S.z+1){ a=S.a; z=n; }
    else if(S && S.a===S.z && n===S.a) return acSelClear();
    else if(S && n===S.a && S.z>S.a && !S.mk){ a=S.a+1; z=S.z; } else if(S && n===S.z && S.z>S.a && !S.mk){ a=S.a; z=S.z-1; }
    else if(ws[n].mk && !(S&&S.mk===ws[n].mk)) [a,z]=range(ws[n].mk);
    show(a,z); }
  function show(a,z){ acSelClear(); const mk=ws[a].mk&&ws[a].mk===ws[z].mk&&range(ws[a].mk).join()===[a,z].join()? ws[a].mk : null;
    const w=text.slice(ws[a].s,ws[z].e).replace(/’/g,"'").replace(/\s+/g," "), info=el("div","aiupinfo acinfo"), ko=el("p","aiupko",mk&&mk.u.ko||"뜻을 찾는 중…"), ab=el("button","addvoc"); let R=null;
    ACSEL={ws,a,z,mk,info}; ws.slice(a,z+1).forEach((x,i)=>{ x.b.classList.add("on"); if(i&&x.gp) x.gp.classList.add("on"); });
    const hd=el("div","aihd"); hd.append(el("b",null,w), speakBtn(w,"고른 표현 듣기")); info.append(hd,ko); if(mk&&mk.u.why) info.append(el("p","aiwhy",mk.u.why));
    const has=()=>vocAll().some(x=>String(x.w).toLowerCase()===w.toLowerCase()), paint=()=>{ ab.disabled=has(); ab.textContent=has()? "✓ 단어장에 있어요" : "+ 단어장에 추가"; };
    ab.type="button"; paint(); ab.onclick=()=>{ const t=mk&&mk.u.ko||R&&R.ko||""; const ok=t? vocAddKo(w,t,exOf(w)) : vocQuickAdd(w,""); 
      if(ok&&t&&R&&R.base){ const key=`bandup-myvoc-${slug}`, m=store.get(key,[]), y=m[m.length-1]; if(y&&y.w===w){ y.base=R.base; y.form=R.form; store.set(key,m); } }
      if(!has()) toast("단어장을 저장하지 못했어요.",false); paint(); };
    info.append(ab, el("p","muted small","옆 단어를 이어서 누르면 표현으로 묶여요")); p.after(info);
    if(!(mk&&mk.u.ko)) Promise.resolve(vocLookup(w)).catch(()=>null).then(x=>{ R=x; ko.textContent=x&&x.ko||"뜻을 찾지 못했어요. 단어장에서 직접 적을 수 있어요."; }); }
  return p;
}
// 단어장 예문은 틀린 문장이 아니라 고친 문장에서 가져와요
function acEx(f,w){ for(const t of [f&&f.better,f&&f.corrected]){ const x=String(t||"").split(/(?<=[.!?])\s+/).find(x=>x.toLowerCase().includes(w.toLowerCase())); if(x) return x.trim(); } return ""; }
function renderAskCards(app,savedOnly=false){
  ACSEL=null;
  if(!savedOnly) pageHead(app,"큐카드","모의고사 Part 1에서 내가 답한 질문이에요.");
  if(ACDEMO){ const n=el("div","acdemo"); n.append(el("span",null,"예시 모의고사로 보는 화면이에요")); const x=el("button","linkbtn","내 카드로 돌아가기"); x.type="button"; x.onclick=()=>acDemo(false); n.append(x); app.append(n); }
  if(!ACDEMO && (!MH || (D.sendRec && !MYREC))){
    app.append(el("p","muted","불러오는 중…"));
    if(!ACLOAD){ ACLOAD=true; Promise.all([MH? MH : mhAll(), D.sendRec? loadMyRec() : null]).then(([l])=>{ MH=l; if(!MYREC) MYREC=[]; ACLOAD=false; if(view.tab==="cards" || (view.tab==="bm" && view.saved==="cards")) render(); }); }
    return; }
  const ids=savedOnly? new Set(cbmList()) : null, all=ids? acCards().filter(c=>ids.has(mockBookmarkId(c))) : acCards();
  if(savedOnly && !all.length){ app.append(el("p","muted small","이 기기에서 저장된 답변을 찾을 수 없어요.")); return; }
  const foot=()=>{ if(savedOnly || ACDEMO || !(D.cards||[]).length) return; const b=el("button","linkbtn acold","수업 큐카드 보기 ›"); b.type="button"; b.onclick=()=>{ ACOLD=true; render(); scrollTo(0,0); }; app.append(b); };
  if(!all.length){ const p=el("div","panel"); p.append(el("p",null,"아직 카드가 없어요."), el("p","muted small","모의고사 Part 1에 답하면 그 질문이 여기에 카드로 쌓여요."));
    const b=el("button","btn primary","모의고사 보러 가기"); b.type="button"; b.onclick=()=>go("home"); p.append(b); app.append(p); foot(); return; }
  const list=all;
  let i=Math.max(0,list.findIndex(c=>c.k===ACK)); const c=list[i], a=c.a; ACK=c.k;
  const move=d=>{ const n=i+d; if(n<0||n>=list.length) return; ACK=list[n].k; ACBACK=false; ACERR=""; if(!ACDEMO) touchDay(); render(); };
  const card=el("div","accard"+(ACBACK?" isback":"")); card.tabIndex=0; card.setAttribute("role","group"); card.setAttribute("aria-label",ACBACK?"답변 면":"질문 면");
  const top=el("div","actop"); top.append(el("span","mpart",`Part ${c.part}`+(c.part===1&&a.topic? ` · ${a.topic}` : "")), askBookmark(c)); card.append(top);
  const flip=()=>{ if(card.classList.contains("turn")) return; const done=()=>{ ACBACK=!ACBACK; ACERR=""; render(); const n=document.querySelector(".accard"); if(n){ n.classList.add("land"); n.focus({preventScroll:true}); } };
    if(matchMedia("(prefers-reduced-motion:reduce)").matches) return done(); card.classList.add("turn"); setTimeout(done,150); };
  if(!ACBACK){ const q=el("p","acq",a.q); if(a.q.length>120) q.classList.add("long"); card.append(q, el("p","achint","먼저 소리 내어 답해 보고, 카드를 누르세요")); }
  else {
    const ex=w=>acEx(c.fix,w)||(a.q.toLowerCase().includes(w.toLowerCase())? a.q : ""); const qq=acWords(a.q,null,ex); qq.classList.add("acqs"); const qb=el("div","acsec"); qb.append(qq); card.append(qb);
    const me=el("div","acsec"); me.append(el("span","ailab","내 답변"), acWords(a.text,null,ex)); card.append(me);
    if(a.blob||a.url){ const au=document.createElement("audio"); au.controls=true; au.preload="none"; if(ACURL) URL.revokeObjectURL(ACURL); ACURL=a.blob? URL.createObjectURL(a.blob) : null; au.src=ACURL||a.url; card.append(au); }
    const f=c.fix, best=f&&(f.better||f.corrected);
    if(best){ const ups=Array.isArray(f.upgrades)? f.upgrades : [], bt=el("div","acsec acbest"), hd=el("div","aihd");
      hd.append(el("span","ailab",f.better?"더 좋은 답변":"고친 답변"), speakBtn(best,"더 좋은 답변 듣기")); bt.append(hd, acWords(best,f.better?ups:null,ex));
      if(f.better&&ups.length) bt.append(el("p","muted small","형광은 배우면 좋은 표현이에요")); card.append(bt); }
    if(!f || !f.better){ const b=el("button","btn"+(best?"":" primary"), ACBUSY===c.k? "만드는 중이에요…" : "더 좋은 답변 받기"); b.type="button"; b.disabled=!!ACBUSY; b.onclick=()=>acAsk(c); card.append(b); if(ACERR) card.append(el("p","aierr",ACERR)); }
    const fx=(f&&f.fixes)||[]; if(fx.length){ const d=el("details","acfix"), ul=el("ul","ailist"); d.append(el("summary",null,`고친 곳 ${fx.length}개 보기`));
      for(const x of fx){ const li=el("li"), ch=el("p","aich"); ch.append(el("del",null,x.from||""), document.createTextNode(" → "), el("ins",null,x.to||"")); if(x.type){ const t=el("span","aitag",x.type); t.style.setProperty("--c",TCOL[x.type]||"var(--blue)"); li.append(t); } li.append(ch); if(x.why) li.append(el("p","aiwhy",x.why)); ul.append(li); }
      d.append(ul); card.append(d); }
    const nt=mhNote(c.m,a); if(nt){ const n=el("div","recnote"); n.append(el("b",null,"💬 선생님 피드백"), el("p",null,nt)); card.append(n); }
    card.append(el("p","achint","단어를 누르면 단어장에 담을 수 있어요\n빈 곳을 누르면 질문으로 돌아가요"));
  }
  card.onclick=e=>{ if(e.target.closest("button,a,audio,summary,details,.aiupinfo,.acwords") || String(getSelection()).length) return; flip(); };
  card.onkeydown=e=>{ if(e.target===card && (e.key==="Enter"||e.key===" ")){ e.preventDefault(); flip(); } };
  let sx=null, sy=0; card.addEventListener("touchstart",e=>{ sx=e.touches[0].clientX; sy=e.touches[0].clientY; },{passive:true});
  card.addEventListener("touchend",e=>{ if(sx==null) return; const dx=e.changedTouches[0].clientX-sx, dy=e.changedTouches[0].clientY-sy; sx=null; if(Math.abs(dx)>60 && Math.abs(dx)>Math.abs(dy)*1.5) move(dx<0?1:-1); },{passive:true});
  app.append(card);
  const nav=el("div","acnav"), pv=el("button","btn","이전"), nx=el("button","btn","다음"); pv.type=nx.type="button"; pv.disabled=i===0; nx.disabled=i===list.length-1; pv.onclick=()=>move(-1); nx.onclick=()=>move(1);
  nav.append(pv, el("span","muted",`${i+1} / ${list.length}`), nx); app.append(nav); foot();
}
/* ---------- 라이팅 필사 타자 (학생 파일 "typing": true) — monkeytype 처럼 모범답안 위에 덮어 치기 ---------- */
let WR=null, tpTab="t1", tpState=null, tpAdd=false, tpType="all";
const tpTypeName=it=>{ const L=(WR&&WR.types&&WR.types[String(it.task)])||[]; const f=L.find(x=>x[0]===it.type); return f? f[1] : ""; };
const tpMine=()=>store.get(`bandup-tpmine-${slug}`,[]), tpHist=()=>store.get(`bandup-tp-${slug}`,{});
const tpNorm=t=>String(t||"").replace(/[‘’]/g,"'").replace(/[“”]/g,'"').replace(/[–—]/g,"-").replace(/ /g," ").replace(/\r/g,"").split(/\n\s*\n|\n/).map(p=>p.trim().replace(/\s+/g," ")).filter(Boolean).join("\n");
const tpWords=t=>t.split(/\s+/).filter(Boolean).length;
function renderTyping(app){
  if(tpState) return renderTypingRun(app);
  pageHead(app,"라이팅 필사","IELTS 모범답안을 그대로 따라 치면서 문장 구조와 표현을 손에 익혀요.");
  if(!WR){ fetch("data/writing.json",{cache:"no-cache"}).then(r=>r.ok?r.json():{items:[]}).catch(()=>({items:[]})).then(j=>{ WR=j; if(view.tab==="typing") render(); }); app.append(el("p","muted","불러오는 중…")); return; }
  const mine=tpMine(), H=tpHist();
  const seg=el("div","modeseg"); seg.setAttribute("role","tablist"); if(D.tpLite) seg.style.gridTemplateColumns="repeat(2,1fr)";
  if(D.tpLite && tpTab==="mine") tpTab="t1";
  for(const [k,l,n] of [["t1",D.tpLite?"Task 1":"Task 1 · 그래프",WR.items.filter(x=>x.task===1).length],["t2",D.tpLite?"Task 2":"Task 2 · 에세이",WR.items.filter(x=>x.task===2).length],...(D.tpLite?[]:[["mine","내가 넣은 글",mine.length]])]){
    const b=el("button"); b.type="button"; b.setAttribute("role","tab"); b.setAttribute("aria-selected",String(tpTab===k)); b.append(el("b",null,l), el("span",null,`${n}편`)); b.onclick=()=>{ tpTab=k; tpAdd=false; tpType="all"; render(); }; seg.append(b); }
  app.append(seg);
  let list= tpTab==="mine"? mine.map(x=>({...x,task:0})) : WR.items.filter(x=>x.task===(tpTab==="t1"?1:2));
  if(tpTab!=="mine" && WR.types){ const tk=tpTab==="t1"?"1":"2"; const chips=el("div","pchips tp-types"); const mk=(k,l,n)=>{ const b=el("button",null,l); b.type="button"; b.append(el("small",null,String(n))); b.setAttribute("aria-pressed",String(tpType===k)); b.onclick=()=>{ tpType=k; render(); }; chips.append(b); };
    mk("all","전체",list.length); WR.types[tk].forEach(([k,l])=>{ const n=list.filter(x=>x.type===k).length; if(n) mk(k,l,n); }); app.append(chips);
    if(tpType!=="all" && list.some(x=>x.type===tpType)) list=list.filter(x=>x.type===tpType); }
  if(tpTab==="mine"){
    const ab=el("button","btn"+(tpAdd?"":" primary"), tpAdd? "닫기" : "+ 글 직접 넣기"); ab.type="button"; ab.onclick=()=>{ tpAdd=!tpAdd; render(); }; app.append(ab);
    if(tpAdd){ const f=el("form","tp-add"); const ti=el("input"); ti.placeholder="제목 (예: Task 2 · Technology)"; ti.id="tp-title"; const ta=el("textarea"); ta.id="tp-body"; ta.placeholder="따라 칠 영어 글을 붙여 넣으세요. 문단은 줄을 바꿔서 나눠요."; ta.rows=8;
      const sb=el("button","btn primary","저장"); sb.type="submit"; f.append(ti,ta,sb);
      f.onsubmit=e=>{ e.preventDefault(); const txt=tpNorm(ta.value); if(tpWords(txt)<5){ ta.focus(); return; } const L=tpMine(); L.unshift({id:"m"+Date.now().toString(36), title:ti.value.trim()||txt.split(" ").slice(0,6).join(" ")+"…", text:txt}); store.set(`bandup-tpmine-${slug}`,L); tpAdd=false; render(); };
      app.append(f); setTimeout(()=>ti.focus(),50); }
    if(!list.length && !tpAdd) app.append(el("p","muted small","선생님께 받은 모범답안이나 내가 쓴 글을 붙여 넣으면 여기서 따라 칠 수 있어요. 이 폰에만 저장돼요."));
  }
  const box=el("div","box list2");
  list.forEach(it=>{ const h=H[it.id]; const sub=(it.type? tpTypeName(it)+" · " : "")+`${tpWords(tpNorm(it.text))}단어`+(h? ` · 최고 ${h.best} WPM · ${h.acc}% · ${h.n}번`:" · 아직 안 침");
    const r=listRow(LIC.mock, it.title, sub, ()=>{ tpState={item:it}; render(); window.scrollTo(0,0); });
    if(it.task===0){ const x=el("button","btn small danger","삭제"); x.type="button"; x.onclick=e=>{ e.stopPropagation(); if(x.dataset.c!=="1"){ x.dataset.c="1"; x.textContent="정말 삭제"; setTimeout(()=>{x.dataset.c="";x.textContent="삭제";},3000); return; } store.set(`bandup-tpmine-${slug}`,tpMine().filter(y=>y.id!==it.id)); render(); }; const w=el("div","tp-row"); w.append(r,x); box.append(w); }
    else box.append(r); });
  if(list.length) app.append(box);
  if(tpTab!=="mine") app.append(el("p","muted small",WR.note||""));
}
/* IELTS 시험지 형식 문제 박스 + 그래프(SVG) */
const WR_PAL=["#2f3a4f","#7d8aa3","#c3cad8","#5b8c85","#d9a441","#9e6b8f"];
function wrSvg(tag,attrs,kids){ const e=document.createElementNS("http://www.w3.org/2000/svg",tag); for(const k in attrs) e.setAttribute(k,attrs[k]); (kids||[]).forEach(c=>e.append(c)); return e; }
function wrTxt(x,y,t,a){ const e=wrSvg("text",Object.assign({x,y,"font-size":11,fill:"#222"},a||{})); e.textContent=t; return e; }
function wrBar(c){ const W=340,H=230,L=40,B=50,T=10,R=8; const n=c.cats.length, m=c.series.length; const max=Math.max(...c.series.flatMap(s=>s.vals)); const step=max>1000? Math.pow(10,Math.floor(Math.log10(max)))/2 : max>20? (max>60?20:10) : (max>8?2:1); const top=Math.ceil(max/step)*step||1;
  const s=wrSvg("svg",{viewBox:`0 0 ${W} ${H+ (m>1?18:0)}`,class:"wr-svg",role:"img","aria-label":c.title});
  const ph=H-B-T, pw=W-L-R;
  for(let v=0; v<=top+1e-9; v+=step){ const y=T+ph-(v/top)*ph; s.append(wrSvg("line",{x1:L,x2:W-R,y1:y,y2:y,stroke:"#ddd"})); s.append(wrTxt(L-4,y+3,(v>=1000? (v/1000)+"k" : String(+v.toFixed(1)))+(c.unit||""),{"text-anchor":"end","font-size":9,fill:"#555"})); }
  const gw=pw/n, bw=Math.min(22,(gw-8)/m);
  c.cats.forEach((cat,i)=>{ const gx=L+i*gw+(gw-bw*m)/2; c.series.forEach((sr,j)=>{ const v=sr.vals[i]; const h=(v/top)*ph; s.append(wrSvg("rect",{x:gx+j*bw,y:T+ph-h,width:bw-1.5,height:h,fill:WR_PAL[j%WR_PAL.length]})); });
    const lab=wrTxt(L+i*gw+gw/2,T+ph+12,cat,{"text-anchor":"middle","font-size":9}); if(cat.length>10){ lab.setAttribute("transform",`rotate(-28 ${L+i*gw+gw/2} ${T+ph+12})`); lab.setAttribute("text-anchor","end"); } s.append(lab); });
  s.append(wrSvg("line",{x1:L,x2:W-R,y1:T+ph,y2:T+ph,stroke:"#555"}));
  if(m>1){ let x=L; c.series.forEach((sr,j)=>{ s.append(wrSvg("rect",{x,y:H+4,width:10,height:10,fill:WR_PAL[j%WR_PAL.length]})); s.append(wrTxt(x+14,H+13,sr.name,{"font-size":10})); x+=24+sr.name.length*6; }); }
  return s; }
function wrLine(c){ const W=340,H=220,L=40,B=34,T=10,R=12; const n=c.cats.length, m=c.series.length; const all=c.series.flatMap(x=>x.vals); const max=Math.max(...all); const step= max>60?20: max>20?10: max>8?2:1; const top=Math.ceil(max/step)*step||1;
  const s=wrSvg("svg",{viewBox:`0 0 ${W} ${H+(m>1?18*Math.ceil(m/2):0)}`,class:"wr-svg",role:"img","aria-label":c.title}); const ph=H-B-T, pw=W-L-R;
  for(let v=0; v<=top+1e-9; v+=step){ const y=T+ph-(v/top)*ph; s.append(wrSvg("line",{x1:L,x2:W-R,y1:y,y2:y,stroke:"#ddd"})); s.append(wrTxt(L-4,y+3,String(+v.toFixed(1))+(c.unit||""),{"text-anchor":"end","font-size":9,fill:"#555"})); }
  const X=i=> n>1? L+12+i*(pw-24)/(n-1) : L+pw/2;
  c.cats.forEach((cat,i)=>s.append(wrTxt(X(i),T+ph+14,cat,{"text-anchor":"middle","font-size":10})));
  s.append(wrSvg("line",{x1:L,x2:W-R,y1:T+ph,y2:T+ph,stroke:"#555"}));
  // 선은 시리즈별, x축은 연도(cats가 연도일 때) — 여기선 행=시리즈, 열=연도
  c.series.forEach((sr,j)=>{ const pts=sr.vals.map((v,i)=>[X(i),T+ph-(v/top)*ph]); s.append(wrSvg("polyline",{points:pts.map(p=>p.join(",")).join(" "),fill:"none",stroke:WR_PAL[j%WR_PAL.length],"stroke-width":2.2})); pts.forEach(p=>s.append(wrSvg("circle",{cx:p[0],cy:p[1],r:3,fill:WR_PAL[j%WR_PAL.length]}))); });
  if(m>1){ c.series.forEach((sr,j)=>{ const x=L+(j%2)*150, y=H+4+Math.floor(j/2)*18; s.append(wrSvg("rect",{x,y,width:10,height:10,fill:WR_PAL[j%WR_PAL.length]})); s.append(wrTxt(x+14,y+9,sr.name,{"font-size":10})); }); }
  return s; }
function wrPie(c){ const s=wrSvg("svg",{viewBox:"0 0 340 200",class:"wr-svg",role:"img","aria-label":c.title}); const cx=78,cy=100,r=72; const tot=c.vals.reduce((a,b)=>a+b,0); let a0=-Math.PI/2;
  c.vals.forEach((v,i)=>{ const a1=a0+v/tot*2*Math.PI; const x0=cx+r*Math.cos(a0),y0=cy+r*Math.sin(a0),x1=cx+r*Math.cos(a1),y1=cy+r*Math.sin(a1); s.append(wrSvg("path",{d:`M${cx},${cy} L${x0},${y0} A${r},${r} 0 ${a1-a0>Math.PI?1:0} 1 ${x1},${y1} Z`,fill:WR_PAL[i%WR_PAL.length],stroke:"#fff","stroke-width":1.5}));
    const am=(a0+a1)/2; s.append(wrTxt(cx+r*0.62*Math.cos(am),cy+r*0.62*Math.sin(am)+4,(c.unit===""? String(v) : v+"%"),{"text-anchor":"middle","font-size":10,fill:i<2?"#fff":"#222","font-weight":700})); a0=a1; });
  c.cats.forEach((cat,i)=>{ const y=40+i*22; s.append(wrSvg("rect",{x:160,y:y-9,width:11,height:11,fill:WR_PAL[i%WR_PAL.length]})); s.append(wrTxt(175,y,cat.length>30? cat.slice(0,29)+"…" : cat,{"font-size":9.5})); });
  return s; }
function wrTable(rows){ const tb=el("table","tp-table"); rows.forEach((row,i)=>{ const tr=el("tr"); row.forEach(x=>tr.append(el(i?"td":"th",null,x))); tb.append(tr); }); return tb; }
function wrChart(it){ const c=it.chart; const box=el("div","wr-chart");
  const one=(p)=>{ const f=el("figure","wr-fig"); if(p.title) f.append(el("figcaption",null,p.title));
    if(p.type==="bar") f.append(wrBar(p)); else if(p.type==="line") f.append(wrLine({title:p.title,unit:p.unit,cats:p.series.map(x=>x.name),series:p.cats.map((cat,i)=>({name:cat,vals:p.series.map(x=>x.vals[i])}))})); else if(p.type==="pie") f.append(wrPie(p)); else if(p.type==="process"){ const ol=el("ol","wr-steps"); p.steps.forEach(x=>ol.append(el("li",null,x))); f.append(ol); } else f.append(wrTable(p.rows||it.table)); return f; };
  if(!c){ if(it.table) box.append(wrTable(it.table)); return box; }
  if(c.row) box.classList.add("row2"); (c.type==="multi"? c.parts : [c]).forEach(p=>box.append(one(p))); return box; }
function wrExamBox(it){ const b=el("div","wr-exam notranslate"); b.setAttribute("translate","no");
  b.append(el("h3",null, it.task===1? "WRITING TASK 1" : "WRITING TASK 2"), el("p",null, it.task===1? "You should spend about 20 minutes on this task." : "You should spend about 40 minutes on this task."));
  if(it.task===1){ const m=it.prompt.split(/(?=Summarise the information)/); b.append(el("p","wr-q",m[0].trim())); if(m[1]) b.append(el("p",null,m[1].trim())); b.append(el("p",null,"Write at least 150 words.")); b.append(wrChart(it)); }
  else { b.append(el("p",null,"Write about the following topic:")); b.append(el("p","wr-q",it.prompt)); b.append(el("p",null,"Give reasons for your answer and include any relevant examples from your own knowledge or experience.")); b.append(el("p",null,"Write at least 250 words.")); }
  return b; }
function renderTypingBlank(app){ // 백지 연습: 문제 보고 내 답안 직접 쓰기 (기본 화면)
  const it=tpState.item; const key=`bandup-tpdraft-${slug}-${it.id}`;
  const top=el("div","tp-top"); const back=el("button","linkbtn","‹ 목록"); back.type="button"; back.onclick=()=>{ tpState=null; render(); };
  const live=el("div","tp-live"); const lw=el("b",null,"0"), lt=el("b",null,"0:00"); const goal= it.task===1? 150 : it.task===2? 250 : 0; const lim= it.task===1? 20 : it.task===2? 40 : 0;
  live.append(lw, el("span",null, goal? ` / ${goal} words · ` : " words · "), lt, el("span",null, lim? ` / ${lim}:00` : ""));
  top.append(back,live); app.append(top);
  app.append(el("h2","tp-title",it.title));
  const modes=el("div","tp-modes"); const b1=el("button","btn primary","✍️ 백지 연습"); b1.type="button"; b1.disabled=true; const b2=el("button","btn","⌨️ 필사하기"); b2.type="button"; b2.onclick=()=>{ tpState.copy=true; render(); window.scrollTo(0,0); }; modes.append(b1,b2); app.append(modes);
  if(WR && WR.templates && it.task){ const tp= it.task===1? WR.templates.t1 : WR.templates[it.type]; if(tp){ const tb=el("div","tp-tpl notranslate"); tb.setAttribute("translate","no"); tb.append(el("b",null,(tpTypeName(it)||"")+" · 구조 템플릿"), el("p",null,tp)); app.append(tb); } }
  if(it.prompt){ const d=el("details","tp-prompt"); d.open=!tpState.hideQ; d.ontoggle=()=>{ tpState.hideQ=!d.open; }; d.append(el("summary",null,"문제 (시험지)"), wrExamBox(it)); app.append(d); }
  const ta=el("textarea","tp-blank notranslate"); ta.setAttribute("translate","no"); ta.spellcheck=false; ta.setAttribute("autocorrect","off"); ta.setAttribute("autocapitalize","sentences"); ta.placeholder="여기에 내 답안을 영어로 써 보세요. 쓴 내용은 이 폰에 자동 저장돼요.";
  const dr=store.get(key,null); if(dr){ ta.value=dr.t||""; } app.append(ta);
  let t0=dr&&dr.sec? Date.now()-dr.sec*1000 : null, tick=null;
  const fmt=x=>`${Math.floor(x/60)}:${String(Math.floor(x%60)).padStart(2,"0")}`;
  const upd=()=>{ const n=tpWords(ta.value); lw.textContent=n; lw.classList.toggle("ok", goal && n>=goal); const sec=t0? (Date.now()-t0)/1000 : 0; lt.textContent=fmt(sec); lt.classList.toggle("over", lim && sec>lim*60); };
  ta.addEventListener("input",()=>{ if(!t0 && ta.value){ t0=Date.now(); } if(!tick && t0) tick=setInterval(()=>{ if(!document.body.contains(ta)){ clearInterval(tick); return; } upd(); },1000); upd(); store.set(key,{t:ta.value, sec:t0? Math.round((Date.now()-t0)/1000):0, at:today()}); });
  upd(); if(t0 && !tick) tick=setInterval(()=>{ if(!document.body.contains(ta)){ clearInterval(tick); return; } upd(); },1000);
  const acts=el("div","tp-acts"); const show=el("button","btn","모범답안 보기"); show.type="button"; const clr=el("button","btn","지우고 새로 쓰기"); clr.type="button"; acts.append(show,clr); app.append(acts);
  const model=el("div","tp-model notranslate"); model.setAttribute("translate","no"); model.hidden=true; T_SPLIT(tpNorm(it.text)).forEach(pp=>model.append(el("p",null,pp))); app.append(model);
  show.onclick=()=>{ model.hidden=!model.hidden; show.textContent= model.hidden? "모범답안 보기" : "모범답안 숨기기"; if(!model.hidden) model.scrollIntoView({behavior:"smooth",block:"start"}); };
  clr.onclick=()=>{ if(clr.dataset.c!=="1"){ clr.dataset.c="1"; clr.textContent="정말 지울까요?"; setTimeout(()=>{ clr.dataset.c=""; clr.textContent="지우고 새로 쓰기"; },3000); return; } store.set(key,null); clearInterval(tick); render(); };
}
const T_SPLIT=t=>t.split("\n");
function renderTypingRun(app){
  if(!tpState.copy) return renderTypingBlank(app);
  const it=tpState.item, T=tpNorm(it.text);
  const top=el("div","tp-top"); const back=el("button","linkbtn","‹ 목록"); back.type="button"; back.onclick=()=>{ tpState=null; render(); };
  const live=el("div","tp-live"); const lw=el("b","tp-wpm","0"), la=el("b","tp-acc","100%"), lt=el("b","tp-time","0:00");
  live.append(el("span",null,"WPM "),lw,el("span",null," · 정확도 "),la,el("span",null," · "),lt);
  top.append(back,live); app.append(top);
  app.append(el("h2","tp-title",it.title));
  { const modes=el("div","tp-modes"); const b1=el("button","btn","✍️ 백지 연습"); b1.type="button"; b1.onclick=()=>{ tpState.copy=false; render(); window.scrollTo(0,0); }; const b2=el("button","btn primary","⌨️ 필사하기"); b2.type="button"; b2.disabled=true; modes.append(b1,b2); app.append(modes); }
  if(WR && WR.templates && it.task){ const tp= it.task===1? WR.templates.t1 : WR.templates[it.type]; if(tp){ const tb=el("div","tp-tpl notranslate"); tb.setAttribute("translate","no"); tb.append(el("b",null,(tpTypeName(it)||"")+" · 구조 템플릿"), el("p",null,tp)); app.append(tb); } }
  if(it.prompt){ const d=el("details","tp-prompt"); d.open=!tpState.hideQ; d.ontoggle=()=>{ tpState.hideQ=!d.open; }; d.append(el("summary",null,"문제 (시험지)"), wrExamBox(it)); app.append(d); }
  const wrap=el("div","tp-wrap notranslate"); wrap.setAttribute("translate","no");
  const txt=el("div","tp-text"); const spans=[];
  for(const ch of T){ if(ch==="\n"){ const s=el("span","tp-c tp-nl"," "); spans.push(s); txt.append(s, el("span","tp-br")); } else { const s=el("span","tp-c",ch); spans.push(s); txt.append(s); } }
  const ta=el("textarea","tp-input"); ta.setAttribute("autocapitalize","off"); ta.setAttribute("autocomplete","off"); ta.setAttribute("autocorrect","off"); ta.spellcheck=false; ta.setAttribute("aria-label","여기에 따라 치세요");
  wrap.append(txt,ta); app.append(wrap);
  const hint=el("p","muted small tp-hint","글자를 누르고 그대로 따라 치세요. 문단이 바뀌는 곳은 스페이스로 넘어가요."); app.append(hint);
  const acts=el("div","tp-acts"); const rs=el("button","btn","처음부터 다시"); rs.type="button"; acts.append(rs); app.append(acts);
  const res=el("div","tp-res"); res.hidden=true; app.append(res);
  let t0=null, typed=0, errs=0, prev="", done=false, tick=null;
  const target=T.replace(/\n/g," ");
  const fmt=s=>`${Math.floor(s/60)}:${String(Math.floor(s%60)).padStart(2,"0")}`;
  const stat=()=>{ const sec=t0? (Date.now()-t0)/1000 : 0; let ok=0; for(let i=0;i<prev.length;i++) if(prev[i]===target[i]) ok++; const wpm= sec>2? Math.round(ok/5/(sec/60)) : 0; const acc= typed? Math.max(0,Math.round((typed-errs)/typed*100)) : 100; return {sec,wpm,acc,ok}; };
  const showLive=()=>{ const s=stat(); lw.textContent=s.wpm; la.textContent=s.acc+"%"; lt.textContent=fmt(s.sec); };
  const paint=(from,to)=>{ for(let i=from;i<to && i<spans.length;i++){ const s=spans[i]; s.classList.remove("ok","bad","cur"); if(i<prev.length) s.classList.add(prev[i]===target[i]?"ok":"bad"); } };
  const caret=()=>{ txt.querySelectorAll(".tp-c.cur").forEach(s=>s.classList.remove("cur")); const c=spans[Math.min(prev.length,spans.length-1)]; if(c && !done){ c.classList.add("cur"); const r=c.getBoundingClientRect(); if(r.top<80 || r.bottom>innerHeight-160) c.scrollIntoView({block:"center",behavior:"smooth"}); } };
  const finish=()=>{ done=true; clearInterval(tick); ta.blur(); const s=stat(); const H=tpHist(); const h=H[it.id]||{best:0,n:0}; const isBest=s.wpm>h.best; H[it.id]={best:Math.max(h.best,s.wpm), acc:s.acc, last:s.wpm, n:(h.n||0)+1, at:today()}; store.set(`bandup-tp-${slug}`,H);
    res.hidden=false; res.textContent=""; const g=el("div","tp-big"); for(const [v,l] of [[s.wpm,"WPM"],[s.acc+"%","정확도"],[fmt(s.sec),"시간"]]){ const c=el("div"); c.append(el("b",null,String(v)), el("span",null,l)); g.append(c); }
    res.append(el("h3",null,isBest? "🎉 최고 기록이에요!" : "다 쳤어요!"), g, el("p","muted small",`${tpWords(T)}단어 · 이 글 최고 기록 ${H[it.id].best} WPM · ${H[it.id].n}번째`));
    const again=el("button","btn primary","한 번 더 치기"); again.type="button"; again.onclick=()=>render(); const bl=el("button","btn","목록으로"); bl.type="button"; bl.onclick=()=>{ tpState=null; render(); }; const ra=el("div","tp-acts"); ra.append(again,bl); res.append(ra); res.scrollIntoView({behavior:"smooth",block:"center"}); };
  ta.addEventListener("input",()=>{ if(done){ ta.value=prev; return; } let v=ta.value.replace(/\n/g," ").replace(/[‘’]/g,"'").replace(/[“”]/g,'"'); if(v.length>target.length) v=v.slice(0,target.length); ta.value=v;
    if(!t0 && v.length){ t0=Date.now(); tick=setInterval(showLive,500); }
    if(v.length>prev.length){ for(let i=prev.length;i<v.length;i++){ typed++; if(v[i]!==target[i]) errs++; } }
    const lo=Math.min(prev.length,v.length), hi=Math.max(prev.length,v.length); const old=prev; prev=v; paint(Math.max(0,lo-1),hi+1); caret(); showLive();
    if(v.length===target.length && v===target) finish(); else if(v.length===target.length) finish(); });
  wrap.onclick=()=>ta.focus();
  rs.onclick=()=>render();
  caret(); setTimeout(()=>{ try{ ta.focus({preventScroll:true}); }catch(_){ ta.focus(); } },80);
}
function renderIdeas(app){
  pageHead(app,"아이디어","스피킹 답변에 쓸 재료를 Part별로 모았어요.");
  const seg=el("div","modeseg"); seg.setAttribute("role","tablist");
  const n1=P1Q? P1Q.topics.reduce((b,t)=>b+t.qs.length,0) : 0;
  const n2=(P2&&!D.noP2? P2.items.length : 0)+(P2X? P2X.items.length : 0), n3=P3? P3.items.reduce((a,s)=>a+s.qs.length,0) : 0;
  const segs=[["p1","Part 1",`질문 ${n1}개`],["p2","Part 2",`주제 ${n2}개`],["p3","Part 3",`질문 ${n3}개`]]; if(D.p2save) segs.push(["sv","저장",`${svCount()}개`]); if(D.p2save) seg.classList.add("four");
  for(const [k,label,sub] of segs){
    const b=el("button"); b.type="button"; b.setAttribute("role","tab"); b.setAttribute("aria-selected",String(ideaPart===k));
    b.append(el("b",null,label), el("span",null,sub)); b.onclick=()=>{ ideaPart=k; openKey=null; render(); }; seg.append(b);
  }
  app.append(seg);
  if(ideaPart==="p1") return renderP1(app);
  if(ideaPart==="p3") return renderP3(app);
  if(ideaPart==="sv" && D.p2save) return renderSaved(app);
  renderP2(app);
}
function fold(key, head, bodyFn){
  const open=openKey===key;
  const card=el("div","idea"+(open?" open":""));
  const h=el("button","idea-h"); h.type="button"; h.setAttribute("aria-expanded",String(open));
  h.append(head, el("span","chev",open?"−":"+"));
  h.onclick=()=>{ openKey= open? null : key; if(!open) touchDay(); render(); };
  card.append(h); if(open){ const b=el("div","idea-b"); bodyFn(b); card.append(b); }
  return card;
}
/* ---------- 아이디어 진행 표시 (ideaProg 학생): 주제 접기 · 질문별 체크 · 이어서 하기 ---------- */
let ideaFilter={p1:"all",p2:"all",p3:"all"};
const ideaDoneKey=()=>`bandup-ideadone-${slug}`;
const ideaDone=()=>{ const d=store.get(ideaDoneKey(),{})||{}; return {p1:Array.isArray(d.p1)?d.p1:[], p3:Array.isArray(d.p3)?d.p3:[]}; };
const ideaLast=()=>store.get(`bandup-idealast-${slug}`,{})||{};
function ideaSetLast(part,v){ const L=ideaLast(); L[part]=v; store.set(`bandup-idealast-${slug}`,L); }
const p1Id=q=>sayKey(q), p3Id=(no,q)=>no+":"+sayKey(q); // 질문 글로 만든 ID라 순서가 바뀌어도 기록이 안 어긋나요
function ideaToggle(part,id){ const d=ideaDone(); const i=d[part].indexOf(id); if(i>=0) d[part].splice(i,1); else d[part].push(id); store.set(ideaDoneKey(),d); }
const ideaPass=(f,n,tot)=> f==="all" || (f==="todo" && n<tot) || (f==="mid" && n>0 && n<tot);
function ideaHead(app,done,total,unit,onGo,part,mid){
  const pr=el("div","p2prog iprog"); const t=el("div","p2prog-t"); t.append(el("b",null,`${done} / ${total}${unit} 연습했어요`));
  if(done<total){ const go=el("button","linkbtn","이어서 하기 ›"); go.type="button"; go.onclick=onGo; t.append(go); }
  const bar=el("div","bar"), bi=el("i"); bi.style.width=(done/Math.max(1,total)*100)+"%"; bar.append(bi); pr.append(t,bar); app.append(pr);
  if(part==="p1") p1Chips(app);
  return; const row=el("div","pchips ifilter");
  for(const [k,l] of (mid? [["all","전체"],["todo","안 한 것"],["mid","하는 중"]] : [["all","전체"],["todo","안 한 것"]])){ const b=el("button",null,l); b.type="button"; b.setAttribute("aria-pressed",String(ideaFilter[part]===k)); b.onclick=()=>{ ideaFilter[part]=k; openKey=null; render(); }; row.append(b); }
  app.append(row);
}
function ideaGo(key,id){ openKey=key; render(); setTimeout(()=>{ const c=document.getElementById(id); if(c) c.scrollIntoView({behavior:"smooth",block:"start"}); },50); }
function qList(qs,sv){
  const ul=el("ul","qlist");
  qs.forEach((q,i)=>{ const li=el("li","qrow"); li.append(el("span",null,`${i+1}. ${q}`)); if(sv){ li.classList.add("sv"); li.append(starBtn(sv.on(q),q,()=>sv.tog(q))); } ul.append(li); });
  return ul;
}
function ideaEmpty(app,f){ const e=el("div","empty"); e.append(el("p",null, f==="todo"? "전부 연습했어요! 👏" : "해당하는 주제가 없어요.")); app.append(e); }
function renderP1Prog(app){
  const dn=new Set(ideaDone().p1), T=P1Q.topics, cnt=tp=>tp.qs.filter(q=>dn.has(p1Id(q))).length;
  const total=T.length, done=T.filter(t=>cnt(t)===t.qs.length).length;
  if(ideaFilter.p1==="mid") ideaFilter.p1="all";
  ideaHead(app,done,total,"주제",()=>{ const s=Number(ideaLast().p1)||0; for(let k=0;k<T.length;k++){ const i=(s+k)%T.length; if(cnt(T[i])<T[i].qs.length){ ideaFilter.p1="all"; p1Cat="all"; ideaSetLast("p1",i); return ideaGo("p1-"+i,"p1t"+i); } } },"p1");
  let shown=0;
  T.forEach((tp,i)=>{ const n=cnt(tp), tot=tp.qs.length, key="p1-"+i; if(p1Cat!=="all" && p1CatOf(tp)!==p1Cat) return; shown++;
    const hd=el("div"); hd.append(el("b",null,tp.ko), el("span","icnt"+(n===tot?" full":""),`${tp.en} · 질문 ${tot}개`));
    const card=fold(key,hd,b=>{ b.append(qList(tp.qs,qsStar("p1",p1Id))); p1Vocab(tp,b); });
    topicChk(card,n===tot,tp.ko,()=>{ ideaTopic("p1",tp.qs.map(p1Id),n!==tot); ideaSetLast("p1",i); }); card.id="p1t"+i; card.classList.add("p1sec"); if(n===tot) card.classList.add("seen"); app.append(card); });
  if(!shown) ideaEmpty(app,ideaFilter.p1);
  app.append(el("p","muted small","참고: "+P1Q.source));
}
function p3ProgHead(app){
  const dn=new Set(ideaDone().p3), I=P3.items, cnt=it=>it.qs.filter(q=>dn.has(p3Id(it.no,q))).length;
  const total=I.length, done=I.filter(t=>cnt(t)===t.qs.length).length;
  if(ideaFilter.p3==="mid") ideaFilter.p3="all";
  ideaHead(app,done,total,"주제",()=>{ const s=Math.max(0,I.findIndex(x=>x.no===ideaLast().p3)); for(let k=0;k<I.length;k++){ const it=I[(s+k)%I.length]; if(cnt(it)<it.qs.length){ ideaFilter.p3="all"; p3CatSel="all"; ideaSetLast("p3",it.no); return ideaGo("p3-"+it.no,"p3c-"+it.no); } } },"p3");
}
function p3ProgCard(it,dn){
  const n=it.qs.filter(q=>dn.has(p3Id(it.no,q))).length, tot=it.qs.length, key="p3-"+it.no; if(openKey!==key && !ideaPass(ideaFilter.p3,n,tot)) return null;
  const hd=el("div"); hd.append(el("span","from2",(it.no>=70? `Part 2 추가 #${it.no}` : `Part 2 #${it.no}`)), el("b",null,it.topic), el("span","icnt"+(n===tot?" full":""),`질문 ${tot}개`));
  const card=fold(key,hd,b=>{ b.append(qList(it.qs,qsStar("p3",q=>p3Id(it.no,q)))); });
  topicChk(card,n===tot,it.topic,()=>{ ideaTopic("p3",it.qs.map(q=>p3Id(it.no,q)),n!==tot); ideaSetLast("p3",it.no); }); card.id="p3c-"+it.no; card.classList.add("p3sec"); if(n===tot) card.classList.add("seen"); return card;
}
function p1Vocab(tp,p){
  if(tp.vocab && tp.vocab.length){
      const vb=el("button","p1vbtn",`관련 어휘 ${tp.vocab.length}개 보기 ▾`); vb.type="button"; vb.setAttribute("aria-expanded","false");
      const vl=el("div","p1vocab"); vl.hidden=true;
      for(const [en,ko,ex] of tp.vocab){ const r=el("div","vrow"); const top=el("div","vtop"); top.append(el("b",null,en), el("span",null,ko));
        const inV=()=>vocAll().some(x=>x.w.toLowerCase()===en.toLowerCase()); const ad=el("button","vadd"); ad.type="button";
        const paint=()=>{ const on=inV(); ad.textContent=on? "✓ 단어장" : "+ 단어장"; ad.classList.toggle("done",on); ad.setAttribute("aria-label", on? en+" 단어장에 있어요" : en+" 내 단어장에 추가"); }; paint();
        ad.onclick=e=>{ e.stopPropagation(); if(inV()) return; const m=store.get(`bandup-myvoc-${slug}`,[]); m.push({w:en,ko,ex:ex||"",t:Date.now(),tried:1}); store.set(`bandup-myvoc-${slug}`,m); paint(); };
        top.append(ad); r.append(top); if(ex) r.append(el("p","vex",ex)); vl.append(r); }
      vb.onclick=()=>{ const open=vl.hidden; vl.hidden=!open; vb.setAttribute("aria-expanded",String(open)); vb.textContent= open? `관련 어휘 접기 ▴` : `관련 어휘 ${tp.vocab.length}개 보기 ▾`; };
      p.append(vb, vl);
    }
}
function renderP1(app){
  if(!P1Q){ const e=el("div","empty"); e.append(el("p",null,"질문을 불러오지 못했어요.")); app.append(e); return; }
  if(D.ideaProg) return renderP1Prog(app);
  const jump=el("div","pchips p1jump");
  P1Q.topics.forEach((tp,i)=>{ const b=el("button",null,tp.ko); b.type="button"; b.onclick=()=>{ const t=document.getElementById("p1t"+i); if(t) t.scrollIntoView({behavior:"smooth",block:"start"}); }; jump.append(b); });
  app.append(jump);
  P1Q.topics.forEach((tp,i)=>{
    const p=el("div","panel p1sec"); p.id="p1t"+i;
    const h=el("div","p1h"); const ht=el("div"); ht.append(el("b",null,tp.ko), el("span",null,tp.en)); h.append(ht, el("span","p1n",`${tp.qs.length}개`)); p.append(h);
    const ol=el("ol","p1q"); tp.qs.forEach(q=>ol.append(el("li",null,q))); p.append(ol);
    p1Vocab(tp,p);
    app.append(p);
  });
  app.append(el("p","muted small","참고: "+P1Q.source));
}
const CAT5=[["all","전체"],["p","사람"],["pl","장소·여행"],["o","물건·미디어"],["e","경험·사건"],["x","기타"]];
let catSel={p2:"all",p2x:"all",p3:"all"};
function catChips(app,key,items,sel,cnt,label){ // 주제 카테고리 칩 (출시용 p3Cat)
  const row=el("div","pchips");
  const apply=()=>{ let n=0; document.querySelectorAll(sel).forEach(c=>{ const ok=catSel[key]==="all"||c.dataset.cat===catSel[key]; c.hidden=!ok; if(ok) n++; }); if(cnt) cnt.textContent=label(n); row.querySelectorAll("button").forEach(b=>b.setAttribute("aria-pressed",String(b.dataset.k===catSel[key]))); };
  CAT5.forEach(([k,l])=>{ const b=el("button",null,l); b.type="button"; b.dataset.k=k; b.append(el("small",null,String(k==="all"?items.length:items.filter(x=>x.cat===k).length))); b.onclick=()=>{ catSel[key]=k; apply(); }; row.append(b); });
  app.append(row); setTimeout(apply,0);
}
function renderP2X(app){
  const xc=el("p","muted small",`추가 주제 ${P2X.items.length}개 · Part 3 탭에 심화 질문도 있어요.`); app.append(xc);
  if(D.p3Cat) catChips(app,"p2x",P2X.items,".p2xsec",xc,n=>`추가 주제 ${n}개 · Part 3 탭에 심화 질문도 있어요.`);
  for(const it of P2X.items){
    if(D.p2save){ app.append(p2xCard(it)); continue; }
    const sec=el("div","panel p3sec p2xsec"); sec.dataset.cat=it.cat||"x";
    sec.append(el("span","from2",`#${it.no}`), el("b","p3t",it.topic), el("span","idea-lab","You should say"));
    const ul=el("ul","say"); it.say.forEach(x=>ul.append(el("li",null,x))); sec.append(ul);
    app.append(sec);
  }
}
function renderP3(app){
  const t=el("div","focus p3tips"); t.append(el("b",null,"Part 3 답변 요령"));
  const ol=el("ol","steps4");
  for(const [n,k,ex] of [["1","명확한 대답","I think… / In my view, …"],["2","근거","That's because…"],["3","예시","For example, …"],["4","마무리","So that's why…"]]){ const li=el("li"); li.append(el("b",null,`${n}. ${k}`), el("span",null,ex)); ol.append(li); }
  t.append(ol); if(!D.noP3Tips) app.append(t);
  if(!P3) return;
  if(D.ideaProg) p3ProgHead(app);
  const p3dn=D.ideaProg? new Set(ideaDone().p3) : null;
  const inp=el("input"); inp.type="search"; inp.placeholder="주제 검색 (예: friend, technology)"; inp.setAttribute("aria-label","Part 3 주제 검색"); inp.className="p3search"; inp.value=p3Query;
  const cnt=el("p","muted small",`Part 2 주제 ${P3.items.length}개 · 주제마다 심화 질문`);
  const apply=()=>{ p3Query=inp.value; const q=inp.value.trim().toLowerCase(); let n=0; document.querySelectorAll(".p3sec").forEach(c=>{ const ok=!q||c.dataset.search.includes(q); c.hidden=!ok; if(ok) n++; }); cnt.textContent=`${n}개 주제`; };
  inp.addEventListener("input",e=>{ if(e.isComposing) return; apply(); }); inp.addEventListener("compositionend",apply);
  cnt.textContent=`Part 2 주제 ${P3.items.length}개 · 주제마다 심화 질문`; if(D.noP3Count) cnt.hidden=true; if(D.noP3Search){ p3Query=""; app.append(cnt); } else app.append(inp, cnt);
  if(D.p3Cat){ const CATS=[["all","전체"],["p","사람"],["pl","장소·여행"],["o","물건·미디어"],["e","경험·사건"],["x","기타"]]; const row=el("div","pchips");
    const applyCat=()=>{ let n=0; document.querySelectorAll(".p3sec").forEach(c=>{ const ok=p3CatSel==="all"||c.dataset.cat===p3CatSel; c.hidden=!ok; if(ok) n++; }); cnt.textContent=`${n}개 주제 · 주제마다 심화 질문`; row.querySelectorAll("button").forEach(b=>b.setAttribute("aria-pressed",String(b.dataset.k===p3CatSel))); };
    CATS.forEach(([k,l])=>{ const b=el("button",null,l); b.type="button"; b.dataset.k=k; b.append(el("small",null,String(k==="all"?P3.items.length:P3.items.filter(x=>x.cat===k).length))); b.onclick=()=>{ p3CatSel=k; applyCat(); }; row.append(b); });
    app.append(row); setTimeout(applyCat,0); }
  for(const it of P3.items){
    const p2=P2&&P2.items.find(x=>x.no===it.no);
    if(D.ideaProg){ const c=p3ProgCard(it,p3dn); if(c){ c.dataset.cat=it.cat||"x"; c.dataset.search=(it.topic+" "+it.qs.join(" ")).toLowerCase(); app.append(c); } continue; }
    const sec=el("div","panel p3sec"); sec.dataset.cat=it.cat||"x"; sec.dataset.search=(it.topic+" "+(p2? p2.answer+" "+p2.points.join(" "):"")+" "+it.qs.join(" ")).toLowerCase();
    sec.append(el("span","from2",(it.no>=70? `Part 2 추가 #${it.no}` : `Part 2 #${it.no}`)), el("b","p3t",it.topic)); // 'N회차 수업' 표시는 공용 데이터라 학생마다 맞지 않아 숨겨요
    const ol=el("ol","p1q"); it.qs.forEach(q=>ol.append(el("li",null,q))); sec.append(ol);
    app.append(sec);
  }
  if(p3Query.trim()) apply();
}
let p2Set="main";
const p2Seen=()=>store.get(`bandup-p2seen-${slug}`,[]), p2Saved=()=>store.get(`bandup-p2save-${slug}`,[]);
function p2Card(it){ // Part 2 주제 카드 (p2save 학생: ☆ 저장 + 펼쳐 본 주제 ✓)
  const hd=el("div");
  const seen=(D.p2save||D.ideaProg) && p2Seen().includes(it.no);
  hd.append(el("span","from2", `#${it.no}`), el("b",null,it.topic));
  if(it.answer) hd.append(el("span","ans-chip",`답변: ${it.answer}`));
  if(D.p2save && !D.ideaProg && openKey==="p2-"+it.no && !seen){ const L=p2Seen(); L.push(it.no); store.set(`bandup-p2seen-${slug}`,L); }
  const card=fold("p2-"+it.no, hd, b=>{
    if(it.intro) b.append(el("p","p2intro",it.intro));
    if(it.points.length){ b.append(el("span","idea-lab","말할 거리")); const ol=el("ol","pts"); it.points.forEach(x=>{ const li=el("li"); li.append(el("span","pe2",x)); ol.append(li); }); b.append(ol); }
    if(it.alts&&it.alts.length){ b.append(el("span","idea-lab","다른 답변 아이디어")); const ex=el("div","alts"); it.alts.forEach(x=>ex.append(el("span",null,x))); b.append(ex); }
    if(0){ const ck=el("button","btn p2chk"+(seen?" on":""), seen? "✓ 연습했어요 (누르면 취소)" : "연습했어요로 표시"); ck.type="button"; ck.onclick=e=>{ e.stopPropagation(); let L=p2Seen(); L= L.includes(it.no)? L.filter(x=>x!==it.no) : [...L,it.no]; store.set(`bandup-p2seen-${slug}`,L); ideaSetLast("p2",it.no); touchDay(); render(); }; b.append(ck); }
  });
  topicChk(card,seen,it.topic,()=>{ p2Tog(it.no); ideaSetLast("p2",it.no); }); card.id="p2c-"+it.no; if(seen) card.classList.add("seen");
  if(D.p2save){ const on=p2Saved().includes(it.no); const st=el("button","p2star"+(on?" on":""),on?"★":"☆"); st.type="button"; st.setAttribute("aria-label", on? "저장 해제" : "답하기 어려운 주제로 저장"); st.setAttribute("aria-pressed",String(on));
    st.onclick=e=>{ e.stopPropagation(); let L=p2Saved(); L= L.includes(it.no)? L.filter(x=>x!==it.no) : [...L,it.no]; store.set(`bandup-p2save-${slug}`,L); render(); }; card.classList.add("hasstar"); card.prepend(st); }
  return card;
}
/* ---------- 베타: 아이디어 저장 — Part 1·3은 질문마다, Part 2는 주제마다 ☆ ---------- */
const qsKey=()=>`bandup-qsave-${slug}`;
const qsAll=()=>{ const d=store.get(qsKey(),{})||{}; return {p1:Array.isArray(d.p1)?d.p1:[], p3:Array.isArray(d.p3)?d.p3:[]}; };
function qsToggle(part,id){ const d=qsAll(), i=d[part].indexOf(id); if(i>=0) d[part].splice(i,1); else d[part].push(id); store.set(qsKey(),d); }
const qsStar=(part,idOf)=>({on:q=>qsAll()[part].includes(idOf(q)), tog:q=>qsToggle(part,idOf(q))});
function starBtn(on,label,fn){ const b=el("button","qstar"+(on?" on":""),on?"★":"☆"); b.type="button"; b.setAttribute("aria-pressed",String(on)); b.setAttribute("aria-label",(on?"저장 해제: ":"저장: ")+label); b.onclick=e=>{ e.stopPropagation(); fn(); touchDay(); render(); }; return b; }
// 연습 표시는 질문마다가 아니라 주제마다: 제목 앞 동그라미 하나 (저장 탭에는 없음)
function topicChk(card,on,label,fn){ if(ideaPart==="sv" || view.tab==="bm") return card; const b=el("button","qchk tchk","✓"); b.type="button"; b.setAttribute("aria-pressed",String(on)); b.setAttribute("aria-label",(on?"연습 표시 해제: ":"연습했어요 표시: ")+label);
  b.onclick=e=>{ e.stopPropagation(); fn(); touchDay(); render(); }; card.classList.add("hastchk"); card.classList.toggle("tdone",on); card.prepend(b); return card; }
function ideaTopic(part,ids,on){ const d=ideaDone(); d[part]=d[part].filter(x=>!ids.includes(x)); if(on) d[part].push(...ids); store.set(ideaDoneKey(),d); }
const p2Tog=no=>{ const L=p2Seen(); store.set(`bandup-p2seen-${slug}`, L.includes(no)? L.filter(x=>x!==no) : [...L,no]); };
function svCount(){ const s=svLists(); return s.p1.reduce((a,x)=>a+x.qs.length,0)+s.p2.length+s.p2x.length+s.p3.reduce((a,x)=>a+x.qs.length,0); }
function svLists(){ const S=qsAll(), P=p2Saved();
  return {p1:(P1Q?P1Q.topics:[]).map(tp=>({tp,qs:tp.qs.filter(q=>S.p1.includes(p1Id(q)))})).filter(x=>x.qs.length),
    p2:(P2?P2.items:[]).filter(it=>P.includes(it.no)), p2x:(P2X?P2X.items:[]).filter(it=>P.includes(it.no)),
    p3:(P3?P3.items:[]).map(it=>({it,qs:it.qs.filter(q=>S.p3.includes(p3Id(it.no,q)))})).filter(x=>x.qs.length)}; }
function p2xCard(it){ const sec=el("div","panel p3sec p2xsec p2xstar"); sec.dataset.cat=it.cat||"x"; const on=p2Saved().includes(it.no);
  sec.append(starBtn(on,it.topic,()=>{ const L=p2Saved(); store.set(`bandup-p2save-${slug}`, L.includes(it.no)? L.filter(x=>x!==it.no) : [...L,it.no]); }), el("span","from2",`#${it.no}`), el("b","p3t",it.topic), el("span","idea-lab","You should say"));
  const ul=el("ul","say"); it.say.forEach(x=>ul.append(el("li",null,x))); sec.append(ul); return topicChk(sec,p2Seen().includes(it.no),it.topic,()=>p2Tog(it.no)); }
function renderSaved(app){
  const s=svLists();
  app.append(el("p","muted small","☆를 누른 질문과 주제가 여기 모여요. 답하기 어려운 것을 저장해 두고 수업 때 물어보세요."));
  if(!svCount()){ const e=el("div","empty"); e.append(el("p",null,"아직 저장한 게 없어요.")); app.append(e); return; }
  const head=(t,n)=>{ const h=el("h3","svh",t+" "); h.append(el("small",null,String(n))); app.append(h); };
  const box=(small,title,list)=>{ const b=el("div","panel svbox"); if(small) b.append(el("span","from2",small)); b.append(el("b",null,title), list); app.append(b); };
  if(s.p1.length){ head("Part 1",s.p1.reduce((a,x)=>a+x.qs.length,0)); for(const {tp,qs} of s.p1) box("",tp.ko,qList(qs,qsStar("p1",p1Id))); }
  if(s.p2.length+s.p2x.length){ head("Part 2",s.p2.length+s.p2x.length); s.p2.forEach(it=>app.append(p2Card(it))); s.p2x.forEach(it=>app.append(p2xCard(it))); }
  if(s.p3.length){ head("Part 3",s.p3.reduce((a,x)=>a+x.qs.length,0)); for(const {it,qs} of s.p3) box(`Part 2 ${it.no>=70?"추가 ":""}#${it.no}`,it.topic,qList(qs,qsStar("p3",q=>p3Id(it.no,q)))); }
}
/* ---------- 베타: Part 1 주제 묶음 버튼, Part 2 아이디어의 친구 이름 ---------- */
const P1CAT=[["all","전체"],["me","일상·사람","어린 시절,생일,일과,저녁 시간,꿈,행복,피곤함,인내심,건강,예의,가족·친구,반려동물"],["work","일·공부","일,공부,컴퓨터,사전,인터넷,언어,종이"],["town","집·동네","고향,집,이웃,소음,교통,자전거,쓰레기,재활용,날씨,꽃"],["fun","취미·여가","미술,외출,취미,여가 시간,음악,신문,독서,스포츠,TV,여행,물건 모으기"],["food","음식","음료,음식,과일,채소"],["shop","쇼핑·물건","옷,쇼핑,분실물,길거리 시장,광고,신발"]];
let p1Cat="all";
const p1CatOf=tp=>(P1CAT.find(c=>c[2]&&c[2].split(",").includes(tp.ko))||["me"])[0];
function p1Chips(app){ const row=el("div","pchips");
  for(const [k,l] of P1CAT){ const n=P1Q.topics.filter(t=>k==="all"||p1CatOf(t)===k).length, b=el("button",null,l); b.type="button"; b.append(el("small",null,String(n))); b.setAttribute("aria-pressed",String(p1Cat===k));
    b.onclick=()=>{ p1Cat=k; openKey=null; const x=row.scrollLeft; render(); const r=document.querySelector("#app .pchips"); if(r) r.scrollLeft=x; }; row.append(b); }
  app.append(row); }
const timName=t=>t.replace(/수완이가/g,"Tim이").replace(/수완이는/g,"Tim은").replace(/수완이를/g,"Tim을").replace(/수완이로/g,"Tim으로").replace(/수완이(?=랑| 누군지)/g,"Tim이").replace(/수완이?/g,"Tim");
function renderP2Saved(app){
  const ids=p2Saved(); const list=(P2? P2.items : []).filter(it=>ids.includes(it.no));
  app.append(el("p","muted small","Part 2 주제에서 ☆를 누르면 여기 모여요. 어떻게 답할지 막막한 주제를 저장해 두고 수업 때 물어보세요."));
  if(!list.length){ const e=el("div","empty"); e.append(el("p",null,"아직 저장한 주제가 없어요.")); app.append(e); return; }
  list.forEach(it=>app.append(p2Card(it)));
}
function renderP2(app){
  if(D.noP2){ if(P2X) return renderP2X(app); const e=el("div","empty"); e.append(el("p",null,"Part 2 자료가 아직 없어요.")); app.append(e); return; }
  if(P2X){ const sw=el("div","pchips");
    for(const [k,l,n] of [["main",D.pub? "자주 나오는 주제" : "9~12월 예상 기출",P2?P2.items.length:0],["extra","추가 주제",P2X.items.length]]){ const b=el("button",null,l); b.type="button"; b.append(el("small",null,String(n))); b.setAttribute("aria-pressed",String(p2Set===k)); b.onclick=()=>{ p2Set=k; openKey=null; render(); }; sw.append(b); }
    app.append(sw);
    if(p2Set==="extra") return renderP2X(app);
  }
  if(!P2){ const e=el("div","empty"); e.append(el("p",null,"Part 2 자료를 불러오지 못했어요. 인터넷 연결을 확인해 주세요.")); app.append(e); return; }
  const tools=el("div","p2tools");
  const inp=el("input"); inp.id="p2search"; inp.type="search"; inp.placeholder="주제 검색 (예: friend, technology)"; inp.value=p2Query; inp.setAttribute("aria-label","Part 2 주제 검색");
  // filter in place (no full re-render), so typing Korean on a phone keeps working
  const applyFilter=()=>{ p2Query=inp.value; const q=p2Query.trim().toLowerCase(); let n=0;
    document.querySelectorAll(".idea[data-search]").forEach(c=>{ const ok=!q || c.dataset.search.includes(q); c.hidden=!ok; if(ok) n++; });
    const cnt=document.getElementById("p2count"); if(cnt) cnt.textContent=`${n}개 주제`;
    const em=document.getElementById("p2empty"); if(em) em.hidden = n>0; };
  inp.addEventListener("input",e=>{ if(e.isComposing) return; applyFilter(); });
  inp.addEventListener("compositionend",applyFilter);
  if(D.noP2Search) p2Query=""; else { tools.append(inp); app.append(tools); }
  const q=p2Query.trim().toLowerCase();
  const hay=it=>(it.topic+" "+it.answer+" "+it.points.join(" ")+" "+(it.alts||[]).join(" ")).toLowerCase();
  const list=P2.items;
  const shown=list.filter(it=>!q || hay(it).includes(q)).length;
  const cnt=el("p","muted small",`${D.pub? "자주 나오는 주제" : "9~12월 예상 기출"} ${shown}개`); cnt.id="p2count"; if(D.noP2Count) cnt.hidden=true; app.append(cnt);
  if(D.p3Cat) catChips(app,"p2",list,".idea.p2main",cnt,n=>`${D.pub? "자주 나오는 주제" : "9~12월 예상 기출"} ${n}개`);
  if(D.ideaProg){ const seen=p2Seen(), n=list.filter(it=>seen.includes(it.no)).length;
    ideaHead(app,n,list.length,"주제",()=>{ const st=Math.max(0,list.findIndex(x=>x.no===ideaLast().p2)); for(let k=0;k<list.length;k++){ const it=list[(st+k)%list.length]; if(!seen.includes(it.no)){ ideaFilter.p2="all"; p2Query=""; catSel.p2="all"; ideaSetLast("p2",it.no); return ideaGo("p2-"+it.no,"p2c-"+it.no); } } },"p2",false); }
  else if(D.p2save && !D.noP2Prog){ const seen=p2Seen(), n=list.filter(it=>seen.includes(it.no)).length; const pr=el("div","p2prog"); const t=el("div","p2prog-t"); t.append(el("b",null,`${n} / ${list.length} 봤어요`)); const nx=list.find(it=>!seen.includes(it.no));
    if(nx){ const go=el("button","linkbtn",`이어서 보기 › #${nx.no}`); go.type="button"; go.onclick=()=>{ openKey="p2-"+nx.no; p2Query=""; render(); setTimeout(()=>{ const c=document.getElementById("p2c-"+nx.no); if(c) c.scrollIntoView({behavior:"smooth",block:"start"}); },50); }; t.append(go); }
    const bar=el("div","bar"); const bi=el("i"); bi.style.width=(n/Math.max(1,list.length)*100)+"%"; bar.append(bi); pr.append(t,bar); app.append(pr); }
  const seenNow=D.ideaProg? p2Seen() : null;
  for(const it of list){
    if(D.ideaProg && openKey!=="p2-"+it.no && !ideaPass(ideaFilter.p2, seenNow.includes(it.no)?1:0, 1)) continue;
    const card=p2Card(it); card.classList.add("p2main"); card.dataset.cat=it.cat||"x";
    card.dataset.search=hay(it); card.hidden = !!q && !hay(it).includes(q);
    app.append(card);
  }
  const e=el("div","empty"); e.id="p2empty"; e.append(el("p",null,"검색 결과가 없어요. 검색어를 지우면 다시 보여요.")); e.hidden = shown>0; app.append(e);
}



/* ---------- IELTS word study ---------- */
let wbSec="all", wordMode="vocab";
function renderWords(app){
  if(LD) return renderDictation(app);
  pageHead(app,"철자","리스닝에서 자주 틀리는 단어를 듣고 써 봐요.");
  return renderListen(app);
}

/* Reading practice. A record stores only the most recent attempt at each original question. */
function createReadingPractice({ el, store, slug, touchDay, load }) {
  const key = 'bandup-reading-' + slug;
  const records = store.get(key, {}) || {};
  const orderKey = 'bandup-reading-order-' + slug;
  let round = 0;
  const options = ['True', 'False', 'Not Given'];
  let bank, root, pending, session, saveFailed = false;
  let listScroll = 0;
  const btn = (cls, label, action) => {
    const b = el('button', cls, label);
    b.type = 'button';
    b.onclick = action;
    return b;
  };
  const en = (tag, cls, text) => {
    const x = el(tag, cls, text);
    x.lang = 'en';
    return x;
  };
  const saved = q => {
    const record = records[q.id];
    return (record?.round || 0) === round && options.includes(record?.choice) ? record.choice : null;
  };
  const wrong = q => saved(q) && saved(q) !== q.answer;
  const label = q => 'Cambridge IELTS ' + q.pack.book + ' · Test ' + q.pack.test + ' · Passage ' + q.pack.part + ' · Q' + q.no;
  function shuffled(items, changeFirst = false) {
    const result = items.slice();
    for (let i = result.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [result[i], result[j]] = [result[j], result[i]];
    }
    // A reshuffle should visibly change the next question, even with two items left.
    if (changeFirst && result.length > 1 && result[0] === items[0]) {
      const j = 1 + Math.floor(Math.random() * (result.length - 1));
      [result[0], result[j]] = [result[j], result[0]];
    }
    return result;
  }
  function saveOrder() {
    const state = {ids:bank.map(q => q.id), round, at:Date.now()};
    store.set(orderKey, state);
    saveFailed = store.get(orderKey, null)?.at !== state.at;
  }
  function restoreOrder(items) {
    const state = store.get(orderKey, null);
    const ids = state?.ids;
    const byId = new Map(items.map(q => [q.id, q]));
    round = Number.isSafeInteger(state?.round) ? state.round : 0;
    if (Array.isArray(ids) && ids.length === items.length && new Set(ids).size === items.length &&
        ids.every(id => byId.has(id))) {
      bank = ids.map(id => byId.get(id));
      return;
    }
    // Keep progress from versions that served these questions in book order.
    const answered = items.filter(saved).sort((a,b) => records[a.id].at - records[b.id].at);
    bank = answered.concat(shuffled(items.filter(q => !saved(q))));
    saveOrder();
  }
  function reshuffleRemaining() {
    const remaining = shuffled(bank.filter(q => !saved(q)), true);
    let next = 0;
    bank = bank.map(q => saved(q) ? q : remaining[next++]);
    saveOrder();
    const y = window.scrollY;
    library();
    window.scrollTo(0, y);
    root.querySelector('.rd-shuffle')?.focus({preventScroll:true});
    root.querySelector('.rd-shuffle-status').textContent = '다시 섞었어요';
  }
  function newRound() {
    round = Date.now();
    bank = shuffled(bank, true);
    saveOrder();
    listScroll = 0;
    start(bank, 'learn');
  }
  const meter = (done, total) => {
    const m = el('span', 'rd-meter');
    const fill = el('i');
    fill.style.width = 100 * done / total + '%';
    m.append(fill);
    m.setAttribute('aria-hidden', 'true');
    return m;
  };
  const reset = study => {
    root.replaceChildren();
    document.body.classList.toggle('lesson', study);
    root.classList.toggle('rd-study', study);
    if (saveFailed) root.append(el('p', 'rd-warning', '이 기기에 기록을 저장하지 못했어요. 현재 화면에서는 계속 풀 수 있어요.'));
  };
  function focusTop() {
    window.scrollTo(0, 0);
    const h = root.querySelector('h1');
    if (h) { h.tabIndex = -1; h.focus({ preventScroll: true }); }
  }
  function library() {
    session = null;
    reset(false);
    const n = bank.length;
    const missed = bank.filter(wrong);
    const done = bank.filter(saved).length;
    const head = el('header', 'rd-intro');
    head.append(el('div', 'rd-eyebrow', '리딩 연습'), en('h1', '', 'True / False / Not Given'));
    const panel = el('section', 'rd-overview');
    const progress = el('div','rd-progress');
    progress.append(el('b', '', '학습 진도'), el('span', '', done + ' / ' + n + '문항'));
    const begin = btn('rd-primary', done === n ? '전체 결과 보기' : done ? '이어서 풀기' : '랜덤으로 풀기',
      () => start(bank, 'learn'));
    const retry = btn('rd-secondary', '오답 다시 풀기 · ' + missed.length, () => start(missed, 'retry'));
    retry.disabled = !missed.length;
    const tools = el('div','rd-tools');
    tools.append(retry);
    if (n - done >= 2) {
      const mix = btn('rd-secondary rd-shuffle', done ? '남은 문제 섞기' : '다시 섞기', reshuffleRemaining);
      tools.append(mix);
    }
    const stats = el('div', 'rd-progress');
    const counts = el('div', 'rd-legend');
    counts.append(el('span','rd-ok', '정답 ' + (done - missed.length)), el('span','rd-error','오답 ' + missed.length));
    const status = el('span','rd-shuffle-status');
    status.setAttribute('role', 'status');
    stats.append(counts, status);
    panel.append(progress, meter(done, n), stats, begin, tools);
    root.append(head, panel);
    window.scrollTo(0, listScroll);
  }
  function start(questions, mode) {
    if (!questions.length) return;
    if (!session) listScroll = window.scrollY;
    if (mode === 'retry') questions = shuffled(questions);
    const choices = mode === 'learn' ? questions.map(saved) : questions.map(() => null);
    session = { questions, choices, mode, index: choices.indexOf(null) };
    if (session.index < 0) summary();
    else question();
  }
  function source(q) {
    return el('p', 'rd-source', 'PDF 지문 ' + q.pages.join('·') + '쪽  ·  문제 ' + q.pack.questionPage + '쪽  ·  정답 ' + q.pack.keyPage + '쪽');
  }
  function excerpt(q, answered = false) {
    const article = el('div', 'rd-excerpt');
    const heading = el('div', 'rd-excerpt-head');
    const kind = q.answer === 'Not Given' ? '관련 표현' : '정답 근거';
    const caption = el('span', 'rd-label', '지문 발췌');
    heading.append(caption);
    article.append(heading);
    function paint(on) {
      article.querySelectorAll('p').forEach((p,i) => {
        const text = q.passage[i];
        p.replaceChildren();
        let index = 0;
        if (on) {
          for (const phrase of q.evidence) {
            const offset = text.indexOf(phrase, index);
            if (offset < 0) continue;
            p.append(text.slice(index, offset), el('mark', 'rd-evidence', phrase));
            index = offset + phrase.length;
          }
        }
        p.append(text.slice(index));
      });
    }
    q.passage.forEach((s,i) => {
      if (i) article.append(el('span', 'rd-gap', '⋯'));
      article.append(en('p', '', s));
    });
    if (answered && q.evidence?.length) {
      const toggle = btn('rd-pen', '', () => show(toggle.getAttribute('aria-pressed') !== 'true'));
      function show(on) {
        caption.textContent = on ? kind : '지문 발췌';
        toggle.textContent = on ? '형광펜 끄기' : '형광펜 켜기';
        toggle.setAttribute('aria-pressed', String(on));
        paint(on);
      }
      heading.append(toggle);
      show(true);
    }
    article.append(el('div','rd-credit',label(q)));
    return article;
  }
  function bar(text, done, total) {
    const line = el('div', 'rd-bar lbar');
    const exit = btn('rd-back', '‹ 리딩', library);
    exit.setAttribute('aria-label', '리딩으로 돌아가기');
    line.append(exit, meter(done, total), el('span', 'rd-index', text));
    return line;
  }
  function question() {
    const run = session;
    const i = run.index;
    const q = run.questions[i];
    const total = run.questions.length;
    reset(true);
    const top = bar((i+1) + ' / ' + total, run.choices.filter(Boolean).length, total);
    const head = el('header', 'rd-title');
    head.append(en('h1', '', q.pack.title));
    const article = excerpt(q);
    const task = el('div', 'rd-claim');
    task.append(el('span', 'rd-label', run.mode === 'retry' ? '오답 복습' : '문제'), en('p', '', q.claim));
    const buttons = el('div', 'rd-options');
    buttons.setAttribute('role', 'group');
    buttons.setAttribute('aria-label', '지문과 일치하는지 선택하세요');
    const feedback = el('div', 'rd-feedback');
    feedback.setAttribute('role','status');
    const nav = el('div', 'rd-nav');
    const prev = btn('rd-secondary', '이전', () => { run.index--; question(); });
    prev.disabled = !i;
    const upcoming = run.choices.findIndex((c, index) => index > i && !c);
    const earlier = run.choices.slice(0, i).indexOf(null);
    const wrapped = upcoming < 0 && earlier >= 0;
    const finished = upcoming < 0 && earlier < 0;
    const next = btn('rd-primary', finished ? '결과 보기' : wrapped ? '안 푼 문제로  ›' : '다음 문제  ›', () => {
      if (!run.choices[i]) return;
      if (finished) return summary();
      run.index = wrapped ? earlier : upcoming;
      question();
    });
    nav.append(prev, next);
    function mark(choice) {
      if (run.choices[i] || session !== run || run.index !== i) return;
      run.choices[i] = choice;
      const entry = {choice, at:Date.now(), round};
      records[q.id] = entry;
      store.set(key, records);
      saveFailed = store.get(key, {})?.[q.id]?.at !== entry.at;
      touchDay();
      top.replaceWith(bar((i+1) + ' / ' + total, run.choices.filter(Boolean).length, total));
      reveal(choice);
      if (saveFailed) feedback.append(el('p', 'rd-warning', '기기에 기록을 저장하지 못했어요.'));
      next.focus({preventScroll:true});
      nav.scrollIntoView({block:'nearest'});
    }
    function reveal(choice) {
      const ok = choice === q.answer;
      const marked = excerpt(q, true);
      article.replaceWith(marked);
      [...buttons.children].forEach(b => {
        b.disabled = true;
        b.classList.toggle('rd-correct', b.textContent === q.answer);
        b.classList.toggle('rd-wrong', !ok && b.textContent === choice);
        b.setAttribute('aria-pressed', String(b.textContent === choice));
      });
      next.disabled = false;
      feedback.append(el('b', ok ? 'rd-ok' : 'rd-error', ok ? '정답이에요 · ' + q.answer : '내 답 ' + choice + '  ·  정답 ' + q.answer),
        el('p', '', q.why), source(q));
      if (marked.querySelector('mark')) {
        const locate = btn('rd-locate', q.answer === 'Not Given' ? '관련 표현 위치 보기 ↑' : '근거 위치 보기 ↑', () => {
          const pen = marked.querySelector('.rd-pen');
          if (pen.getAttribute('aria-pressed') === 'false') pen.click();
          marked.querySelector('mark').scrollIntoView({block:'center'});
        });
        feedback.append(locate);
      }
    }
    options.forEach(name => {
      const b = btn('rd-option', name, () => mark(name));
      b.lang = 'en';
      buttons.append(b);
    });
    next.disabled = true;
    root.append(top, head, article, task, buttons, feedback, nav);
    if (run.choices[i]) reveal(run.choices[i]);
    focusTop();
  }
  function summary() {
    const { questions, choices, mode } = session;
    const missed = questions.filter((q,i) => q.answer !== choices[i]);
    const n = questions.length;
    reset(true);
    const intro = el('header', 'rd-result');
    intro.append(el('div', 'rd-eyebrow', mode === 'retry' ? '오답 복습 결과' : '리딩 연습 결과'),
      el('h1', '', n + '문제 중 ' + (n - missed.length) + '문제 정답'),
      el('p', 'rd-sub', missed.length ? '아래에서 문제별 지문과 해설을 다시 볼 수 있어요.' : '모든 문제를 맞혔어요!'));
    root.append(bar('완료', n, n), intro);
    const actions = el('div', 'rd-actions');
    if (missed.length) actions.append(btn('rd-primary', '오답 ' + missed.length + '문항 다시 풀기', () => start(missed, 'retry')));
    actions.append(btn(missed.length ? 'rd-secondary' : 'rd-primary', '리딩으로', library),
      mode === 'retry' ? btn('rd-secondary', '다시 풀기', () => start(questions, 'retry'))
        : btn('rd-secondary', '새로 섞어 풀기', newRound));
    root.append(actions);
    root.append(answerList(questions, choices));
    focusTop();
  }
  function answerList(questions, choices) {
    const list = el('div','rd-list');
    questions.forEach((q,i) => {
      const d = el('details', 'rd-detail');
      const h = el('summary');
      const ok = choices[i] === q.answer;
      h.append(el('b', ok ? 'rd-ok' : 'rd-error', ok ? '정답' : '오답'), en('span', '', q.claim));
      const inside = el('div', 'rd-detailbody');
      inside.append(excerpt(q, true),
        el('b', '', '내 답 ' + choices[i] + ' · 정답 ' + q.answer), el('p', '', q.why), source(q));
      d.append(h, inside);
      list.append(d);
    });
    return list;
  }
  async function mount(app) {
    const host = el('div', 'rd');
    app.append(host);
    root = host;
    if (!bank) {
      host.append(el('p', 'rd-sub', '리딩 지문을 불러오는 중…'));
      try {
        pending ||= load().then(data => {
          if (!Array.isArray(data) || !data.every(p => Number.isInteger(p.book) &&
              p.book >= 13 && p.book <= 20 && Array.isArray(p.questions))) {
            throw new Error('Invalid Cambridge reading data');
          }
          // Progress is keyed by source, independently of shuffled position.
          const items = [];
          for (const {questions, ...pack} of data) {
            for (const q of questions) {
              const id = [pack.book, pack.test, pack.part, q.no].join('.');
              items.push({...q, pack, id});
            }
          }
          if (items.length !== READING_COUNT || new Set(items.map(q => q.id)).size !== READING_COUNT) {
            throw new Error('Incomplete reading data');
          }
          return items;
        });
        const items = await pending;
        if (!bank) restoreOrder(items);
      } catch (_) {
        pending = null;
        host.replaceChildren(el('p', '', '리딩 지문을 불러오지 못했어요. 연결을 확인해 주세요.'),
          btn('rd-secondary', '다시 시도', () => {host.remove(); mount(app);}));
        return;
      }
    }
    if (!host.isConnected || root !== host) return;
    listScroll = 0;
    library();
  }
  return { mount };
}

/* ---------- listening spelling ---------- */
/* 철자 채점: 영국식·미국식 철자와 붙여쓰기·하이픈 차이는 둘 다 정답 (어느 쪽이 문제로 나와도 같게) */
const SP_OUR="colo favo behavio neighbo labo hono humo harbo flavo rumo vapo odo endeavo savo armo vigo".split(" ");
const SP_IZE="organ real recogn apolog critic emphas memor special summar civil modern minim maxim priorit social util visual general final categor character custom econom familiar global industrial standard symbol sympath author central colon comput digit fertil harmon hospital immun legal local mobil normal optim personal popular privat public urban".split(" ");
// 받아쓰기(listening)는 하이픈을 등록한 합성어에만 허용하고, 단어장 퀴즈는 하이픈과 띄어쓰기를 같게 봐요.
function makeSpellingRules(listening){
  const SP_WORD=listening ? Object.create(null) : {}; /* 영국식 → 미국식 (비교할 때만 한쪽으로 맞춰요) */
  // 모든 표기에 s를 붙이면 mathss 같은 오타와 불규칙 복수형까지 매핑돼요.
  const regular=new Set(("centre theatre metre litre fibre calibre kilometre centimetre millimetre millilitre "+
    "licence defence offence pretence catalogue dialogue analogue monologue traveller counsellor enrolment instalment "+
    "programme tyre aeroplane archaeologist anaesthetic foetus manoeuvre encyclopaedia mum plough judgement acknowledgement doughnut yoghurt moustache mould").split(" "));
  ("centre:center theatre:theater metre:meter litre:liter fibre:fiber calibre:caliber kilometre:kilometer centimetre:centimeter millimetre:millimeter millilitre:milliliter "+
   "licence:license defence:defense offence:offense pretence:pretense catalogue:catalog dialogue:dialog analogue:analog monologue:monolog "+
   "travelling:traveling travelled:traveled traveller:traveler cancelled:canceled cancelling:canceling modelling:modeling labelled:labeled labelling:labeling counsellor:counselor jewellery:jewelry marvellous:marvelous fuelled:fueled signalling:signaling levelled:leveled woollen:woolen "+
   "fulfil:fulfill enrol:enroll enrolment:enrollment instalment:installment skilful:skillful wilful:willful "+
   "grey:gray programme:program tyre:tire aluminium:aluminum aeroplane:airplane archaeology:archeology archaeologist:archeologist paediatric:pediatric anaemia:anemia anaesthetic:anesthetic oestrogen:estrogen foetus:fetus diarrhoea:diarrhea manoeuvre:maneuver encyclopaedia:encyclopedia "+
   "mum:mom pyjamas:pajamas plough:plow sceptical:skeptical judgement:judgment ageing:aging acknowledgement:acknowledgment cosy:cozy doughnut:donut yoghurt:yogurt moustache:mustache sulphur:sulfur mould:mold smoulder:smolder practise:practice "+
   "learnt:learned dreamt:dreamed spelt:spelled burnt:burned analyse:analyze analysed:analyzed analysing:analyzing paralyse:paralyze catalyse:catalyze speciality:specialty maths:math")
   .split(" ").forEach(p=>{ const [uk,us]=p.split(":"); SP_WORD[uk]=us; if(regular.has(uk)) SP_WORD[uk+"s"]=us+"s"; });
  Object.assign(SP_WORD,{
    mediaeval:"medieval", "mediæval":"medieval", "archæology":"archeology", knowledgable:"knowledgeable",
    specialities:"specialties"
  });
  function spTok(t){
    if(SP_WORD[t]) return SP_WORD[t];
    for(const st of SP_OUR) if(t.startsWith(st+"ur")){
      // labouratory 같은 오타를 laboratory로 바꾸지 않도록 파생형을 제한해요.
      const tail=t.slice(st.length+2);
      if(/^(s|ed|ing|er|ers|able|ably|less|ful|ite|ites|hood|hoods|al|ally)?$/.test(tail)) return st+"r"+tail;
    }
    for(const st of SP_IZE){ if(t.startsWith(st+"is") && /^is(e|es|ed|ing|er|ers|ation|ations|ational)$/.test(t.slice(st.length))) return st+"iz"+t.slice(st.length+2); }
    return t;
  }
  function spCanon(x){
    const v=norm(x);
    if(!listening) return v.replace(/-/g," ").split(" ").filter(Boolean).map(spTok).join(" ");
    // 하이픈은 명시한 합성어에만 허용해요.
    return v.split(" ").map(spTok).join(" ");
  }
  /* 같은 답으로 치는 묶음 (붙여쓰기·줄임말) */
  const SP_GROUP=listening ? Object.create(null) : {};
  const groups=[["mathematics","maths","math"],["physical education","pe"],["check up","checkup"],["bachelor's","bachelors"],["master's","masters"],["bush fires","bushfires"],["hydro electrical power","hydroelectric power","hydroelectrical power"],["united kingdom","the united kingdom","uk"],
   ["cooperation","co operation"],["postcode","post code"],["ecosystem","eco system"],["midday","mid day"],["non renewable","nonrenewable"],["per cent","percent"],["teamwork","team work"],["windmill","wind mill"],["proofreading","proof reading"]];
  if(listening){
    const add=(key,...forms)=>groups.find(g=>g.includes(key)).push(...forms);
    add("pe","p.e","p. e");
    add("uk","the uk","u.k","the u.k","u. k","the u. k");
    add("bushfires","bush-fires");
    add("hydroelectric power","hydro electric power","hydro-electric power","hydro-electrical power");
    add("cooperation","coöperation");
    for(const key of ["check up","co operation","post code","eco system","mid day","non renewable","per cent","team work","wind mill","proof reading"])
      add(key,key.replace(" ","-"));
    for(const room of ["living","dining","waiting","storage"]) groups.push([room+" room",room+"-room"]);
  }
  groups.forEach((g,i)=>g.forEach(w=>{ SP_GROUP[spCanon(w)]=i; }));
  function spSame(a,b){ const x=spCanon(a), y=spCanon(b); if(!x||!y) return false; return x===y || (SP_GROUP[x]!=null && SP_GROUP[x]===SP_GROUP[y]); }
  return {spSame,spCanon,spTok,SP_WORD,SP_GROUP};
}
const {spSame,spCanon,spTok,SP_WORD,SP_GROUP}=makeSpellingRules(true);
const {spSame:vqSame}=makeSpellingRules(false);
let lsPart="Part 1", lsCat=null, LD=null;
const SPEAK_ICON='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M11 5 6 9H3v6h3l5 4z"/><path d="M15.5 8.5a5 5 0 0 1 0 7"/><path d="M18.5 5.5a9 9 0 0 1 0 13"/></svg>';
const canSpeak = ()=> "speechSynthesis" in window && typeof SpeechSynthesisUtterance!=="undefined";
let enVoice=null;
function pickVoice(){ try{ const vs=speechSynthesis.getVoices(); const good=v=>/natural|premium|enhanced|neural|siri/i.test(v.name+" "+(v.voiceURI||"")); const gb=vs.filter(v=>/en[-_]GB/i.test(v.lang)), en=vs.filter(v=>/^en/i.test(v.lang)); enVoice = gb.find(good) || en.find(good) || gb.find(v=>/google/i.test(v.name)) || gb[0] || en[0] || null; }catch(_){} }
if(canSpeak()){ pickVoice(); try{ speechSynthesis.onvoiceschanged=pickVoice; }catch(_){} }
let spAudio=null;
function spFile(word){ return String(word).toLowerCase().replace(/[^a-z0-9]+/g,"-").replace(/^-|-$/g,""); }
let SAY=null; fetch("audio/say/index.json").then(r=>r.ok? r.json():[]).then(a=>{ SAY=new Set(a); }).catch(()=>{});
function sayKey(t){ const s=String(t).replace(/\u2019/g,"'").trim().split(/\s+/).join(" "); let x=0x811c9dc5; for(let i=0;i<s.length;i++){ x^=s.charCodeAt(i); x=Math.imul(x,0x01000193)>>>0; } return x.toString(16).padStart(8,"0"); }
function speak(word, slow){
  if(D.spell2 && LS && spAll().some(w=>w[0]===word)){ // 새로 만든 철자 전용 녹음 (시험 적용 중인 학생만)
    try{ speechSynthesis.cancel(); }catch(_){}
    try{ if(spAudio) spAudio.pause(); const a=spAudio=new Audio(`audio/spell2/${spFile(word)}.mp3?v=3`); a.playbackRate= slow? .75 : 1; a.play().catch(()=>{ if(spAudio===a) ttsSpeak(word,slow); }); return true; }catch(_){ }
  }
  if(SAY && SAY.has(sayKey(word))){
    try{ speechSynthesis.cancel(); }catch(_){}
    try{ if(spAudio) spAudio.pause(); spAudio=new Audio(`audio/say/${sayKey(word)}.mp3`); spAudio.playbackRate= slow? .75 : 1; spAudio.play().catch(()=>ttsSpeak(word,slow)); return true; }catch(_){ }
  }
  if(LS && spAll().some(w=>w[0]===word)){
    try{ speechSynthesis.cancel(); }catch(_){}
    try{ if(spAudio) spAudio.pause(); spAudio=new Audio(`audio/spell/${spFile(word)}.mp3?v=k1`); spAudio.playbackRate= slow? .75 : 1; spAudio.play().catch(()=>ttsSpeak(word,slow)); return true; }catch(_){ }
  }
  return ttsSpeak(word,slow);
}
function ttsSpeak(word, slow){
  if(!canSpeak()) return false;
  try{ speechSynthesis.cancel(); const u=new SpeechSynthesisUtterance(word); u.lang="en-GB"; if(enVoice) u.voice=enVoice; u.rate= slow? .55 : .85; speechSynthesis.speak(u); return true; }catch(_){ return false; }
}
function speakBtn(word, label){ const b=el("button","spk"); b.type="button"; b.innerHTML=SPEAK_ICON; b.setAttribute("aria-label",label||`${word} 듣기`); b.onclick=e=>{ e.stopPropagation(); speak(word); }; return b; }
function renderListen(app){
  if(!LS){ const e=el("div","empty"); e.append(el("p",null,"자료를 불러오지 못했어요.")); app.append(e); return; }
  const all=LS.categories.flatMap(c=>c.words);
  const t=el("div","focus"); t.append(el("b",null,"철자 하나 틀려도 오답이에요"), document.createTextNode("리스닝에서 철자 때문에 자주 틀리는 단어예요. 듣고 직접 써 보세요. 영국식·미국식 철자는 둘 다 정답이에요.")); if(!D.spLite && !D.noSpTip) app.append(t);
  { const st=dailySpell(), tot=all.length, dn=st.done.length;
    const c=el("div","spday"); const h=el("div","spday-h"); h.append(el("b",null,"오늘의 철자"), el("span",null,`${dn} / ${tot}개 완료`)); c.append(h);
    const bar=el("div","bar"); const bi=el("i"); bi.style.width=Math.min(100,dn/tot*100)+"%"; bar.append(bi); c.append(bar);
    if(st.ok){ c.append(el("p","spday-ok",`오늘 ${st.cnt}개 완료! 계속하려면 다음 5개로 넘어가요.`)); const nx=el("button","btn primary","다음 5개"); nx.type="button"; nx.onclick=()=>startDaily(true); c.append(nx); }
    else { c.append(el("p","muted small", st.wrong.length? "5개씩 듣고 써요. 전에 틀린 단어도 다시 나와요." : "5개씩 듣고 써요. 끝나면 다음 5개로 계속할 수 있어요.")); const go5=el("button","btn primary","5개 시작"); go5.type="button"; go5.onclick=()=>startDaily(); c.append(go5); }
    app.append(c); }
  const row=el("div","btnrow");
  const s20=el("button","btn",`랜덤 20개 더 연습하기`); s20.type="button"; s20.onclick=()=>startDictation([...all].sort(()=>Math.random()-.5).slice(0,20),"받아쓰기");
  const sAll=el("button","btn",`전체 ${all.length}개`); sAll.type="button"; sAll.onclick=()=>startDictation([...all].sort(()=>Math.random()-.5),`전체 ${all.length}개`);
  if(!D.spLite){ row.append(s20); app.append(row); }
  const p=el("div","panel"); const h=el("div","ghead"); h.append(el("b",null,"단어 목록"), el("span",null,`${all.length}개 · 눌러서 듣기`)); p.append(h);
  if(D.spLite){ h.remove(); const ob=el("button","btn",spListOpen? "단어 목록 접기 ▴" : `단어 목록 보기 (${all.length}개) ▾`); ob.type="button"; ob.style.marginTop="14px"; ob.setAttribute("aria-expanded",String(spListOpen)); ob.onclick=()=>{ spListOpen=!spListOpen; render(); if(!spListOpen) setTimeout(()=>{ const b=[...document.querySelectorAll("button")].find(x=>x.textContent.startsWith("단어 목록 보기")); if(b) b.scrollIntoView({block:"center"}); },30); }; app.append(ob); if(!spListOpen) return; }
  for(const [w,ko,tip] of all){
    const r=el("div","lrow"); r.append(speakBtn(w));
    const t2=el("div"); const top=el("div","vtop"); top.append(el("b",null,w), el("span",null,ko)); t2.append(top); if(tip) t2.append(el("p","ltip",tip));
    r.append(t2); p.append(r);
  }
  app.append(p);
}
let spListOpen=false;
function spAll(){ return LS? LS.categories.flatMap(c=>c.words) : []; }
function spBuild(st){
  const all=spAll(), names=new Set(all.map(w=>w[0]));
  st.wrong=st.wrong.filter(w=>names.has(w)); st.done=st.done.filter(w=>names.has(w));
  if(st.done.length>=all.length) st.done=[];
  const order=all.map(w=>w[0]); for(let i=order.length-1;i>0;i--){ const k=Math.floor(Math.random()*(i+1)); [order[i],order[k]]=[order[k],order[i]]; }
  const prev=st.set||[];
  const pick= prev.length? prev.filter(w=>st.wrong.includes(w)).slice(0,5) : st.wrong.slice(0,2);
  for(const w of order){ if(pick.length>=5) break; if(!st.done.includes(w) && !st.wrong.includes(w) && !pick.includes(w) && !prev.includes(w)) pick.push(w); }
  for(const w of order){ if(pick.length>=5) break; if(!st.done.includes(w) && !pick.includes(w)) pick.push(w); }
  for(let i=pick.length-1;i>0;i--){ const k=Math.floor(Math.random()*(i+1)); [pick[i],pick[k]]=[pick[k],pick[i]]; }
  st.set=pick; st.ok=false;
}
function dailySpell(){
  const k=`bandup-spell-${slug}`; const st=Object.assign({done:[],wrong:[],day:null,set:[],ok:false,cnt:0}, store.get(k,{}));
  if(st.day===today() && st.set.length) return st;
  st.day=today(); st.cnt=0; st.set=[]; spBuild(st); store.set(k,st); return st;
}
function startDaily(next){ let st=dailySpell(); if(next && st.ok){ spBuild(st); store.set(`bandup-spell-${slug}`,st); } const all=spAll(); const ws=st.set.map(n=>all.find(w=>w[0]===n)).filter(Boolean); startDictation(ws,"오늘의 철자 5개"); LD.daily=true; }
function saveDaily(L){
  const k=`bandup-spell-${slug}`; const st=dailySpell();
  for(const r of L.res){ const w=r.w[0]; if(r.ok){ if(!st.done.includes(w)) st.done.push(w); st.wrong=st.wrong.filter(x=>x!==w); } else if(!st.wrong.includes(w)) st.wrong.push(w); }
  st.ok=true; st.cnt=(st.cnt||0)+L.res.length; store.set(k,st);
}
function startDictation(words, title){ LD={words, title, i:0, res:[], checked:false, typed:""}; wordMode="spell"; go("words"); setTimeout(()=>speak(words[0][0]),250); }
function norm(x){ return String(x||"").normalize("NFKC").trim().toLowerCase().replace(/[\u2018\u2019\u02bc`´]/g,"'").replace(/[\u2010-\u2015]/g,"-").replace(/[.!?,]+$/,"").replace(/\s+/g," "); } // 대소문자·아이폰 둥근 따옴표(’)·끝 마침표 무시
function isRight(word, typed){ return spSame(word,typed); }
function diffSpans(correct, typed){
  // align typed to correct (edit distance) and mark letters of the correct word that were missed or wrong
  const a=correct.toLowerCase(), b=norm(typed); const n=a.length, m=b.length;
  const d=Array.from({length:n+1},(_,i)=>Array.from({length:m+1},(_,j)=> i===0? j : j===0? i : 0));
  for(let i=1;i<=n;i++) for(let j=1;j<=m;j++) d[i][j]=Math.min(d[i-1][j]+1,d[i][j-1]+1,d[i-1][j-1]+(a[i-1]===b[j-1]?0:1));
  const bad=new Set(); let i=n, j=m;
  while(i>0 && j>0){ if(a[i-1]===b[j-1] && d[i][j]===d[i-1][j-1]){ i--; j--; } else if(d[i][j]===d[i-1][j-1]+1){ bad.add(i-1); i--; j--; } else if(d[i][j]===d[i-1][j]+1){ bad.add(i-1); i--; } else { if(i<n) bad.add(i); else bad.add(i-1); j--; } }
  while(i>0){ bad.add(i-1); i--; }
  const w=el("span","dword"); [...correct].forEach((ch,k)=>{ const sp=el("span", bad.has(k)? "bad" : null, ch); w.append(sp); }); return w;
}
function renderDictation(app){
  const L=LD;
  const back=el("button","back","‹ 철자 받아쓰기"); back.type="button"; back.onclick=()=>{ LD=null; try{ speechSynthesis.cancel(); }catch(_){} render(); };
  if(L.i>=L.words.length){
    if(L.daily && !L.saved){ saveDaily(L); L.saved=true; } if(!L.flushed){ L.flushed=true; statFlush(true); }
    app.append(back, el("h1",null,L.title));
    if(L.daily){ const st=dailySpell(); const w=el("div","spnext"); w.append(el("p","spday-ok",`오늘 ${st.cnt}개 완료! 틀린 단어는 나중에 다시 나와요.`)); app.append(w); }
    const ok=L.res.filter(r=>r.ok).length; const wrong=L.res.filter(r=>!r.ok);
    const e=el("div","empty"); e.append(el("div","big",`${ok}/${L.res.length}`), el("h2",null, ok===L.res.length? "전부 맞혔어요!" : "받아쓰기 끝!"));
    if(wrong.length){ const ul=el("div","wronglist"); wrong.forEach(r=>{ const row=el("div"); row.append(speakBtn(r.w[0]), el("b",null,r.w[0]), el("s",null,r.typed||"(빈칸)")); ul.append(row); }); e.append(ul);
      if(!L.daily){ const again=el("button","btn primary","틀린 단어 다시 하기"); again.type="button"; again.onclick=()=>startDictation(wrong.map(r=>r.w), L.title+" (다시)"); e.append(again); } }
    if(L.daily){ const nx=el("button","btn primary","다음 5개 하기"); nx.type="button"; nx.onclick=()=>startDaily(true); e.append(nx); }
    app.append(e); return;
  }
  const [w,ko,tip]=L.words[L.i];
  app.append(lessonBar(back.onclick, L.i, L.words.length));
  const card=el("div","dict");
  if(true){
    const row=el("div","playrow");
    const p1=el("button","btn primary play"); p1.type="button"; p1.innerHTML=SPEAK_ICON; p1.append(document.createTextNode(" 듣기")); p1.onclick=()=>speak(w);
    if(ko) card.append(el("p","dko",ko));
    row.append(p1); card.append(row);
    card.append(el("p","muted small", L.checked? "" : "뜻을 보고, 들리는 단어의 철자를 써 보세요"));
  } else { card.append(el("p","dko",ko), el("p","muted small","뜻을 보고 영어 철자를 써 보세요")); }
  const inp=el("input","dinput"); inp.id="dinput"; inp.type="text"; inp.value=L.typed; inp.placeholder="철자 입력";
  ["autocomplete","autocorrect","autocapitalize"].forEach(k=>inp.setAttribute(k,"off")); inp.spellcheck=false; inp.setAttribute("aria-label","들은 단어 철자"); inp.readOnly=L.checked;
  inp.oninput=()=>{ L.typed=inp.value; };
  const check=()=>{ if(L.checked) return next(); L.checked=true; const ok=isRight(w,L.typed); L.res.push({w:L.words[L.i], typed:L.typed, ok}); statSpell(w,L.typed,ok); touchDay(); render(); };
  const next=()=>{ L.i++; L.checked=false; L.typed=""; render(); if(L.i<L.words.length) setTimeout(()=>speak(L.words[L.i][0]),200); };
  inp.onkeydown=e=>{ if(e.key==="Enter"){ e.preventDefault(); check(); } };
  card.append(inp);
  if(L.checked){
    const r=L.res[L.res.length-1];
    const res=el("div","dres "+(r.ok?"ok":"no"));
    res.append(el("b",null, r.ok? "정답!" : "아쉬워요"));
    const ans=el("div","dans"); ans.append(diffSpans(w, r.ok? w : L.typed), el("span",null,ko)); res.append(ans);
    if(!r.ok && L.typed) res.append(el("p","mine2",`내 답: ${L.typed}`));
    if(tip) res.append(el("p","ltip",tip));
    card.append(res);
  }
  const btn=el("button","btn primary vstart", L.checked? (L.i+1<L.words.length? "다음 단어" : "결과 보기") : "확인"); btn.type="button"; btn.onclick=check; card.append(btn);
  app.append(card);
  if(!L.checked) setTimeout(()=>{ try{ document.getElementById("dinput").focus({preventScroll:true}); }catch(_){} },0);
}

/* ---------- report to teacher ---------- */

document.addEventListener("keydown",e=>{
  if(view.tab==="cards" && view.deck!=null && deckState && !/INPUT|TEXTAREA/.test(e.target.tagName)){
    if(e.key==="ArrowRight") move(1); if(e.key==="ArrowLeft") move(-1);
  }
});
window.addEventListener("hashchange",()=>{ if(window.BANDUP_SLUG || window.BANDUP_START) return; const h=location.hash.replace(/^#/,""); if(h && h!==slug){ location.reload(); } });
if("serviceWorker" in navigator && location.protocol==="https:" && !/claude|claudeusercontent/.test(location.hostname)){
  navigator.serviceWorker.register("sw.js").catch(()=>{});
}
function startBackground(){ capPending(); inboxPull(); cloudBoot(); document.addEventListener("visibilitychange",()=>{ if(document.visibilityState==="visible" && Date.now()-inboxLast>3000) inboxPull(); }); window.addEventListener("bandup-open",()=>{ if(Date.now()-inboxLast>1500) inboxPull(); }); }
/* ---------- unified 앱에서 가져온 기능 (D.uni) ---------- */
// unified 앱의 기능을 수업 앱에서 돌리는 데 필요한 연결 부분이에요. (beta/eunsu_build.py 가 붙여요)
let hearNow=null;
// 듣기 단추: 한 번 더 누르면 멈춰요.
function hearToggle(button,label,make){
  const was=hearNow;
  if(was){ hearNow=null; try{ was.audio.pause(); }catch(_){} was.button.textContent=was.label; if(was.button===button) return; }
  const audio=make(); if(!audio) return;
  button.textContent="■ 멈추기";
  const mine={audio,button,label}; hearNow=mine;
  const end=()=>{ if(hearNow!==mine){ off(); return; } if(!audio.paused && !audio.ended) return; off(); hearNow=null; button.textContent=label; };
  const off=()=>{ audio.removeEventListener("ended",end); audio.removeEventListener("pause",end); };
  audio.addEventListener("ended",end); audio.addEventListener("pause",end);
}
// 수업 앱에는 이용 횟수 제한과 회원 등급이 없어요.
const entitlements=null, mockCap=()=>1, fullTestUnavailable=()=>false, readingTool=()=>null;
function voiceWave(){
  const wave=el("div","bu-wave"); wave.setAttribute("aria-hidden","true");
  for(const h of [10,24,38,25,48,70,37,57,89,64,38,21,41,57,33,18,9]){ const bar=el("i"); bar.style.height=h+"%"; wave.append(bar); }
  return wave;
}
// 홈의 학습 목록에 넣는 줄: 리스닝, 오답 노트 (문법 공부는 아래 문법 탭에 있어요)
function uniRows(list){
  if(!LISTEN) loadListening();
  studyRow(list,"listening","리스닝 연습","Part 1 · Part 2", LISTEN? listenDone().length+" / "+LISTEN_COUNT : "");
  const n=wrongList("l").length+wrongList("g").length;
  studyRow(list,"notes","오답 노트","틀린 문제 다시 풀기",n? n+"문제" : "",()=>go("notes"));
}
Object.assign(homePaths,{
  listening:"M4 14v-2a8 8 0 0 1 16 0v2 M3 14h5v7H3z M16 14h5v7h-5z",
  notes:"M6 3h12v18H6z M9 8h6 M9 12h6 M9 16h4"
});

// Keep the pressed row in view when a longer section above it collapses.
function studyRefresh(button) {
  const top = button.getBoundingClientRect().top;
  const focused = document.activeElement === button;
  render();
  const next = document.getElementById(button.id);
  if (!next) return;
  const shift = next.getBoundingClientRect().top - top;
  if (shift) window.scrollBy(0, shift);
  if (focused) next.focus({preventScroll:true});
}

function studyFold({id, title, subtitle, number, count, leading, open, disabled, toggle, fill}) {
  const box = el("section", "bu-fold");
  const row = el("div", "bu-fold-row");
  const button = homeButton("bu-fold-btn", null, () => {
    toggle(!open);
    studyRefresh(button);
  });
  button.id = "bu-" + id;
  button.disabled = !!disabled;
  button.setAttribute("aria-expanded", String(open));
  if (leading) row.append(leading);
  if (number != null) button.append(el("span", "bu-no", String(number).padStart(2, "0")));
  const text = el("span", "bu-fold-title");
  text.append(el("strong", null, title));
  if (subtitle) text.append(el("small", null, subtitle));
  button.append(text);
  if (count) button.append(el("span", "bu-count", count));
  if (!disabled) button.append(homeIcon("next"));
  row.append(button);
  box.append(row);
  if (open) {
    box.classList.add("bu-expanded");
    const body = el("div", "bu-fold-body");
    fill(body);
    box.append(body);
  }
  return box;
}

function studyList(app) {
  const list = el("div", "bu-study-list");
  app.append(list);
  return list;
}

// Both saved idea prompts and standalone mock questions use the Part folders.
function savedParts(app, groups, stateKey, fill) {
  const list = studyList(app);
  for (const {part, count, items} of groups) {
    const box = studyFold({
      id:stateKey + part, title:"Part " + part, count:count + "개",
      open:count > 0 && view[stateKey] === part, disabled:!count,
      toggle(on) {
        view[stateKey] = on ? part : null;
        view.savedTopic = undefined;
      },
      fill:body => fill(body, part, items)
    });
    box.classList.add("bu-folder");
    list.append(box);
  }
}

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
    .then(state => { if (["listening", "notes"].includes(view.tab)) { view.failed = state === "failed"; render(); } });
}
// Called before every page is drawn. Leaving a unit stops its recording.
function listenLeave() {
  if (!LSN) return;
  // The notes page looks after its own question.
  if (LSN.unit.clips ? view.tab === "notes" && (view.note || noteTab) === "listening" : view.tab === "listening" && view.unit === LSN.unit.id) return;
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
    noteTab = Object.keys(NOTE_KINDS).find(tab => (tab !== "reading" || D.uniReading) && (tab !== "grammar" || D.gparse) && wrongList(NOTE_KINDS[tab]).length) || noteTab;
  }
  view.note = noteTab;
  if (noteTab === "reading" && !D.uniReading || noteTab === "grammar" && !D.gparse) noteTab = "listening";
  app.append(homeButton("back", "‹ 홈", () => go("home")));
  pageHead(app, "오답 노트");
  const tabs = el("div", "bu-bm-tabs");
  tabs.setAttribute("role", "group");
  tabs.setAttribute("aria-label", "오답 노트 종류");
  for (const [key, label, count] of [["reading", "리딩", wrongList("r").length], ["listening", "리스닝", wrongList("l").length], ["grammar", "문법", wrongList("g").length], ["speaking", "스피킹", MH && acCards().length]]) {
    if (key === "speaking" && !D.askCards) continue;
    if (key === "reading" && !D.uniReading || key === "grammar" && !D.gparse) continue;
    const button = homeButton("", label, () => {
      if (key === noteTab) return;
      ACK = null;
      ACBACK = false;
      ACERR = "";
      go("notes", {note:key});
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
    if (view.tab !== "notes" || noteTab !== "reading") return;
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
    line.append(el("span", null, undo.list ? "삭제했어요." : "노트에서 뺐어요."), homeButton("", "되돌리기", () => { wrongReturn(undo.taken); go("notes", {note:noteTab, ...(undo.list ? {list:true} : {order:undo.order, at:undo.at})}); }));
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
  const show = (i, extra) => go("notes", {note:noteTab, ...(order[i] ? {order, at:i} : {}), ...extra});
  if (!set) return show(order.length);
  const top = el("div", "nt-top");
  const place = `${at + 1} / ${order.length}`;
  // A recording can hold several mistakes, so both numbers are shown.
  top.append(el("span", null, kind === "l" ? "" : place), homeButton("", "목록 보기", () => go("notes", {note:noteTab, list:true})));
  app.append(top);
  const host = el("div", "nt-page");
  app.append(host);
  draw(host, set);
  if (held?.added) app.append(el("p", "es-note", `새로 틀린 ${held.added}개도 노트에 넣었어요.`));
  if (held?.right.length) {
    const all = held.right.length === set.keys.length;
    app.append(homeButton("btn primary", all ? "이제 알아요, 빼기" : `맞힌 ${held.right.length}개 빼기`, () => {
      const undo = {taken:wrongTake(held.right), order, at}, rest = all ? order.filter(id => id !== set.id) : order, next = all ? at : at + 1;
      go("notes", {note:noteTab, undo, ...(rest[next] ? {order:rest, at:next} : {})});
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
  top.append(el("span", null, noteTab === "listening" ? `음성 ${sets.length}개 · 틀린 문제 ${sets.reduce((n, x) => n + x.keys.length, 0)}개` : `문제 ${sets.length}개`), homeButton("", "랜덤으로 풀기", () => go("notes", {note:noteTab})));
  for (const set of sets) {
    const [text, place] = describe(set), row = homeButton("nt-row", null, () => go("notes", {note:noteTab, order:noteShuffle(ids, set.id), at:0}));
    const title = el("b", null, text), small = el("small", null, place);
    title.lang = "en";
    row.append(title, small);
    const item = el("div", "nt-item"), out = homeButton("nt-out", null, () => {
      const y = scrollY;
      go("notes", {note:noteTab, list:true, undo:{taken:wrongTake(set.keys), list:true}});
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
    .then(state => { if (["gparse", "notes"].includes(view.tab)) { view.failed = state === "failed"; render(); } });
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
function renderGrammarStudy(app) {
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

(function autoUpdate(){
  const cur=((document.querySelector('script[src*="app.js?v="]')||{}).src||"").split("v=")[1]; if(!cur) return; let last=0; const day0=today();
  const check=()=>{ if(document.visibilityState!=="visible") return; if(MT || REC) return; /* 모의고사·녹음 중에는 새로고침하지 않아요 */ if(today()!==day0){ const a=document.activeElement; if(!(a && /INPUT|TEXTAREA/.test(a.tagName))){ location.reload(); return; } } if(Date.now()-last<60000) return; last=Date.now();
    fetch(location.pathname+"?u="+Date.now(),{cache:"no-store"}).then(r=>r.ok? r.text():"").then(t=>{ const m=t.match(/app\.js\?v=(\d+)/); if(!m || m[1]===cur) return;
      const a=document.activeElement; if(a && /INPUT|TEXTAREA/.test(a.tagName)) return; location.reload(); }).catch(()=>{}); };
  document.addEventListener("visibilitychange",check); setInterval(check,10*60*1000);
})();
boot();
})();
