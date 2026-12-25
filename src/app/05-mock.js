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
  const EX=(D.common&&PROFILE&&PROFILE.exam)||((D.pubAsk||studentToken)&&PROFILE&&PROFILE.goal&&PROFILE.goal.x)||""; const exN=dday(EX);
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
  if((D.pubAsk || studentToken) && calOpen && exN>0 && EX.slice(0,7)!==isoOf(t0).slice(0,7)){ const [ey,em]=EX.split("-").map(Number), g2=el("div","cal-grid"); w.append(el("b","cal-next",`${ey}년 ${em}월`));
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
