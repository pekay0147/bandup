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
  const segs=[["p1","Part 1",`질문 ${n1}개`],["p2","Part 2",`주제 ${n2}개`],["p3","Part 3",`질문 ${n3}개`]]; if(D.p2save) segs.push(["sv","저장",`주제 ${p2Saved().length}개`]); if(D.p2save) seg.classList.add("four");
  for(const [k,label,sub] of segs){
    const b=el("button"); b.type="button"; b.setAttribute("role","tab"); b.setAttribute("aria-selected",String(ideaPart===k));
    b.append(el("b",null,label), el("span",null,sub)); b.onclick=()=>{ ideaPart=k; openKey=null; render(); }; seg.append(b);
  }
  app.append(seg);
  if(ideaPart==="p1") return renderP1(app);
  if(ideaPart==="p3") return renderP3(app);
  if(ideaPart==="sv" && D.p2save) return renderP2Saved(app);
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
