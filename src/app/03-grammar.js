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

