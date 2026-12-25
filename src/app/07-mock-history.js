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
  for(const [part,F] of Object.entries(mt.fix||{})){ if(!F||!F.keys||!F.items) continue; F.keys.forEach((k,j)=>{ const a=answers.find(x=>x.i===k); const it=F.items[j]; if(a&&it) a.fix={corrected:it.corrected||"",fixes:(it.fixes||[]).map(f=>({from:f.from,to:f.to,why:f.why,type:f.type}))}; }); }
  const rec={id:mt.id||String(Date.now()),at:new Date(Date.now()+9*3600e3).toISOString().slice(0,19),answers};
  try{ const db=await mhDB(); const tx=db.transaction("mocks","readwrite"); const os=tx.objectStore("mocks"); os.put(rec);
    const all=await mhAll(); all.slice(MH_MAX).forEach(x=>os.delete(x.id)); }catch(_){}
  MH=null;
}
function mhSrv(m){ const fx=n=>((m.fixes&&m.fixes[n]&&m.fixes[n].items)||[]); return {id:m.m,at:m.at,server:true,answers:(m.answers||[]).map(a=>{ const f=fx(a.part).find(x=>x.q===a.q); return {part:a.part,q:a.q,audio:a.audio||"",text:a.transcript||"",url:a.url||"",fix:f? {corrected:f.corrected||"",fixes:(f.fixes||[]).map(z=>({from:z.from,to:z.to}))} : null}; })}; }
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
  const SENT=mhSentSet(m), canSend=D.sendRec && !m.server && aiOn(); const pick=new Set();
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
    if(D.sendRec && aiOn()) app.append(el("p","muted small","🎙️ 모의고사가 끝나면 원하는 답변을 골라 선생님께 보낼 수 있어요."));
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
    if(D.sendRec && aiOn()){ const sd=el("button","btn primary","🎙️ 선생님께 녹음 보내기"); sd.type="button"; sd.onclick=bm.onclick; e.append(sd,again,bm,home); } else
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

