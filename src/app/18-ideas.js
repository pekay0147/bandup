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
  const row=el("div","pchips ifilter");
  for(const [k,l] of (mid? [["all","전체"],["todo","안 한 것"],["mid","하는 중"]] : [["all","전체"],["todo","안 한 것"]])){ const b=el("button",null,l); b.type="button"; b.setAttribute("aria-pressed",String(ideaFilter[part]===k)); b.onclick=()=>{ ideaFilter[part]=k; openKey=null; render(); }; row.append(b); }
  app.append(row);
}
function ideaGo(key,id){ openKey=key; render(); setTimeout(()=>{ const c=document.getElementById(id); if(c) c.scrollIntoView({behavior:"smooth",block:"start"}); },50); }
function qList(qs,isDone,toggle){
  const ul=el("ul","qlist");
  qs.forEach((q,i)=>{ const on=isDone(q), li=el("li","qrow"+(on?" done":"")); const b=el("button","qchk","✓"); b.type="button"; b.setAttribute("aria-pressed",String(on)); b.setAttribute("aria-label",(on?"연습 표시 해제: ":"연습했어요 표시: ")+q);
    b.onclick=e=>{ e.stopPropagation(); toggle(q); touchDay(); render(); }; li.append(b, el("span",null,`${i+1}. ${q}`)); ul.append(li); });
  return ul;
}
function ideaEmpty(app,f){ const e=el("div","empty"); e.append(el("p",null, f==="todo"? "전부 연습했어요! 👏" : "해당하는 주제가 없어요.")); app.append(e); }
function renderP1Prog(app){
  const dn=new Set(ideaDone().p1), T=P1Q.topics, cnt=tp=>tp.qs.filter(q=>dn.has(p1Id(q))).length;
  const total=T.reduce((a,t)=>a+t.qs.length,0), done=T.reduce((a,t)=>a+cnt(t),0);
  ideaHead(app,done,total,"문항",()=>{ const s=Number(ideaLast().p1)||0; for(let k=0;k<T.length;k++){ const i=(s+k)%T.length; if(cnt(T[i])<T[i].qs.length){ ideaFilter.p1="all"; ideaSetLast("p1",i); return ideaGo("p1-"+i,"p1t"+i); } } },"p1",true);
  let shown=0;
  T.forEach((tp,i)=>{ const n=cnt(tp), tot=tp.qs.length, key="p1-"+i; if(openKey!==key && !ideaPass(ideaFilter.p1,n,tot)) return; shown++;
    const hd=el("div"); hd.append(el("b",null,tp.ko), el("span","icnt"+(n===tot?" full":""),`${tp.en} · ${n===tot?"✓ ":""}${n}/${tot}`));
    const card=fold(key,hd,b=>{ b.append(qList(tp.qs,q=>dn.has(p1Id(q)),q=>{ ideaToggle("p1",p1Id(q)); ideaSetLast("p1",i); })); p1Vocab(tp,b); });
    card.id="p1t"+i; card.classList.add("p1sec"); if(n===tot) card.classList.add("seen"); app.append(card); });
  if(!shown) ideaEmpty(app,ideaFilter.p1);
  app.append(el("p","muted small","참고: "+P1Q.source));
}
function p3ProgHead(app){
  const dn=new Set(ideaDone().p3), I=P3.items, cnt=it=>it.qs.filter(q=>dn.has(p3Id(it.no,q))).length;
  const total=I.reduce((a,t)=>a+t.qs.length,0), done=I.reduce((a,t)=>a+cnt(t),0);
  ideaHead(app,done,total,"문항",()=>{ const s=Math.max(0,I.findIndex(x=>x.no===ideaLast().p3)); for(let k=0;k<I.length;k++){ const it=I[(s+k)%I.length]; if(cnt(it)<it.qs.length){ ideaFilter.p3="all"; p3CatSel="all"; ideaSetLast("p3",it.no); return ideaGo("p3-"+it.no,"p3c-"+it.no); } } },"p3",true);
}
function p3ProgCard(it,dn){
  const n=it.qs.filter(q=>dn.has(p3Id(it.no,q))).length, tot=it.qs.length, key="p3-"+it.no; if(openKey!==key && !ideaPass(ideaFilter.p3,n,tot)) return null;
  const hd=el("div"); hd.append(el("span","from2",(it.no>=70? `Part 2 추가 #${it.no}` : `Part 2 #${it.no}`)), el("b",null,it.topic), el("span","icnt"+(n===tot?" full":""),`${n===tot?"✓ ":""}${n}/${tot}`));
  const card=fold(key,hd,b=>{ b.append(qList(it.qs,q=>dn.has(p3Id(it.no,q)),q=>{ ideaToggle("p3",p3Id(it.no,q)); ideaSetLast("p3",it.no); })); });
  card.id="p3c-"+it.no; card.classList.add("p3sec"); if(n===tot) card.classList.add("seen"); return card;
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
  hd.append(el("span","from2", (seen? "✓ " : "")+`#${it.no}`), el("b",null,it.topic));
  if(it.answer) hd.append(el("span","ans-chip",`답변: ${it.answer}`));
  if(D.p2save && !D.ideaProg && openKey==="p2-"+it.no && !seen){ const L=p2Seen(); L.push(it.no); store.set(`bandup-p2seen-${slug}`,L); }
  const card=fold("p2-"+it.no, hd, b=>{
    if(it.intro) b.append(el("p","p2intro",it.intro));
    if(it.points.length){ b.append(el("span","idea-lab","말할 거리")); const ol=el("ol","pts"); it.points.forEach(x=>{ const li=el("li"); li.append(el("span","pe2",x)); ol.append(li); }); b.append(ol); }
    if(it.alts&&it.alts.length){ b.append(el("span","idea-lab","다른 답변 아이디어")); const ex=el("div","alts"); it.alts.forEach(x=>ex.append(el("span",null,x))); b.append(ex); }
    if(D.ideaProg){ const ck=el("button","btn p2chk"+(seen?" on":""), seen? "✓ 연습했어요 (누르면 취소)" : "연습했어요로 표시"); ck.type="button"; ck.onclick=e=>{ e.stopPropagation(); let L=p2Seen(); L= L.includes(it.no)? L.filter(x=>x!==it.no) : [...L,it.no]; store.set(`bandup-p2seen-${slug}`,L); ideaSetLast("p2",it.no); touchDay(); render(); }; b.append(ck); }
  });
  card.id="p2c-"+it.no; if(seen) card.classList.add("seen");
  if(D.p2save){ const on=p2Saved().includes(it.no); const st=el("button","p2star"+(on?" on":""),on?"★":"☆"); st.type="button"; st.setAttribute("aria-label", on? "저장 해제" : "답하기 어려운 주제로 저장"); st.setAttribute("aria-pressed",String(on));
    st.onclick=e=>{ e.stopPropagation(); let L=p2Saved(); L= L.includes(it.no)? L.filter(x=>x!==it.no) : [...L,it.no]; store.set(`bandup-p2save-${slug}`,L); render(); }; card.classList.add("hasstar"); card.prepend(st); }
  return card;
}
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



