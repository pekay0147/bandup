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
  if(!D || D.common || D.demo || D.enUI) return null;
  if(D.dailyFrom==="sessions"){ const pool=D.cards.filter(c=>(c.sessions||[]).length && D.sessions.some(x=>x.title==="Speaking Matrix" && (c.sessions||[]).includes(x.no))); return dyPick(pool,10,today()+slug+"sm").map(c=>c.id); }
  if(D.group==="other"||D.group==="ielts"||D.group==="church"){ const keep=dySrc; dySrc="mix"; const L=dyCards(); dySrc=keep; if(L.length) setTimeout(()=>dyTranslate(L),800); return L.map(c=>c.id); }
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
  const p1=(P1Q&&!D.common&&!D.demo&&!D.enUI)? reviewP1(5).filter(c=>!((srs[c.id]||{}).due>today())) : [];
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
let podPickOpen=false;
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
  if(!MC_LOADED){ app.append(el("p","muted","불러오는 중…")); mhAll().then(l=>{ MH=l; MC_LOADED=true; if(view.tab==="cards") render(); }); if(D.sendRec && !MYREC) loadMyRec(); return; }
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
