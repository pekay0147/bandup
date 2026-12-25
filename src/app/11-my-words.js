/* ---------- personal vocabulary (from class "오늘의 단어") ---------- */
let vcMode="list", vcState=null, vcOpen=new Set(), vcQuery="";
function vocAll(){ const mine=store.get(`bandup-myvoc-${slug}`,[]); const hid=new Set(store.get(`bandup-vochide-${slug}`,[])); return [...mine.slice().reverse().map(w=>({...w,mine:true})), ...(D.words||[]).filter(w=>!hid.has(w.w.toLowerCase())).slice().sort((a,b)=>(b.s||0)-(a.s||0))]; }
let vcAdd=false, vcOcr=null;
let DICT=null;
function loadDict(){ if(DICT) return Promise.resolve(DICT); return fetch("data/dict.json",{cache:"no-cache"}).then(r=>r.ok? r.json():{}).catch(()=>({})).then(j=>(DICT=j||{})); }
function vocLocal(w){
  const k=w.toLowerCase(); let ko="", ex="";
  if(DICT && DICT[k]) return {ko:DICT[k].ko||"", ex:DICT[k].ex||"", src:"d"};
  for(const se of [...(D.podSessions||[]),...(D.sessions||[])]) for(const v of (se.vocab||[])) if(v.w && v.w.toLowerCase()===k){ ko=ko||v.ko||""; ex=ex||v.ex||""; }
  for(const x of (D.words||[])) if(x.w && x.w.toLowerCase()===k){ ko=ko||x.ko||""; ex=ex||x.ex||""; }
  if(P1Q && P1Q.topics) for(const t of P1Q.topics) for(const v of (t.vocab||[])) if(v[0].toLowerCase()===k){ ko=ko||v[1]; ex=ex||v[2]||""; }
  if(!ko && G[k] && G[k][1]) ko=G[k][1];
  return {ko,ex};
}
const IRREG={"arose":["arise","과거형"],"arisen":["arise","과거분사"],"awoke":["awake","과거형"],"awoken":["awake","과거분사"],"was":["be","과거형"],"were":["be","과거형"],"been":["be","과거분사"],"bore":["bear","과거형"],"born":["bear","과거분사"],"beaten":["beat","과거분사"],"became":["become","과거형"],"began":["begin","과거형"],"begun":["begin","과거분사"],"bent":["bend","과거형·과거분사"],"bit":["bite","과거형"],"bitten":["bite","과거분사"],"bled":["bleed","과거형·과거분사"],"blew":["blow","과거형"],"blown":["blow","과거분사"],"broke":["break","과거형"],"broken":["break","과거분사"],"bred":["breed","과거형·과거분사"],"brought":["bring","과거형·과거분사"],"built":["build","과거형·과거분사"],"burnt":["burn","과거형·과거분사"],"bought":["buy","과거형·과거분사"],"caught":["catch","과거형·과거분사"],"chose":["choose","과거형"],"chosen":["choose","과거분사"],"clung":["cling","과거형·과거분사"],"came":["come","과거형"],"crept":["creep","과거형·과거분사"],"dealt":["deal","과거형·과거분사"],"dug":["dig","과거형·과거분사"],"did":["do","과거형"],"done":["do","과거분사"],"drew":["draw","과거형"],"drawn":["draw","과거분사"],"dreamt":["dream","과거형·과거분사"],"drank":["drink","과거형"],"drunk":["drink","과거분사"],"drove":["drive","과거형"],"driven":["drive","과거분사"],"ate":["eat","과거형"],"eaten":["eat","과거분사"],"fell":["fall","과거형"],"fallen":["fall","과거분사"],"fed":["feed","과거형·과거분사"],"felt":["feel","과거형·과거분사"],"fought":["fight","과거형·과거분사"],"fled":["flee","과거형·과거분사"],"flew":["fly","과거형"],"flown":["fly","과거분사"],"forbade":["forbid","과거형"],"forbidden":["forbid","과거분사"],"forgot":["forget","과거형"],"forgotten":["forget","과거분사"],"forgave":["forgive","과거형"],"forgiven":["forgive","과거분사"],"froze":["freeze","과거형"],"frozen":["freeze","과거분사"],"got":["get","과거형"],"gotten":["get","과거분사"],"gave":["give","과거형"],"given":["give","과거분사"],"went":["go","과거형"],"gone":["go","과거분사"],"grew":["grow","과거형"],"grown":["grow","과거분사"],"hung":["hang","과거형·과거분사"],"had":["have","과거형·과거분사"],"heard":["hear","과거형·과거분사"],"hid":["hide","과거형"],"hidden":["hide","과거분사"],"held":["hold","과거형·과거분사"],"kept":["keep","과거형·과거분사"],"knelt":["kneel","과거형·과거분사"],"knew":["know","과거형"],"known":["know","과거분사"],"laid":["lay","과거형·과거분사"],"led":["lead","과거형·과거분사"],"leant":["lean","과거형·과거분사"],"leapt":["leap","과거형·과거분사"],"learnt":["learn","과거형·과거분사"],"lent":["lend","과거형·과거분사"],"lost":["lose","과거형·과거분사"],"made":["make","과거형·과거분사"],"meant":["mean","과거형·과거분사"],"met":["meet","과거형·과거분사"],"overcame":["overcome","과거형"],"paid":["pay","과거형·과거분사"],"rode":["ride","과거형"],"ridden":["ride","과거분사"],"rang":["ring","과거형"],"rung":["ring","과거분사"],"rose":["rise","과거형"],"risen":["rise","과거분사"],"ran":["run","과거형"],"said":["say","과거형·과거분사"],"seen":["see","과거분사"],"sought":["seek","과거형·과거분사"],"sold":["sell","과거형·과거분사"],"sent":["send","과거형·과거분사"],"shook":["shake","과거형"],"shaken":["shake","과거분사"],"shone":["shine","과거형·과거분사"],"shot":["shoot","과거형·과거분사"],"showed":["show","과거형"],"shown":["show","과거분사"],"shrank":["shrink","과거형"],"shrunk":["shrink","과거분사"],"sang":["sing","과거형"],"sung":["sing","과거분사"],"sank":["sink","과거형"],"sunk":["sink","과거분사"],"sat":["sit","과거형·과거분사"],"slept":["sleep","과거형·과거분사"],"slid":["slide","과거형·과거분사"],"spoke":["speak","과거형"],"spoken":["speak","과거분사"],"spent":["spend","과거형·과거분사"],"spilt":["spill","과거형·과거분사"],"spun":["spin","과거형·과거분사"],"stood":["stand","과거형·과거분사"],"stole":["steal","과거형"],"stolen":["steal","과거분사"],"stuck":["stick","과거형·과거분사"],"stung":["sting","과거형·과거분사"],"struck":["strike","과거형·과거분사"],"strove":["strive","과거형"],"striven":["strive","과거분사"],"swore":["swear","과거형"],"sworn":["swear","과거분사"],"swept":["sweep","과거형·과거분사"],"swam":["swim","과거형"],"swum":["swim","과거분사"],"swung":["swing","과거형·과거분사"],"took":["take","과거형"],"taken":["take","과거분사"],"taught":["teach","과거형·과거분사"],"tore":["tear","과거형"],"torn":["tear","과거분사"],"told":["tell","과거형·과거분사"],"thought":["think","과거형·과거분사"],"threw":["throw","과거형"],"thrown":["throw","과거분사"],"understood":["understand","과거형·과거분사"],"undertook":["undertake","과거형"],"undertaken":["undertake","과거분사"],"woke":["wake","과거형"],"woken":["wake","과거분사"],"wore":["wear","과거형"],"worn":["wear","과거분사"],"wept":["weep","과거형·과거분사"],"won":["win","과거형·과거분사"],"withdrew":["withdraw","과거형"],"withdrawn":["withdraw","과거분사"],"wrote":["write","과거형"],"written":["write","과거분사"]};
async function vocLookup(w){ const [r,lm]=await Promise.all([vocLookup0(w), vocLemma(w).catch(()=>null)]); return lm? {...r, base:lm.base, form:lm.form} : r; }
async function vocLemma(w){
  const k=String(w).toLowerCase().trim(); if(!/^[a-z][a-z'-]*$/.test(k) || k.length<4) return null;
  if(IRREG[k]) return {base:IRREG[k][0], form:IRREG[k][1]};
  await loadDict(); const L=new Set([...Object.keys(G||{}), ...Object.keys(DICT||{}), ...((D&&D.words)||[]).map(x=>String(x.w).toLowerCase())]); if(P1Q && P1Q.topics) for(const t of P1Q.topics) for(const v of (t.vocab||[])) L.add(String(v[0]).toLowerCase());
  const C=[]; const add=(b,f)=>{ if(b && b.length>=2 && b!==k) C.push([b,f]); };
  if(/ied$/.test(k)) add(k.slice(0,-3)+"y","과거형·과거분사");
  else if(/ed$/.test(k)){ if(k[k.length-3]===k[k.length-4]) add(k.slice(0,-3),"과거형·과거분사"); add(k.slice(0,-1),"과거형·과거분사"); add(k.slice(0,-2),"과거형·과거분사"); }
  if(/ying$/.test(k)) add(k.slice(0,-4)+"ie","-ing형");
  if(/ing$/.test(k)){ if(k[k.length-4]===k[k.length-5]) add(k.slice(0,-4),"-ing형"); add(k.slice(0,-3)+"e","-ing형"); add(k.slice(0,-3),"-ing형"); }
  if(/ies$/.test(k)) add(k.slice(0,-3)+"y","3인칭 단수·복수형");
  else if(/(ches|shes|sses|xes|zes|oes)$/.test(k)) add(k.slice(0,-2),"3인칭 단수·복수형");
  else if(/[^s]s$/.test(k)) add(k.slice(0,-1),"3인칭 단수·복수형");
  if(!C.length) return null;
  for(const [b,f] of C) if(L.has(b)) return {base:b, form:f};
  try{ const r=await fetch("https://translate.googleapis.com/translate_a/single?client=gtx&sl=en&tl=ko&dt=bd&q="+encodeURIComponent(k)).then(x=>x.ok? x.json():null); const b=r&&r[1]&&r[1][0]&&r[1][0][3]; if(b && String(b).toLowerCase()!==k){ const bb=String(b).toLowerCase(); const hit=C.find(c=>c[0]===bb); return {base:bb, form: hit? hit[1] : (/ed$/.test(k)? "과거형·과거분사" : /ing$/.test(k)? "-ing형" : "변화형")}; } }catch(_){ }
  for(const [b,f] of C.slice(0,3)){ try{ const ok=await fetch("https://api.dictionaryapi.dev/api/v2/entries/en/"+encodeURIComponent(b)).then(x=>x.ok); if(ok) return {base:b, form:f}; }catch(_){ } }
  return null; }
async function vocLookup0(w){
  await loadDict(); const loc=vocLocal(w); if(loc.ko && loc.ex) return loc; const SRC=loc.src? {src:loc.src} : {};
  const u="https://translate.googleapis.com/translate_a/single?client=gtx&sl=en&tl=ko&dt=t&dt=bd&dt=ex&q="+encodeURIComponent(w);
  const r=await fetch(u).then(x=>x.ok? x.json():null).catch(()=>null);
  if(!r){ let ko=loc.ko, ex=loc.ex;
    if(!ko){ try{ const mm=await fetch("https://api.mymemory.translated.net/get?langpair=en|ko&q="+encodeURIComponent(w)).then(x=>x.ok? x.json():null); const t=mm&&mm.responseData&&String(mm.responseData.translatedText||"").trim(); if(t && !/[A-Za-z]{3}/.test(t)) ko=t; }catch(_){ } }
    if(!ex){ try{ const dj=await fetch("https://api.dictionaryapi.dev/api/v2/entries/en/"+encodeURIComponent(w.toLowerCase())).then(x=>x.ok? x.json():null); const xs=[]; (dj||[]).forEach(e=>(e.meanings||[]).forEach(m=>(m.definitions||[]).forEach(d=>{ const s=String(d.example||"").trim(); if(s.split(" ").length>=4 && s.length<=100) xs.push(s); }))); xs.sort((a,b)=>a.length-b.length); if(xs[0]) ex=xs[0].charAt(0).toUpperCase()+xs[0].slice(1)+(/[.!?]$/.test(xs[0])?"":"."); }catch(_){ } }
    return {ko,ex,...SRC}; }
  let ko=loc.ko, ex=loc.ex;
  if(!ko){ const ms=[]; const add=s=>{ s=(s||"").trim(); if(s && s.toLowerCase()!==w.toLowerCase() && !ms.includes(s)) ms.push(s); };
    try{ add(r[0][0][0]); }catch(_){ } try{ (r[1]||[]).forEach(p=>(p[1]||[]).slice(0,2).forEach(add)); }catch(_){ }
    ko=ms.filter(x=>x.length<=14).slice(0,2).join(", ") || ms[0] || ""; }
  if(!ex){ try{ const xs=(r[13]&&r[13][0]||[]).map(e=>String(e[0]||"").replace(/<\/?b>/g,"").trim()).filter(s=>s.split(" ").length>=4 && s.split(" ").length<=12 && !/\s(?!I\b)[A-Z][a-z]/.test(s));
      xs.sort((a,b)=>a.length-b.length); const s=xs[0]||""; if(s) ex=s.charAt(0).toUpperCase()+s.slice(1)+(/[.!?]$/.test(s)?"":"."); }catch(_){ } }
  if(!ex){ try{ const dj=await fetch("https://api.dictionaryapi.dev/api/v2/entries/en/"+encodeURIComponent(w.toLowerCase())).then(x=>x.ok? x.json():null).catch(()=>null);
      const xs=[]; (dj||[]).forEach(e=>(e.meanings||[]).forEach(m=>(m.definitions||[]).forEach(d=>{ const s=String(d.example||"").trim(); if(s.split(" ").length>=4 && s.length<=100) xs.push(s); })));
      xs.sort((a,b)=>a.length-b.length); const s=xs[0]||""; if(s) ex=s.charAt(0).toUpperCase()+s.slice(1)+(/[.!?]$/.test(s)?"":"."); }catch(_){ } }
  if(!ex){ const re=new RegExp("\\b"+w.replace(/[.*+?^${}()|[\]\\]/g,"\\$&")+"\\b","i"); const c=(D.cards||[]).find(c=>c.en && re.test(c.en)); if(c) ex=c.en; }
  return {ko,ex,...SRC};
}
let vcFill=false;
function vocBackfill(){
  if(vcFill) return;
  if(!DICT){ loadDict().then(()=>{ if(view.tab==="vocab") render(); }); return; }
  { const m=store.get(`bandup-myvoc-${slug}`,[]); let ch=false; for(const y of m){ const e=DICT[String(y.w).toLowerCase()]; if(e && !y.own && (y.src!=="d" || (e.ex && y.ex!==e.ex) || (e.ko && y.ko!==e.ko))){ y.ko=e.ko||y.ko; y.ex=e.ex||y.ex; y.src="d"; y.tried=1; delete y.lk; ch=true; } } if(ch){ store.set(`bandup-myvoc-${slug}`,m); if(view.tab==="vocab") setTimeout(render,0); return; } } const mine=store.get(`bandup-myvoc-${slug}`,[]); const need=mine.filter(x=>((!x.ko || !x.ex) && x.tried!==today()) || (!x.lm && !/\s/.test(String(x.w)))); if(!need.length) return;
  vcFill=true;
  (async()=>{ let changed=false; for(const x of need){ const r=await vocLookup(x.w); if(!r.ko && !r.ex){ const m0=store.get(`bandup-myvoc-${slug}`,[]); const y0=m0.find(z=>z.t===x.t); if(y0){ y0.tried=today(); y0.lm=1; store.set(`bandup-myvoc-${slug}`,m0); } continue; } const m=store.get(`bandup-myvoc-${slug}`,[]); const y=m.find(z=>z.t===x.t); if(!y) continue; if(!y.ko) y.ko=r.ko; if(!y.ex) y.ex=r.ex; if(r.base&&!y.base){ y.base=r.base; y.form=r.form; } y.lm=1; y.tried=today(); if(y.ko) delete y.lk; store.set(`bandup-myvoc-${slug}`,m); changed=true; }
    vcFill=false; if(changed && view.tab==="vocab") render(); })();
}
function vocForm(app){
  const f=el("div","mineform vcform");
  const iw=el("input"); iw.id="v-w"; iw.placeholder="예: resilient, give up"; iw.autocomplete="off"; iw.autocapitalize="off"; iw.setAttribute("autocorrect","off"); iw.spellcheck=false;
  const l=el("label",null); l.append(el("span","small muted","영어 단어나 표현"), iw); f.append(l);
  const ik=el("input"); ik.id="v-ko"; ik.placeholder="예: 회복력 있는 (비워 두면 자동)"; ik.autocomplete="off";
  const lk=el("label",null); lk.append(el("span","small muted","뜻 (선택)"), ik); f.append(lk);
  f.append(el("p","small muted","뜻을 비워 두면 뜻과 예문을 자동으로 넣어 드려요."));
  const msg=el("p","small vcmsg","");
  const row=el("div","acts arrows");
  const cancel=el("button","nav","취소"); cancel.type="button"; cancel.onclick=()=>{ vcAdd=false; render(); };
  const save=el("button","btn primary","저장"); save.type="button";
  const go=async()=>{ const w=iw.value.trim().replace(/\s+/g," "); if(!w){ msg.textContent="영어 단어를 적어 주세요."; iw.focus(); return; }
    if(!/[A-Za-z]/.test(w)){ msg.textContent="영어로 적어 주세요."; iw.focus(); return; }
    if(vocAll().some(x=>x.w.toLowerCase()===w.toLowerCase())){ msg.textContent="이미 단어장에 있는 단어예요."; return; }
    const myKo=ik.value.trim();
    save.disabled=true; iw.disabled=true; ik.disabled=true; msg.textContent=myKo? "예문을 찾는 중…" : "뜻과 예문을 찾는 중…";
    const r=await vocLookup(w);
    touchDay(); const mine=store.get(`bandup-myvoc-${slug}`,[]); const it={w,ko:myKo||r.ko||"",ex:r.ex||"",t:Date.now(),tried:1}; if(myKo) it.own=1; if(r.base){ it.base=r.base; it.form=r.form; } if(r.src==="d" && !myKo) it.src="d"; if(!it.ko) it.lk=0; mine.push(it); store.set(`bandup-myvoc-${slug}`,mine);
    vcAdd=false; vcState=null; vcQuery=""; render(); };
  save.onclick=go; iw.onkeydown=e=>{ if(e.key==="Enter"){ e.preventDefault(); ik.focus(); } }; ik.onkeydown=e=>{ if(e.key==="Enter"){ e.preventDefault(); go(); } };
  row.append(cancel,save); f.append(msg,row); app.append(f);
  setTimeout(()=>iw.focus(),50);
}
function renderVocab(app){
  const W=vocAll();
  const back=el("button","back","‹ 홈"); back.type="button"; back.onclick=()=>{ vcAdd=false; vcOcr=null; go("home"); }; app.append(back);
  pageHead(app,"내 단어장",`단어 ${W.length}개`);
  const adds=el("div","vcadds");
  if(!vcAdd || !window.BANDUP_HIDE_ADD_IN_FORM){
    const b1=el("button","vcaddbtn","+ 직접 추가"); b1.type="button";
    b1.onclick=()=>{ vcAdd=true; vcOcr=null; vcMode="list"; render(); };
    adds.append(b1);
  }
  if(D.inbox && (D.capLink || D.capOn) && !D.noInboxBtn){
    const b2=el("button","vcaddbtn","🔗 어디서든 바로 저장"); b2.type="button";
    b2.onclick=()=>go("inbox"); adds.append(b2);
  }
  if(adds.childElementCount) app.append(adds);
  if(vcAdd){ vocForm(app); return; }
  vocBackfill();
  if(!W.length){ app.append(el("p","muted small","아직 단어가 없어요. 큐카드에서 모르는 단어를 눌러 '+ 내 단어장에 추가'를 누르거나, 위의 '+ 직접 추가'로 모아 보세요.")); return; }
  const seg=el("div","modeseg"+(D.vocQuiz?"":" two")); seg.setAttribute("role","tablist");
  for(const [k,label] of [["list","전체 보기"],["card","카드로 외우기"],...(D.vocQuiz?[["quiz","퀴즈"]]:[])]){ const b=el("button"); b.type="button"; b.setAttribute("role","tab"); b.setAttribute("aria-selected",String(vcMode===k)); b.append(el("b",null,label)); b.onclick=()=>{ vcMode=k; render(); }; seg.append(b); }
  app.append(seg);
  if(vcMode==="list"){
    const sq=el("input","idsearch"); sq.id="vcsearch"; sq.type="search"; sq.placeholder="영어나 한국어로 검색"; sq.value=vcQuery; sq.autocomplete="off"; sq.setAttribute("aria-label","단어 검색");
    const none=el("p","muted small idnone","찾는 단어가 없어요."); none.hidden=true;
    const wrap=el("div","vcwrap"); const box=el("div","idlist");
    const filt=()=>{ vcQuery=sq.value; const q=sq.value.trim().toLowerCase(); let n=0; wrap.querySelectorAll(".idrow").forEach(r=>{ const hit=!q || r.dataset.k.includes(q); r.hidden=!hit; if(hit) n++; }); none.hidden=n>0; };
    sq.oninput=filt; app.append(sq);
    W.forEach((w,i)=>{ const key=(w.mine?"m":"c")+(w.t||w.w); const r=el("div","idrow"); r.setAttribute("role","button"); r.tabIndex=0; r.dataset.k=(w.w+" "+w.ko+" "+(w.ex||"")).toLowerCase(); const open=vcOpen.has(key);
      const t=el("div","idt"); const hd=el("b",null,w.w); if(w.base) hd.append(el("span","vbase",`← ${w.base} · ${w.form||"변화형"}`)); t.append(hd, el("span","idko",w.ko||(w.lk===0||w.tried? "뜻을 준비 중이에요 · 곧 채워 드려요" : "뜻 찾는 중…")));
      const more=el("div","vcmore"); more.hidden=!open; if(w.ex) more.append(el("p","idex",w.ex));
      const del=el("button","vcx","삭제"); del.type="button"; del.setAttribute("aria-label",w.w+" 삭제");
      del.onclick=e=>{ e.stopPropagation(); if(!del.classList.contains("sure")){ del.classList.add("sure"); del.textContent="삭제할까요?"; setTimeout(()=>{ if(del.isConnected){ del.classList.remove("sure"); del.textContent="삭제"; } },3000); return; }
        if(w.mine){ store.set(`bandup-myvoc-${slug}`, store.get(`bandup-myvoc-${slug}`,[]).filter(x=>x.t!==w.t)); }
        else { const h=store.get(`bandup-vochide-${slug}`,[]); h.push(w.w.toLowerCase()); store.set(`bandup-vochide-${slug}`,h); }
        vcState=null; render(); };
      t.append(more); const has=w.ex||w.mine;
      r.append(t, del, el("span","idchev", has? (open?"▴":"▾") : ""));
      const tog=()=>{ if(!has) return; if(vcOpen.has(key)) vcOpen.delete(key); else vcOpen.add(key); more.hidden=!vcOpen.has(key); r.querySelector(".idchev").textContent=vcOpen.has(key)?"▴":"▾"; };
      r.onclick=tog; r.onkeydown=e=>{ if(e.key==="Enter"||e.key===" "){ e.preventDefault(); tog(); } };
      box.append(r); });
    wrap.append(box); app.append(wrap, none); if(vcQuery) filt(); return;
  }
  if(vcMode==="quiz"){ if(D.vocQuiz){ vocQuiz(app,W); return; } vcMode="card"; } // 퀴즈는 학생 파일 "vocQuiz": true 인 학생만
  if(!vcState || vcState.n!==W.length){ vcState={ids:W.map((_,i)=>i).sort(()=>Math.random()-.5), i:0, show:false, n:W.length}; }
  const S=vcState, w=W[S.ids[S.i]];
  const pg=el("div","prog"); pg.append(el("span",null,`${S.i+1} / ${S.ids.length}`)); const sh=el("button","linkbtn","다시 섞기"); sh.type="button"; sh.onclick=()=>{ vcState=null; render(); }; pg.append(sh); app.append(pg);
  const bar=el("div","bar"); const bi=el("i"); bi.style.width=((S.i+1)/S.ids.length*100)+"%"; bar.append(bi); app.append(bar);
  const c=el("button","idcard"); c.type="button";
  const top=el("div","idc-top"); top.append(el("b",null, w.ko)); c.append(top);
  if(S.show){ c.append(el("p","idc-ko",w.w)); if(w.base) c.append(el("p","vbase2",`원형 ${w.base} · ${w.form||"변화형"}`)); if(w.ex) c.append(el("p","idc-ex",w.ex)); } else c.append(el("p","idc-hint","영어로 뭐였을까요? 눌러서 확인"));
  c.onclick=()=>{ S.show=!S.show; render(); }; app.append(c);
  const mv=d=>{ S.i=Math.max(0,Math.min(S.ids.length-1,S.i+d)); S.show=false; render(); };
  const acts=el("div","acts arrows");
  const prev=el("button","nav","‹ 이전"); prev.type="button"; prev.disabled=S.i===0; prev.onclick=()=>mv(-1);
  const next=el("button","nav","다음 ›"); next.type="button"; next.disabled=S.i>=S.ids.length-1; next.onclick=()=>mv(1);
  acts.append(prev,next); app.append(acts);
}

