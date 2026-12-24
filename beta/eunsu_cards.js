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
  ACBUSY=null; if(view.tab==="cards") render();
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
function renderAskCards(app){
  ACSEL=null;
  pageHead(app,"큐카드","모의고사 Part 1에서 내가 답한 질문이에요.");
  if(ACDEMO){ const n=el("div","acdemo"); n.append(el("span",null,"예시 모의고사로 보는 화면이에요")); const x=el("button","linkbtn","내 카드로 돌아가기"); x.type="button"; x.onclick=()=>acDemo(false); n.append(x); app.append(n); }
  if(!ACDEMO && (!MH || (D.sendRec && !MYREC))){
    app.append(el("p","muted","불러오는 중…"));
    if(!ACLOAD){ ACLOAD=true; Promise.all([MH? MH : mhAll(), D.sendRec? loadMyRec() : null]).then(([l])=>{ MH=l; if(!MYREC) MYREC=[]; ACLOAD=false; if(view.tab==="cards") render(); }); }
    return; }
  const all=acCards();
  const foot=()=>{ if(ACDEMO || !(D.cards||[]).length) return; const b=el("button","linkbtn acold","수업 큐카드 보기 ›"); b.type="button"; b.onclick=()=>{ ACOLD=true; render(); scrollTo(0,0); }; app.append(b); };
  if(!all.length){ const p=el("div","panel"); p.append(el("p",null,"아직 카드가 없어요."), el("p","muted small","모의고사 Part 1에 답하면 그 질문이 여기에 카드로 쌓여요."));
    const b=el("button","btn primary","모의고사 보러 가기"); b.type="button"; b.onclick=()=>go("home"); p.append(b); app.append(p); foot(); return; }
  const list=all;
  let i=Math.max(0,list.findIndex(c=>c.k===ACK)); const c=list[i], a=c.a; ACK=c.k;
  const move=d=>{ const n=i+d; if(n<0||n>=list.length) return; ACK=list[n].k; ACBACK=false; ACERR=""; if(!ACDEMO) touchDay(); render(); };
  const card=el("div","accard"+(ACBACK?" isback":"")); card.tabIndex=0; card.setAttribute("role","group"); card.setAttribute("aria-label",ACBACK?"답변 면":"질문 면");
  const top=el("div","actop"); top.append(el("span","mpart",`Part ${c.part}`+(c.part===1&&a.topic? ` · ${a.topic}` : "")), el("span","muted small",mhFmt(c.m))); card.append(top);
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
