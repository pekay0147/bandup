/* ---------- 베타: 모의고사 큐카드 — 앞면은 모의고사에서 나온 질문, 뒷면은 내 답변과 더 좋은 답변 ---------- */
let ACP=0, ACK=null, ACBACK=false, ACOLD=false, ACBUSY=null, ACERR="", ACLOAD=false, ACURL=null;
const acKey=()=>`bandup-askfix-${slug}`;
function acCards(){
  const F=store.get(acKey(),{}), out=[];
  for(const m of mhList()) for(const a of m.answers||[]){ if(!a.q || !String(a.text||"").trim()) continue;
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
function renderAskCards(app){
  pageHead(app,"큐카드","모의고사에서 나온 질문에 다시 답해 보세요.");
  if(!MH || (D.sendRec && !MYREC)){
    app.append(el("p","muted","불러오는 중…"));
    if(!ACLOAD){ ACLOAD=true; Promise.all([MH? MH : mhAll(), D.sendRec? loadMyRec() : null]).then(([l])=>{ MH=l; if(!MYREC) MYREC=[]; ACLOAD=false; if(view.tab==="cards") render(); }); }
    return; }
  const all=acCards();
  const foot=()=>{ if(!(D.cards||[]).length) return; const b=el("button","linkbtn acold","수업 큐카드 보기 ›"); b.type="button"; b.onclick=()=>{ ACOLD=true; render(); scrollTo(0,0); }; app.append(b); };
  if(!all.length){ const p=el("div","panel"); p.append(el("p",null,"아직 카드가 없어요."), el("p","muted small","모의고사에서 답변하면 그 질문이 여기에 카드로 쌓여요."));
    const b=el("button","btn primary","모의고사 보러 가기"); b.type="button"; b.onclick=()=>go("home"); p.append(b); app.append(p); foot(); return; }
  const chips=el("div","pchips acchips");
  for(const [p,l] of [[0,"전체"],[1,"Part 1"],[2,"Part 2"],[3,"Part 3"]]){ const n=p? all.filter(c=>c.part===p).length : all.length; if(!n) continue;
    const b=el("button",null,l); b.type="button"; b.append(el("small",null,String(n))); b.setAttribute("aria-pressed",String(ACP===p)); b.onclick=()=>{ ACP=p; ACK=null; ACBACK=false; ACERR=""; render(); }; chips.append(b); }
  app.append(chips);
  let list=ACP? all.filter(c=>c.part===ACP) : all; if(!list.length){ ACP=0; list=all; }
  let i=Math.max(0,list.findIndex(c=>c.k===ACK)); const c=list[i], a=c.a; ACK=c.k;
  const move=d=>{ const n=i+d; if(n<0||n>=list.length) return; ACK=list[n].k; ACBACK=false; ACERR=""; touchDay(); render(); };
  const card=el("div","accard"+(ACBACK?" isback":"")); card.tabIndex=0; card.setAttribute("role","group"); card.setAttribute("aria-label",ACBACK?"답변 면":"질문 면");
  const top=el("div","actop"); top.append(el("span","mpart",`Part ${c.part}`+(c.part===1&&a.topic? ` · ${a.topic}` : "")), el("span","muted small",mhFmt(c.m))); card.append(top);
  const flip=()=>{ if(card.classList.contains("turn")) return; const done=()=>{ ACBACK=!ACBACK; ACERR=""; render(); const n=document.querySelector(".accard"); if(n){ n.classList.add("land"); n.focus({preventScroll:true}); } };
    if(matchMedia("(prefers-reduced-motion:reduce)").matches) return done(); card.classList.add("turn"); setTimeout(done,150); };
  if(!ACBACK){ const q=el("p","acq",a.q); if(a.q.length>120) q.classList.add("long"); card.append(q, el("p","achint","먼저 소리 내어 답해 보고, 카드를 누르세요")); }
  else {
    card.append(el("p","acqs",a.q));
    const me=el("div","acsec"); me.append(el("span","ailab","내 답변"), el("p","aitxt",a.text)); card.append(me);
    if(a.blob||a.url){ const au=document.createElement("audio"); au.controls=true; au.preload="none"; if(ACURL) URL.revokeObjectURL(ACURL); ACURL=a.blob? URL.createObjectURL(a.blob) : null; au.src=ACURL||a.url; card.append(au); }
    const f=c.fix, best=f&&(f.better||f.corrected);
    if(best){ const ups=Array.isArray(f.upgrades)? f.upgrades : [], bt=el("div","acsec acbest"), hd=el("div","aihd");
      hd.append(el("span","ailab",f.better?"더 좋은 답변":"고친 답변"), speakBtn(best,"더 좋은 답변 듣기")); bt.append(hd, f.better&&ups.length? upText(best,ups) : el("p","aitxt",best));
      if(f.better&&ups.length) bt.append(el("p","muted small","형광 표현을 누르면 뜻이 나와요")); card.append(bt); }
    if(!f || !f.better){ const b=el("button","btn"+(best?"":" primary"), ACBUSY===c.k? "만드는 중이에요…" : "더 좋은 답변 받기"); b.type="button"; b.disabled=!!ACBUSY; b.onclick=()=>acAsk(c); card.append(b); if(ACERR) card.append(el("p","aierr",ACERR)); }
    const fx=(f&&f.fixes)||[]; if(fx.length){ const d=el("details","acfix"), ul=el("ul","ailist"); d.append(el("summary",null,`고친 곳 ${fx.length}개 보기`));
      for(const x of fx){ const li=el("li"), ch=el("p","aich"); ch.append(el("del",null,x.from||""), document.createTextNode(" → "), el("ins",null,x.to||"")); if(x.type){ const t=el("span","aitag",x.type); t.style.setProperty("--c",TCOL[x.type]||"var(--blue)"); li.append(t); } li.append(ch); if(x.why) li.append(el("p","aiwhy",x.why)); ul.append(li); }
      d.append(ul); card.append(d); }
    const nt=mhNote(c.m,a); if(nt){ const n=el("div","recnote"); n.append(el("b",null,"💬 선생님 피드백"), el("p",null,nt)); card.append(n); }
    card.append(el("p","achint","빈 곳을 누르면 질문으로 돌아가요"));
  }
  card.onclick=e=>{ if(e.target.closest("button,a,audio,summary,details,.aiupinfo") || String(getSelection()).length) return; flip(); };
  card.onkeydown=e=>{ if(e.target===card && (e.key==="Enter"||e.key===" ")){ e.preventDefault(); flip(); } };
  let sx=null, sy=0; card.addEventListener("touchstart",e=>{ sx=e.touches[0].clientX; sy=e.touches[0].clientY; },{passive:true});
  card.addEventListener("touchend",e=>{ if(sx==null) return; const dx=e.changedTouches[0].clientX-sx, dy=e.changedTouches[0].clientY-sy; sx=null; if(Math.abs(dx)>60 && Math.abs(dx)>Math.abs(dy)*1.5) move(dx<0?1:-1); },{passive:true});
  app.append(card);
  const nav=el("div","acnav"), pv=el("button","btn","이전"), nx=el("button","btn","다음"); pv.type=nx.type="button"; pv.disabled=i===0; nx.disabled=i===list.length-1; pv.onclick=()=>move(-1); nx.onclick=()=>move(1);
  nav.append(pv, el("span","muted",`${i+1} / ${list.length}`), nx); app.append(nav); foot();
}
