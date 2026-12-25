/* ---------- 젤리 로비 (담은 단어·북마크로 하는 퀴즈 놀이) ---------- */
const JK=()=>`bandup-jelly-${slug}`;
const J_FLAV=[["#ffc2d6","#ff4f8b"],["#ffd9a0","#ff8a2a"],["#fff1a6","#ffbf1f"],["#cdf7a6","#3fbf5f"],["#b4e1ff","#2e8cff"],["#e2c9ff","#9450ff"],["#ffd6c2","#ff6f52"],["#b8f6e8","#14bf9c"]];
const J_SHAPE={
  bear:{d:'<circle cx="31" cy="20" r="10"/><circle cx="69" cy="20" r="10"/><ellipse cx="50" cy="34" rx="23" ry="19"/><ellipse cx="50" cy="69" rx="26" ry="25"/><ellipse cx="25" cy="58" rx="9" ry="12" transform="rotate(25 25 58)"/><ellipse cx="75" cy="58" rx="9" ry="12" transform="rotate(-25 75 58)"/><ellipse cx="36" cy="91" rx="11" ry="7"/><ellipse cx="64" cy="91" rx="11" ry="7"/>', sp:[37,26], rim:false},
  heart:{d:'<path d="M50 89C22 68 7 52 7 34 7 19 18 9 31 9c9 0 15 5 19 12 4-7 10-12 19-12 13 0 24 10 24 25 0 18-15 34-43 55z"/>', sp:[30,26], rim:true},
  star:{d:'<path d="M50 9l11 23 25 3-18 18 5 25-23-12-23 12 5-25-18-18 25-3z" stroke-linejoin="round" stroke-width="12" stroke="currentColor"/>', sp:[40,30], rim:false},
  ring:{d:'<path fill-rule="evenodd" d="M50 10a40 40 0 1 1 0 80 40 40 0 0 1 0-80zm0 24a16 16 0 1 0 0 32 16 16 0 0 0 0-32z"/>', sp:[30,26], rim:true},
  drop:{d:'<path d="M13 76c0-36 16-62 37-62s37 26 37 62c0 9-6 14-15 14H28c-9 0-15-5-15-14z"/>', sp:[33,32], rim:true, ridge:true},
  bean:{d:'<path d="M24 22c14-12 40-10 54 6s16 42 2 54-40 10-54-6-16-42-2-54z"/>', sp:[32,28], rim:true}
};
let jUid=0;
function jSvg(shape,flav,opts){ const S=J_SHAPE[shape]||J_SHAPE.drop, [lt,dk]=flav, u="jg"+(++jUid), o=opts||{};
  const fillD=S.d.replace(/stroke="currentColor"/,`stroke="url(#${u}a)"`);
  const hiD=S.d.replace(/stroke="currentColor"/,`stroke="url(#${u}b)"`);
  return `<svg viewBox="0 0 100 100" aria-hidden="true"><defs>
<linearGradient id="${u}a" gradientUnits="userSpaceOnUse" x1="30" y1="6" x2="70" y2="98"><stop offset="0" stop-color="${lt}"/><stop offset=".55" stop-color="${dk}" stop-opacity=".92"/><stop offset="1" stop-color="${dk}"/></linearGradient>
<radialGradient id="${u}b" gradientUnits="userSpaceOnUse" cx="${S.sp[0]}" cy="${S.sp[1]}" r="60"><stop offset="0" stop-color="#fff" stop-opacity=".7"/><stop offset=".35" stop-color="#fff" stop-opacity=".18"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></radialGradient>
<radialGradient id="${u}c" gradientUnits="userSpaceOnUse" cx="50" cy="40" r="62"><stop offset=".6" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="${dk}" stop-opacity=".55"/></radialGradient>
<filter id="${u}f" x="-20%" y="-20%" width="140%" height="140%"><feGaussianBlur stdDeviation="1.4"/></filter></defs>
<g opacity="${o.op||.94}" fill="url(#${u}a)">${fillD}</g><g fill="url(#${u}c)">${fillD}</g><g fill="url(#${u}b)">${hiD}</g>
${S.ridge? `<path d="M30 30c-4 12-6 30-6 46M50 16v64M70 30c4 12 6 30 6 46" stroke="#fff" stroke-opacity=".22" stroke-width="3" fill="none" stroke-linecap="round"/>` : ""}
${S.rim? `<g fill="none" stroke="#fff" stroke-opacity=".4" stroke-width="1.6">${S.d}</g>` : ""}
<ellipse cx="${S.sp[0]}" cy="${S.sp[1]}" rx="8" ry="4.5" transform="rotate(-32 ${S.sp[0]} ${S.sp[1]})" fill="#fff" opacity=".9" filter="url(#${u}f)"/>
<circle cx="${S.sp[0]+11}" cy="${S.sp[1]-5}" r="2" fill="#fff" opacity=".95"/></svg>`; }
function jPick(it){ const h=Math.abs([...it.k].reduce((a,c)=>a*31+c.charCodeAt(0)|0,7)); const shapes= it.kind==="s"? ["bear"] : ["heart","star","ring","drop","bean"]; return {shape:shapes[h%shapes.length], flav:J_FLAV[(h>>3)%J_FLAV.length]}; }
const J_GAP=[1,3,7,14,30,60];
function jState(){ const s=store.get(JK(),null); return s&&s.m? s : {m:{}}; }
function jPool(){ const out=[], seen=new Set();
  for(const id of cbmList()){ const c=getCard(id); if(!c || !c.en || !c.ko || c.kind==="fix") continue; const k="s:"+id; if(seen.has(k)) continue; seen.add(k); out.push({k, en:c.en, ko:c.ko, kind:"s"}); }
  for(const w of vocAll()){ if(!w.w || !w.ko || !/[A-Za-z]/.test(w.w)) continue; const k="w:"+String(w.w).toLowerCase(); if(seen.has(k)) continue; seen.add(k); out.push({k, en:w.w, ko:String(w.ko).replace(/\s+/g," ").trim(), kind: String(w.w).split(" ").length>=5? "s" : "w"}); }
  return out; }
function jRoaming(max){ const st=jState(), t=today(); const pool=jPool(); const due=[], fresh=[];
  for(const it of pool){ const m=st.m[it.k]; if(!m) fresh.push(it); else if(m.d<=t) due.push(it); }
  return [...due, ...fresh].slice(0, max||12); }
function jMerged(){ const st=jState(), t=today(); return Object.values(st.m).filter(m=>m.d>t).length; }
function jTotal(){ return Object.keys(jState().m).length; }
function jMark(it,ok){ const st=jState(); const m=st.m[it.k]||{n:0}; if(ok){ m.n=Math.min((m.n||0)+1,J_GAP.length); m.d=addD(today(),J_GAP[m.n-1]); st.m[it.k]=m; st.ok=(st.ok||0)+1; } else { st.miss=(st.miss||0)+1; } store.set(JK(),st); }
function jOptions(it){ const nk=t=>String(t||"").replace(/\s+/g," ").trim().toLowerCase();
  if(it.kind!=="s"){ const near=dxPick({w:it.en,ko:it.ko}, jPool().filter(x=>x.k!==it.k && x.kind!=="s").map(x=>({w:x.en,ko:x.ko})), 2, 3).map(x=>x.w); if(near.length>=3) return [it.en,...near].sort(()=>Math.random()-.5); }
  const pool=jPool().filter(x=>x.k!==it.k && x.kind===it.kind && nk(x.en)!==nk(it.en) && nk(x.ko)!==nk(it.ko)); // 뜻이 같은 단어는 보기에서 빼기 (정답이 두 개처럼 보이지 않게)
  let extra= it.kind==="s"? (D.cards||[]).filter(c=>c.en && c.en!==it.en).map(c=>({en:c.en})) : Object.keys(G||{}).filter(w=>w.length>3 && w!==it.en.toLowerCase()).map(w=>({en:w}));
  const pick=a=>a.sort(()=>Math.random()-.5); const opts=[], seenO=new Set([nk(it.en)]);
  for(const x of pick(pool)){ if(opts.length>=3) break; if(seenO.has(nk(x.en))) continue; seenO.add(nk(x.en)); opts.push(x.en); }
  for(const x of pick(extra)){ if(opts.length>=3) break; if(seenO.has(nk(x.en))) continue; seenO.add(nk(x.en)); opts.push(x.en); }
  return pick([it.en, ...opts]); }
function jBlob(it,size){ const b=el("button","jel"+(it.kind==="s"?" js":"")); b.type="button"; if(size) b.style.setProperty("--js",size+"px"); const pk=jPick(it); b.style.setProperty("--jsh",pk.flav[1]+"66");
  b.setAttribute("aria-label","젤리 잡기"); const w=el("span","jw"); w.style.animationDelay=(-Math.random()*2).toFixed(2)+"s"; w.innerHTML=jSvg(pk.shape,pk.flav); b.append(w); return b; }
// 떠다니는 젤리 판 (field 안에서 튕겨 다님). onCatch(it, el) 로 퀴즈를 띄워요.
function jField(field, items, onCatch, size){ const J=[]; const W=()=>field.clientWidth, H=()=>field.clientHeight; let paused=null;
  items.forEach((it,i)=>{ const e=jBlob(it,size); field.append(e); const sz=size||(it.kind==="s"?64:54); const o={it,e,sz,x:Math.random()*Math.max(1,W()-sz),y:Math.random()*Math.max(1,H()-sz),vx:(Math.random()-.5)*1.2,vy:(Math.random()-.5)*1.2,boost:0,alive:true};
    e.onclick=ev=>{ ev.stopPropagation(); if(!o.alive || paused) return; paused=o; e.classList.add("caught"); onCatch(o); }; J.push(o); });
  const avoid=field.querySelector(".jbig");
  const step=()=>{ if(!field.isConnected) return; const w=W(), h=H(); const c=avoid? {x:w/2,y:h/2,r:avoid.offsetWidth/2+10} : null;
    for(const o of J){ if(!o.alive || o===paused) continue; const sp=1+o.boost; o.boost*=.97; o.x+=o.vx*sp; o.y+=o.vy*sp;
      if(o.x<0){o.x=0;o.vx=Math.abs(o.vx);} if(o.x>w-o.sz){o.x=w-o.sz;o.vx=-Math.abs(o.vx);} if(o.y<0){o.y=0;o.vy=Math.abs(o.vy);} if(o.y>h-o.sz){o.y=h-o.sz;o.vy=-Math.abs(o.vy);}
      if(c){ const dx=o.x+o.sz/2-c.x, dy=o.y+o.sz/2-c.y, d=Math.hypot(dx,dy)||1; if(d<c.r+o.sz/2){ o.vx=dx/d*Math.hypot(o.vx,o.vy); o.vy=dy/d*Math.hypot(o.vx,o.vy); o.x+=dx/d*2; o.y+=dy/d*2; } }
      if(Math.random()<.008){ o.vx+=(Math.random()-.5)*.4; o.vy+=(Math.random()-.5)*.4; const v=Math.hypot(o.vx,o.vy); if(v>1.4){ o.vx*=1.4/v; o.vy*=1.4/v; } if(v<.3){ o.vx*=2; o.vy*=2; } }
      o.e.style.transform=`translate(${o.x}px,${o.y}px)`; }
    requestAnimationFrame(step); };
  requestAnimationFrame(step);
  return { J, release(o,ok){ paused=null; o.e.classList.remove("caught"); if(!ok){ o.boost=3; o.e.classList.add("sad"); setTimeout(()=>o.e.classList.remove("sad"),2500); } },
    merge(o,tx,ty,done){ paused=null; o.alive=false; o.e.classList.add("merge"); o.e.style.transform=`translate(${tx-o.sz/2}px,${ty-o.sz/2}px) scale(.2)`; setTimeout(()=>{ o.e.remove(); done&&done(); },650); },
    left(){ return J.filter(o=>o.alive).length; } }; }
function jQuiz(it, done){ const old=document.querySelector(".jsheet"); if(old) old.remove();
  const sh=el("div","jsheet"); const card=el("div","jcard"); sh.append(card); document.body.append(sh);
  card.append(el("span","jq", it.kind==="s"? "이 문장을 영어로?" : "이 뜻의 영어는?"), el("p","jko",it.ko));
  const ops=el("div","jops"+(it.kind==="s"?" long":"")); let answered=false;
  jOptions(it).forEach(o=>{ const b=el("button","jop",o); b.type="button"; b.onclick=()=>{ if(answered) return; answered=true; const ok=o===it.en;
      b.classList.add(ok?"ok":"no"); if(!ok) [...ops.children].forEach(x=>{ if(x.textContent===it.en) x.classList.add("ok"); }); jMark(it,ok); if(ok) speak(it.en);
      setTimeout(()=>{ sh.remove(); done(ok); }, ok? 450 : 1300); }; ops.append(b); });
  const x=el("button","jx","나중에"); x.type="button"; x.onclick=()=>{ if(answered) return; answered=true; sh.remove(); done(null); };
  card.append(ops,x); }
function jBigPaint(big){ const n=jTotal(); big.style.setProperty("--bs",Math.min(190,120+n*2.2)+"px"); big.querySelector(".jbn").textContent=String(jMerged());
  const box=big.querySelector(".jin"); const st=jState(); const keys=Object.keys(st.m).slice(-36); box.textContent="";
  keys.forEach((k,i)=>{ const pk=jPick({k,kind:k.startsWith("s:")?"s":"w"}); const m=el("i","jmini"); const a=i*2.399, r=Math.sqrt((i+.5)/Math.max(keys.length,1)); m.style.left=(50+Math.cos(a)*r*30)+"%"; m.style.top=(60+Math.sin(a)*r*20)+"%"; m.style.transform=`translate(-50%,-50%) rotate(${(i*47)%360}deg)`; m.innerHTML=jSvg(pk.shape,pk.flav,{op:.85}); box.append(m); }); }
function renderJelly(app){
  const pool=jPool(); const R=jRoaming(12);
  const hd=el("div","jhead"); const t=el("div"); t.append(el("h1",null,"젤리 로비"), el("p","lead","돌아다니는 젤리를 눌러서 맞히면 가운데 큰 젤리에 합체돼요.")); hd.append(t); app.append(hd);
  const field=el("div","jfield"); const big=el("div","jbig"); big.innerHTML='<div class="jmold">'+jSvg("drop",["#f3e8ff","#c39bff"],{op:.55})+'<div class="jin"></div></div><b class="jbn">0</b>'; field.append(big); app.append(field);
  const info=el("p","jinfo",""); app.append(info);
  const paintInfo=left=>{ info.textContent= left? `남은 젤리 ${left}마리 · 합체 ${jMerged()}마리` : (pool.length? "🎉 모두 합체 완료! 복습할 때가 되면 젤리가 다시 나타나요." : "단어장에 단어를 담거나 큐카드를 북마크(☆)하면 젤리가 생겨요."); };
  jBigPaint(big);
  if(!R.length){ paintInfo(0); big.classList.add("happy"); return; }
  const F=jField(field, R, o=>{ jQuiz(o.it, ok=>{ if(ok){ F.merge(o, field.clientWidth/2, field.clientHeight/2, ()=>{ big.classList.remove("boing"); void big.offsetWidth; big.classList.add("boing"); jBigPaint(big); const l=F.left(); paintInfo(l); if(!l) big.classList.add("happy"); }); } else F.release(o,false); }); });
  paintInfo(R.length);
}
function vocAddKo(w,ko,ex){ w=String(w).replace(/\s+/g," ").trim(); if(!w) return false; const key=`bandup-myvoc-${slug}`; if(vocAll().some(x=>String(x.w).toLowerCase()===w.toLowerCase())) return false;
  const it={w,ko:ko||"",ex:ex||"",t:Date.now()}; const m=store.get(key,[]); m.push(it); store.set(key,m); return true; } // 첨삭의 형광 표현: AI 가 준 뜻을 그대로 담아요
function vocQuickAdd(w,sent){ w=String(w).replace(/\s+/g," ").trim(); if(!w) return false; const key=`bandup-myvoc-${slug}`; if(vocAll().some(x=>String(x.w).toLowerCase()===w.toLowerCase())) return false;
  const it={w,ko:"",ex: sent? w : "",t:Date.now()}; const m=store.get(key,[]); m.push(it); store.set(key,m);
  vocLookup(w).then(r=>{ const mm=store.get(key,[]); const y=mm.find(z=>z.t===it.t); if(!y) return; y.ko=r.ko||y.ko; if(!y.ex) y.ex=r.ex||""; if(r.base){ y.base=r.base; y.form=r.form; } if(r.src==="d") y.src="d"; y.tried=today(); store.set(key,mm); }); return true; }
let scrSel=[], scrTrQueue=[], scrTrBusy=false;
function scrParas(text){ const lines=String(text).split(/\n+/).map(x=>x.trim()).filter(x=>/[A-Za-z]{2}/.test(x)); const out=[];
  for(const ln of lines){ const prev=out[out.length-1]; const words=ln.split(/\s+/).length;
    if(prev && !/[.!?:]["”’']?$/.test(prev) && prev.split(/\s+/).length>=4 && (words>=2) && (/^[a-z(“"'‘]/.test(ln) || /[,;\-–—]$/.test(prev) || prev.length>35)) out[out.length-1]=prev+" "+ln;
    else out.push(ln); }
  return out; }
async function trOne(line){ const TR=store.get("bandup-tr",{}); if(TR[line]) return TR[line]; let t="";
  try{ const r=await fetch("https://translate.googleapis.com/translate_a/single?client=gtx&sl=en&tl=ko&dt=t&q="+encodeURIComponent(line)).then(x=>x.ok? x.json():null); t=r&&r[0]? r[0].map(x=>x[0]).join("").trim() : ""; }catch(_){ }
  if(!t){ try{ const mm=await fetch("https://api.mymemory.translated.net/get?langpair=en|ko&q="+encodeURIComponent(line.slice(0,480))).then(x=>x.ok? x.json():null); t=mm&&mm.responseData&&String(mm.responseData.translatedText||"").trim()||""; if(/MYMEMORY WARNING/i.test(t)) t=""; }catch(_){ } }
  if(t){ const T2=store.get("bandup-tr",{}); T2[line]=t; store.set("bandup-tr",T2); } return t; }
async function scrTranslate(){ if(scrTrBusy) return; scrTrBusy=true;
  while(scrTrQueue.length){ const [line,elx]=scrTrQueue.shift(); if(!elx.isConnected) continue; const t=await trOne(line); elx.textContent= t || "(번역을 불러오지 못했어요)"; }
  scrTrBusy=false; }
function renderScreens(app){
  const back=el("button","back","‹ 홈"); back.type="button"; back.onclick=()=>{ scrSel=[]; go("home"); }; app.append(back);
  const key=`bandup-screens-${slug}`; const list=store.get(key,[]).slice().reverse();
  pageHead(app,"캡쳐한 글","모르는 단어를 누르면 노랗게 골라져요. 붙어 있는 단어 여러 개를 고르면 표현(예: take for granted)으로 담겨요. 다 고르고 아래 '단어장에 담기'를 누르세요.");
  if(!list.length){ app.append(el("p","muted small","가져온 화면이 없어요.")); return; }
  const H=new Set(vocAll().map(x=>String(x.w).toLowerCase()));
  const bar=el("div","scrbar"); const bt=el("span","scrbt",""); const bb=el("button","btn primary","단어장에 담기"); bb.type="button"; const bc=el("button","nav","취소"); bc.type="button"; bar.append(bt,bc,bb);
  const paint=()=>{ document.querySelectorAll(".scrw.sel,.scrw.selL,.scrw.selR").forEach(x=>x.classList.remove("sel","selL","selR")); const ks=new Set(scrSel.map(x=>x.k)); scrSel.forEach(s=>{ const e=document.querySelector(`.scrw[data-k="${s.k}"]`); if(!e) return; e.classList.add("sel"); if(ks.has(s.line+"-"+(s.i-1))) e.classList.add("selL"); if(ks.has(s.line+"-"+(s.i+1))) e.classList.add("selR"); }); const g=scrGroups(); bt.textContent= g.length? g.join(" · ") : ""; bar.classList.toggle("on", scrSel.length>0); };
  const scrGroups=()=>{ const by={}; for(const s of scrSel){ (by[s.line]=by[s.line]||[]).push(s); } const out=[]; for(const ln of Object.keys(by)){ const arr=by[ln].sort((a,b)=>a.i-b.i); let cur=[arr[0]]; for(let j=1;j<arr.length;j++){ if(arr[j].i===cur[cur.length-1].i+1) cur.push(arr[j]); else { out.push(cur.map(x=>x.w).join(" ")); cur=[arr[j]]; } } out.push(cur.map(x=>x.w).join(" ")); } return out; };
  bc.onclick=()=>{ scrSel=[]; paint(); };
  bb.onclick=()=>{ let n=0; for(const g of scrGroups()){ const w= (!/\s/.test(g) && /^[A-Z][a-z'-]+$/.test(g))? g.toLowerCase() : g; if(vocQuickAdd(w, w.split(" ").length>=5)){ n++; } } scrSel.forEach(s=>{ const e=document.querySelector(`.scrw[data-k="${s.k}"]`); if(e) e.classList.add("on"); }); scrSel=[]; paint(); toast(n? `✓ ${n}개 담았어요` : "이미 단어장에 있어요",!!n); };
  list.forEach((sc,si)=>{ const p=el("div","panel scrbox"); const hd=el("div","scrhd"); hd.append(el("span","small muted", sc.at? new Date(sc.at).toLocaleString("ko-KR",{month:"numeric",day:"numeric",hour:"2-digit",minute:"2-digit"}) : ""));
    const del=el("button","vcx","다 했어요 · 지우기"); del.type="button"; del.onclick=()=>{ store.set(key,store.get(key,[]).filter(x=>x.id!==sc.id)); scrSel=[]; render(); }; hd.append(del); p.append(hd);
    scrParas(sc.text).forEach((line,li)=>{ const row=el("p","scrline"); const lk=si+"-"+li; let wi=0;
      for(const tok of line.split(/\s+/)){ const m=tok.match(/^([^A-Za-z]*)([A-Za-z][A-Za-z'’-]*[A-Za-z]|[A-Za-z])([^A-Za-z]*)$/); const i=wi++;
        if(!m){ row.append(el("span","scrw plain",tok)); continue; }
        const word=m[2].replace(/’/g,"'"), k=lk+"-"+i; const b=el("button","scrw"+(H.has(word.toLowerCase())?" on":""),tok); b.type="button"; b.dataset.k=k; b.dataset.i=i;
        b.onclick=()=>{ const at=scrSel.findIndex(x=>x.k===k); if(at>=0) scrSel.splice(at,1); else scrSel.push({k,line:lk,i,w:word}); paint(); };
        row.append(b); }
      const wrap=el("div","scrpara"); wrap.append(row);
      if(line.split(/\s+/).length>=3){ const tr=el("p","scrtr",""); const TR=store.get("bandup-tr",{}); if(TR[line]) tr.textContent=TR[line]; else scrTrQueue.push([line,tr]); wrap.append(tr);
        const sents=line.match(/[^.!?]+[.!?]+["”’']?|[^.!?]+$/g).map(x=>x.trim()).filter(x=>x.split(/\s+/).length>=3);
        const sl=el("div","scrsl"); const many=sents.length>1;
        (sents.length? sents : [line]).forEach(x=>{ const r=el("div","scrsr"); r.append(speakBtn(x,"이 문장 듣기"), slowBtn(x)); r.append(el("span","scrst"+(many?"":" one"), many? x : "이 문장 듣기"));
          sl.append(r); });
        wrap.append(sl); }
      p.append(wrap); });
    app.append(p); });
  app.append(el("div","scrspace"), bar); setTimeout(paint,0); scrTranslate();
}
function copyRow(label,val){ const r=el("div","ibrow"); r.append(el("span","small muted",label)); const v=el("code","ibval",val); const b=el("button","vcx","복사"); b.type="button"; b.onclick=async()=>{ try{ await navigator.clipboard.writeText(val); b.textContent="복사됨"; }catch(_){ const g=document.createRange(); g.selectNodeContents(v); const s=getSelection(); s.removeAllRanges(); s.addRange(g); b.textContent="선택됨 · 복사하세요"; } setTimeout(()=>{ b.textContent="복사"; },1800); }; const w=el("div","ibline"); w.append(v,b); r.append(w); return r; }
function renderInbox(app){
  const back=el("button","back","‹ 내 단어장"); back.type="button"; back.onclick=()=>go("vocab"); app.append(back);
  pageHead(app,"어디서든 바로 저장","유튜브·기사·책을 보다가 모르는 단어나 문장을 그 자리에서 밴드업 단어장에 저장해요. 다음에 앱을 열면 뜻과 예문이 채워져서 들어와 있어요.");
  const p1=el("div","panel txbox"); p1.append(el("b",null,"💻 컴퓨터 (크롬·사파리·엣지)"));
  const ol=el("ol","ibsteps"); for(const t of ["아래 코드를 복사해요.","브라우저 북마크바에서 오른쪽 클릭 → 페이지 추가(새 북마크). 이름은 '밴드업 저장', URL 칸에 복사한 코드를 붙여 넣어요.","이제 영어 사이트에서 단어나 문장을 드래그로 선택하고 북마크바의 '밴드업 저장'을 누르면 끝! 작은 창이 떴다가 저장되고 닫혀요.","유튜브는 영상 아래 '…더보기 → 스크립트 표시'를 열면 자막을 드래그할 수 있어요."]) ol.append(el("li",null,t));
  p1.append(ol, copyRow("북마크 URL에 넣을 코드", inboxBookmarklet()));
  if(!IS_MOBILE){ const mb=el("button","btn primary","🪟 작은 밴드업 창 띄우기"); mb.type="button"; mb.onclick=openMini; p1.append(el("p","small muted","또는 아래 버튼을 누르면 유튜브·기사 위에 항상 떠 있는 작은 창이 생겨요. 단어를 드래그해서 창에 끌어다 놓거나, 복사한 뒤 창의 버튼을 누르면 저장돼요. (크롬·엣지에서 가장 잘 돼요)"), mb); }
  if(!IS_MOBILE) app.append(p1);
  const pb=el("div","panel txbox"); pb.append(el("b",null,"📱 아이폰: 뒷면 두 번 톡톡 = 지금 화면 저장"), el("p","small muted","보던 화면 그대로 폰 뒷면을 두 번 치면 화면 속 글이 밴드업으로 들어가요. 나중에 밴드업을 열고 모르는 단어만 톡톡 누르면 끝. 처음 한 번만 설정해요 (1분)."));
  const olb=el("ol","ibsteps");
  if(D.capLink){ for(const t of ["아래 '단축어 받기'를 누르고 → '단축어 추가'를 눌러요.","아이폰 설정 → 손쉬운 사용 → 터치 → 뒷면 탭 → 이중 탭 → 방금 받은 단축어를 골라요.","아무 화면에서 폰 뒷면을 톡톡! 처음에 '허용하시겠습니까?'가 뜨면 '항상 허용'을 눌러요. 그다음부터는 안 물어봐요."]) olb.append(el("li",null,t));
    const gb=el("a","btn primary","⬇️ 단축어 받기"); gb.href=D.capLink; gb.target="_blank"; gb.rel="noopener"; pb.append(olb, gb); }
  else if(CAP_LINK){ for(const t of ["아래 '내 코드'를 복사해요.","'단축어 받기'를 누르고 → '단축어 추가'. 코드를 묻는 칸이 나오면 붙여 넣어요.","아이폰 설정 → 손쉬운 사용 → 터치 → 뒷면 탭 → 이중 탭 → '밴드업 캡쳐'를 골라요.","아무 화면에서 폰 뒷면을 톡톡! 처음에 '허용하시겠습니까?'가 뜨면 '항상 허용'을 눌러요. 그다음부터는 안 물어봐요."]) olb.append(el("li",null,t));
    const gb=el("a","btn primary","⬇️ 단축어 받기"); gb.href=CAP_LINK; gb.target="_blank"; gb.rel="noopener"; pb.append(olb, copyRow("내 코드", D.inbox), gb); }
  else { for(const t of ["단축어 앱 → 오른쪽 위 ＋ → 아래 검색창에서 동작 3개를 차례로 눌러 넣어요: ① 스크린샷 찍기 ② 이미지에서 텍스트 추출 ③ URL 콘텐츠 가져오기","③의 파란 'URL'을 눌러 아래 URL을 붙여 넣어요.","③을 펼쳐서 방법 GET → POST. 요청 본문 JSON에서 '새로운 필드 추가 → 텍스트'를 2번: 키 p_token, 값은 아래 '내 코드' / 키 p_txt, 값은 키보드 위 파란 '이미지에서 추출한 텍스트' → 완료","아이폰 설정 → 손쉬운 사용 → 터치 → 뒷면 탭 → 이중 탭 → 방금 만든 단축어.","처음 칠 때 '허용하시겠습니까?'가 뜨면 '항상 허용'. 끝!"]) olb.append(el("li",null,t));
    pb.append(olb, copyRow("URL", SB_URL+"/rest/v1/rpc/bu_save?apikey="+SB_KEY), copyRow("내 코드", D.inbox)); }
  app.append(pb); if(IS_MOBILE) app.append(p1);
  const p2=el("div","panel txbox"); p2.append(el("b",null,"📱 아이폰 (단축어 앱, 처음 한 번만 설정)"));
  const ol2=el("ol","ibsteps"); for(const t of ["'단축어' 앱 → 오른쪽 위 + → 이름을 '밴드업 저장'으로 정해요.","아래쪽 ⓘ(정보) → '공유 시트에서 보기'를 켜요. 받을 항목은 '텍스트'만 남겨요.","동작 추가에서 'URL 콘텐츠 가져오기'를 넣고, 아래 URL을 붙여 넣어요.","그 동작을 펼쳐서 방법: POST, 헤더 2개(apikey, Authorization)를 아래 값으로 추가해요.","요청 본문: JSON → 필드 2개 추가: p_token(텍스트) = 아래 토큰, p_txt(텍스트) = '단축어 입력'(변수).","끝! 이제 어떤 앱에서든 단어를 선택 → 공유 → '밴드업 저장'을 누르면 앱을 열지 않고 바로 저장돼요."]) ol2.append(el("li",null,t));
  p2.append(ol2, copyRow("URL", SB_URL+"/rest/v1/rpc/bu_add"), copyRow("헤더 apikey", SB_KEY), copyRow("헤더 Authorization", "Bearer "+SB_KEY), copyRow("p_token", D.inbox)); app.append(p2);
  const p3=el("div","panel txbox"); p3.append(el("b",null,"🧪 잘 되는지 시험해 보기"));
  const ti=el("input","txin"); ti.placeholder="예: burnout"; const tb=el("button","btn primary","보내 보기"); tb.type="button"; const tm=el("p","small txmsg","");
  tb.onclick=async()=>{ const v=ti.value.trim(); if(!v) return; tb.disabled=true; tm.textContent="보내는 중…";
    try{ const r=await fetch(SB_URL+"/rest/v1/rpc/bu_add",{method:"POST",headers:{apikey:SB_KEY,Authorization:"Bearer "+SB_KEY,"Content-Type":"application/json"},body:JSON.stringify({p_token:D.inbox,p_txt:v})}); if(!r.ok) throw 0; tm.textContent="보냈어요! 단어장으로 가져오는 중…"; await inboxPull(true); tm.textContent="✓ 단어장에 들어갔어요."; ti.value=""; }
    catch(_){ tm.textContent="보내지 못했어요. 인터넷 연결을 확인해 주세요."; } tb.disabled=false; };
  p3.append(ti,tb,tm); app.append(p3);
}
let txState=null;
function renderTransfer(app){
  const back=el("button","back","‹ 홈"); back.type="button"; back.onclick=()=>{ txState=null; go("home"); }; app.append(back);
  if(D.cloud){ pageHead(app,"계정 · 기록 저장","공부 기록을 계정에 안전하게 보관해요."); renderCloud(app); app.append(el("h2","sec-t","로그인 없이 옮기기 (백업 코드)")); }
  else pageHead(app,"공부 기록 옮기기","폰을 바꾸거나 앱을 다시 설치할 때 쓰세요. 단어장, 복습 일정, 북마크, 공부한 날이 그대로 옮겨져요.");
  const S=txState||(txState={});
  const p1=el("div","panel txbox"); p1.append(el("b",null,"1. 지금 쓰던 폰에서"), el("p","small muted","아래 버튼을 눌러 기록 코드를 복사한 뒤, 카카오톡 '나와의 채팅' 등에 붙여 넣어 두세요."));
  const mk=el("button","btn primary","기록 코드 복사하기"); mk.type="button"; const st1=el("p","small txmsg",S.msg1||"");
  mk.onclick=async()=>{ mk.disabled=true; st1.textContent="만드는 중…"; try{ const code=await txPack(); S.code=code; let ok=false;
      try{ await navigator.clipboard.writeText(code); ok=true; }catch(_){ }
      if(!ok && navigator.share){ try{ await navigator.share({text:code}); ok=true; }catch(_){ } }
      S.msg1= ok? `복사했어요 (단어 ${store.get(`bandup-myvoc-${slug}`,[]).length}개 포함). 새 폰 앱에서 붙여 넣으세요.` : "아래 코드를 길게 눌러 전체 복사해 주세요.";
      render(); }catch(e){ st1.textContent="코드를 만들지 못했어요."; mk.disabled=false; } };
  p1.append(mk, st1);
  if(S.code){ const ta=el("textarea","txcode"); ta.readOnly=true; ta.value=S.code; ta.rows=3; ta.onclick=()=>ta.select(); p1.append(ta); }
  app.append(p1);
  const p2=el("div","panel txbox"); p2.append(el("b",null,"2. 새 폰에서"), el("p","small muted","새 폰에서 내 밴드업 앱을 열고 여기로 와서, 복사해 둔 코드를 붙여 넣으세요. 새 폰에 있던 기록은 지워지지 않고 합쳐져요."));
  const ta2=el("textarea","txcode"); ta2.placeholder="BANDUP으로 시작하는 코드를 붙여 넣으세요"; ta2.rows=3; const st2=el("p","small txmsg",S.msg2||"");
  const im=el("button","btn primary","기록 가져오기"); im.type="button";
  im.onclick=async()=>{ const v=ta2.value.trim(); if(!v){ st2.textContent="코드를 붙여 넣어 주세요."; return; } im.disabled=true; st2.textContent="가져오는 중…";
    try{ const pk=await txUnpack(v); if(pk.slug && pk.slug!==slug){ st2.textContent="다른 사람 앱의 코드예요. 내 앱에서 만든 코드를 넣어 주세요."; im.disabled=false; return; }
      txMerge(pk); S.msg2=`가져왔어요! 단어장 ${store.get(`bandup-myvoc-${slug}`,[]).length}개, 공부한 날 ${store.get(`bandup-days-${slug}`,[]).length}일.`; location.hash=""; setTimeout(()=>location.reload(),1200); st2.textContent=S.msg2; }
    catch(e){ st2.textContent="코드를 읽지 못했어요. 처음부터 끝까지 전부 붙여 넣었는지 확인해 주세요."; im.disabled=false; } };
  p2.append(ta2, im, st2); app.append(p2);
}

