/* ---------- 베타: 아이디어 저장 — Part 1·3은 질문마다, Part 2는 주제마다 ☆ ---------- */
const qsKey=()=>`bandup-qsave-${slug}`;
const qsAll=()=>{ const d=store.get(qsKey(),{})||{}; return {p1:Array.isArray(d.p1)?d.p1:[], p3:Array.isArray(d.p3)?d.p3:[]}; };
function qsToggle(part,id){ const d=qsAll(), i=d[part].indexOf(id); if(i>=0) d[part].splice(i,1); else d[part].push(id); store.set(qsKey(),d); }
const qsStar=(part,idOf)=>({on:q=>qsAll()[part].includes(idOf(q)), tog:q=>qsToggle(part,idOf(q))});
function starBtn(on,label,fn){ const b=el("button","qstar"+(on?" on":""),on?"★":"☆"); b.type="button"; b.setAttribute("aria-pressed",String(on)); b.setAttribute("aria-label",(on?"저장 해제: ":"저장: ")+label); b.onclick=e=>{ e.stopPropagation(); fn(); touchDay(); render(); }; return b; }
// 연습 표시는 질문마다가 아니라 주제마다: 제목 앞 동그라미 하나 (저장 탭에는 없음)
function topicChk(card,on,label,fn){ if(ideaPart==="sv") return card; const b=el("button","qchk tchk","✓"); b.type="button"; b.setAttribute("aria-pressed",String(on)); b.setAttribute("aria-label",(on?"연습 표시 해제: ":"연습했어요 표시: ")+label);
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
