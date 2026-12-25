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
let view={tab:"home"};   // home | cards(deck?) | review | notes
let deckState=null, reviewState=null, picked=null, flipped=false, noteFilter="전체", noteSession="all", cardMode="session", selSession=null, selPod=null, randCount=10, randKind="all";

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
    if(s.group==="church" || s.group==="other"){ const gr=await fetch("data/groups/"+s.group+".json",{cache:"no-cache"}).then(r=>r.ok? r.json():null).catch(()=>null); if(gr) for(const k of Object.keys(gr)) if(!["slug","name","form","group"].includes(k) && !(k==="words" && s.words && s.words.length) && !(s.lessons && ["sessions","cards","podDaily"].includes(k))) s[k]=gr[k]; if(s.lessons){ s.sessions=s.sessions||[]; s.cards=s.cards||[]; } }
    if(s.group==="church" && s.sessions){ const td=today(); const hide=new Set(s.sessions.filter(x=>x.date && x.date>td).map(x=>x.no)); if(hide.size){ s.sessions=s.sessions.filter(x=>!hide.has(x.no)); s.cards=(s.cards||[]).filter(c=>!(c.sessions||[]).length || (c.sessions||[]).some(n=>!hide.has(n))); } }
    D=s; G=g||{};
    if(s.enUI) enUIStart(s.nameEn);
    if(s.release || (s.pub && !s.pubOpen)) s.cloud=true;
    D.podSessions=[];
    if(s.rvCards) D.cards.push(...s.rvCards);
    if(!s.common && !s.demo && !s.enUI){ const TR=store.get("bandup-tr",{}); for(const w of store.get(`bandup-myvoc-${s.slug}`,[])){ if(!w.ex || !/[A-Za-z]/.test(w.ex)) continue; D.cards.push({id:"rvm-"+w.t, kind:"ko", type:"표현", sessions:[], plabel:"단어장 복습 · "+w.w, en:w.ex, hint:w.w, ko: TR[w.ex] || `'${w.ko||w.w}' 표현을 넣어 영어로 말해 보세요`, gram:`<em>${String(w.w).replace(/[<>&]/g,"")}</em> = ${String(w.ko||"").replace(/[<>&]/g,"")}`}); }
      const miss=D.cards.filter(c=>c.id.startsWith("rvm-") && !TR[c.en]); if(miss.length) setTimeout(()=>dyTranslate(miss),1500); }
    if((s.group==="ielts" || s.podFiles) && !s.noPod){ const pv=store.get(`bandup-podsel-${s.slug}`,null); const pu=((pv&&pv.url)||(!pv&&s.pod&&s.pod.url)||"");
      const files= s.podFiles || [s.podFile || ("groups/"+(/solid-joys/i.test(pu)? "church" : "other"))];
      const docs=await Promise.all(files.map(p=>fetch("data/"+p+".json",{cache:"no-cache"}).then(r=>r.ok? r.json():null).catch(()=>null)));
      let n=0; const all=[];
      docs.forEach((pg,fi)=>{ if(!pg || !pg.cards || !pg.sessions) return; const map={};
        pg.sessions.filter(x=>x.link && !(x.date && x.date>today())).forEach(x=>{ n++; map[x.no]=n; all.push({...x, no:n, date:x.date||""}); });
        for(const c of pg.cards){ const ps=(c.sessions||[]).map(k=>map[k]).filter(Boolean); if(!ps.length) continue; const se=all.find(x=>x.no===ps[0]);
          D.cards.push({...c, id:(fi? "pd"+fi+"-" : "pd-")+c.id, sessions:[], psessions:ps, plabel:(se.link.src||"팟캐스트")+" · "+(se.link.date||"")}); } });
      all.sort((a,b)=>String(a.date).localeCompare(String(b.date))); D.podSessions=all; D.podName=[...new Set(all.map(x=>x.link.src).filter(Boolean))].join(" · "); }
    [P2,LS,P1Q,P3,P2X]=await Promise.all(["data/part2.json","data/listening.json","data/part1q.json","data/part3.json","data/part2x.json"].map(u=>fetch(u,{cache:"no-cache"}).then(r=>r.ok? r.json():null).catch(()=>null)));
    if(s.grammar) await grLoad();
    NOTICE=await fetch("data/notice.json",{cache:"no-cache"}).then(r=>r.ok? r.json():null).catch(()=>null);
  }catch(e){ app.textContent=""; const x=el("div","empty"); x.append(el("h2",null,"카드를 불러오지 못했어요"), el("p",null,"인터넷 연결을 확인하고 다시 열어 주세요. 계속 안 되면 선생님께 링크를 다시 받아 주세요.")); app.append(x); return; }
  if(D.pub){ pubFrom(); await pubAuthReturn(); }
  if(!studentToken) store.set("bandup-slug",slug);
  srs=store.get(`bandup-srs-${slug}`,{}); marks=store.get(`bandup-marks-${slug}`,{}); days=store.get(`bandup-days-${slug}`,[]);
  if(!studentToken) PROFILE=store.get(`bandup-profile-${slug}`,null);
  if((D.common||D.pub) && PROFILE && PROFILE.name) D.name=PROFILE.name;
  if(D.pub) pubVisit();
  document.title= D.demo? "밴드업 체험하기" : !D.name? "밴드업 아이엘츠" : `${D.name}님 · 밴드업 아이엘츠`;
  $("#who").textContent=new Date().toLocaleDateString("ko-KR",{month:"long",day:"numeric",weekday:"long"}); const br=document.querySelector(".brand"); if(br) br.innerHTML="Band<span>up</span>";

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
const sessLabel=c=>c.plabel? c.plabel : c.type==="내 문장"? "내 문장" : D.common? ((D.sessions.find(x=>x.no===(c.sessions||[])[0])||{}).title||"") : c.vtopic? c.vtopic : (()=>{ const se=D.sessions.find(x=>x.no===(c.sessions||[])[0]); return se&&se.link&&se.link.src? se.link.src+" · "+(se.link.date||"") : se&&se.label? se.label : (c.sessions||[]).join("·")+"회차"; })();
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

