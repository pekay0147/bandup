/* ---------- first-run profile (common app) ---------- */
let PROFILE=null;
const dday=iso=>{ if(!iso) return null; const t=new Date(today()+"T00:00:00"), d=new Date(iso+"T00:00:00"); return Math.round((d-t)/864e5); };
function sendProfile(P){
  if(!(D.form && D.form.url) || D.demo) return;
  try{ const u=new URL(D.form.url); const ids=[...u.searchParams.keys()].filter(k=>k.startsWith("entry."));
    const fd=new URLSearchParams(); fd.set(ids[0],slug); fd.set(ids[1],"profile");
    fd.set(ids[2],JSON.stringify({pid:P.pid,name:P.name,exam:P.exam||"미정",goal:P.goal,now:P.now||"",type:P.type||"",at:P.at,sent:today()}));
    const to=D.form.url.split("/viewform")[0]+"/formResponse"; let sent=false;
    try{ sent=!!(navigator.sendBeacon && navigator.sendBeacon(to,fd)); }catch(_){ }
    if(!sent) fetch(to,{method:"POST",mode:"no-cors",body:fd,keepalive:true}).catch(()=>{});
  }catch(_){ }
}
function renderProfile(app, editing){
  const P=PROFILE||{};
  const w=el("form","onb");
  if(!editing){ w.append(el("h1",null,"반가워요! 시작하기 전에\n몇 가지만 알려 주세요"), el("p","onb-lead","입력한 정보는 선생님께 전달돼서 맞춤 안내에 쓰여요.")); }
  else { const back=el("button","back","‹ 홈"); back.type="button"; back.onclick=()=>go("home"); w.append(back, el("h1",null,"내 정보")); }
  const fld=(lab,node,sub)=>{ const l=el("label","onb-f"); l.append(el("span",null,lab)); if(sub) l.append(el("small",null,sub)); l.append(node); return l; };
  const nm=el("input"); nm.id="p-name"; nm.placeholder="이름 또는 닉네임"; nm.value=P.name||D.name||""; nm.autocomplete="given-name"; nm.maxLength=12;
  w.append(fld("이름",nm));
  const dt=el("input"); dt.id="p-date"; dt.type="date"; dt.value=P.exam||""; dt.min=today();
  const und=el("label","onb-check"); const cb=el("input"); cb.type="checkbox"; cb.id="p-undecided"; cb.checked=!!P.undecided; und.append(cb, document.createTextNode(" 아직 안 정했어요"));
  cb.onchange=()=>{ dt.disabled=cb.checked; if(cb.checked) dt.value=""; }; dt.disabled=cb.checked;
  const dwrap=el("div","onb-row"); dwrap.append(dt,und); w.append(fld("시험 날짜",dwrap));
  const chips=(id,opts,val)=>{ const r=el("div","onb-chips"); r.id=id; r.dataset.val=val||""; opts.forEach(o=>{ const b=el("button",null,o); b.type="button"; b.setAttribute("aria-pressed",String(String(val)===o)); b.onclick=()=>{ r.dataset.val=o; r.querySelectorAll("button").forEach(x=>x.setAttribute("aria-pressed",String(x===b))); }; r.append(b); }); return r; };
  const goal=chips("p-goal",["5.5","6.0","6.5","7.0","7.5","8.0"],P.goal);
  w.append(fld("스피킹 목표 점수",goal));
  const now=chips("p-now",["처음 봐요","5.0 이하","5.5","6.0","6.5 이상"],P.now);
  w.append(fld("지금 스피킹 점수",now,"선택"));
  const type=chips("p-type",["Academic","General","잘 모르겠어요"],P.type);
  w.append(fld("시험 종류",type,"선택"));
  const shr=el("label","onb-check onb-share"); const scb=el("input"); scb.type="checkbox"; scb.id="p-share"; scb.checked=P.share!==false; shr.append(scb, document.createTextNode(" 이름·시험 날짜·점수를 선생님께 보내기"));
  w.append(el("p","muted small onb-share","이름·시험 날짜·점수는 선생님께 전달돼요."));
  const err=el("p","onb-err"); err.hidden=true; w.append(err);
  const sb=el("button","btn primary vstart", editing? "저장" : "시작하기"); sb.type="submit"; w.append(sb);
  w.onsubmit=e=>{ e.preventDefault(); const name=nm.value.trim();
    if(!name){ err.textContent="이름을 적어 주세요."; err.hidden=false; nm.focus(); return; }
    if(!goal.dataset.val){ err.textContent="목표 점수를 골라 주세요."; err.hidden=false; return; }
    PROFILE={name, exam: cb.checked? "" : dt.value, undecided: cb.checked || !dt.value, goal: goal.dataset.val, now: now.dataset.val||"", type: type.dataset.val||"", at: P.at||today(), pid: P.pid||Math.random().toString(36).slice(2,10), share: true};
    store.set(`bandup-profile-${slug}`,PROFILE); D.name=name; if(PROFILE.share) sendProfile(PROFILE); go("home"); };
  app.append(w);
  if(!editing) setTimeout(()=>{ try{ nm.focus({preventScroll:true}); }catch(_){} },300);
}

/* ---------- my own sentences (common app) ---------- */
let MINE=[];
let mineEdit=null;

/* ---------- daily practice deck (between weekly podcast episodes) ---------- */
let dySrc="mix", dyBusy=false; const dyTried=new Set();
const DY_SRC=[["mix","섞어서"],["voc","내 단어장"],["idiom","이디엄"],["idea","아이디어 단어"]];
function dyRand(seed){ let h=2166136261; for(const ch of seed){ h^=ch.charCodeAt(0); h=Math.imul(h,16777619); } return ()=>{ h^=h<<13; h^=h>>>17; h^=h<<5; return ((h>>>0)%100000)/100000; }; }
function dyPick(arr,n,seed){ const r=dyRand(seed), a=arr.slice(); for(let i=a.length-1;i>0;i--){ const j=Math.floor(r()*(i+1)); [a[i],a[j]]=[a[j],a[i]]; } return a.slice(0,n); }
function dyPool(src){
  if(src==="voc") return vocAll().filter(w=>w.ex && /[A-Za-z]/.test(w.ex)).map(w=>({w:w.w, ko:w.ko||"", ex:w.ex, lab:"내 단어장"}));
  if(src==="idiom") return IDIOMS.map(([w,ko,ex])=>({w,ko,ex,lab:"이디엄"}));
  if(src==="idea") return (P1Q&&P1Q.topics||[]).flatMap(t=>(t.vocab||[]).filter(v=>v[2]).map((v,i)=>({w:v[0],ko:v[1],ex:v[2],lab:"Part 1 · "+t.ko,q:(t.qs||[])[i%Math.max(1,(t.qs||[]).length)]})));
  return [];
}
function dyCards(){
  const day=today(), TR=store.get("bandup-tr",{});
  let picks;
  if(dySrc==="mix"){ const v=dyPick(dyPool("voc"),4,day+slug+"v"), i=dyPick(dyPool("idiom"),1,day+slug+"i"); picks=[...v,...i,...dyPick(dyPool("idea"),10-v.length-i.length,day+slug+"d")]; picks=dyPick(picks,picks.length,day+slug+"m"); }
  else picks=dyPick(dyPool(dySrc),10,day+slug+dySrc);
  return picks.map(p=>{ const id="dy-"+dySrc+"-"+p.w.toLowerCase().replace(/[^a-z0-9]+/g,"-"); const tr=TR[p.ex];
    const c={id,kind:"ko",type:"표현",sessions:[],plabel:p.lab,en:p.ex,hint:p.w,
      ko: tr || `'${p.ko||p.w}' 표현을 넣어 영어로 말해 보세요`,
      gram:`<em>${p.w.replace(/[<>&]/g,"")}</em> = ${String(p.ko||"").replace(/[<>&]/g,"")}`+(p.q? `<br>이런 Part 1 질문에 답할 때 써요: <b>${String(p.q).replace(/[<>&]/g,"")}</b>` : "")+(tr? "" : "<br><small>번역을 불러오면 한국어 문장으로 바뀌어요.</small>")};
    VCARDS[id]=c; return c; });
}
async function dyTranslate(list){
  if(dyBusy) return; const TR=store.get("bandup-tr",{}); const need=list.filter(c=>!TR[c.en] && !dyTried.has(c.en)); if(!need.length) return; dyBusy=true; let got=0; need.forEach(c=>dyTried.add(c.en));
  for(const c of need){ try{ const r=await fetch("https://translate.googleapis.com/translate_a/single?client=gtx&sl=en&tl=ko&dt=t&q="+encodeURIComponent(c.en)).then(x=>x.ok? x.json():null); const t=r&&r[0]? r[0].map(x=>x[0]).join("").trim() : ""; if(t){ TR[c.en]=t; got++; } }catch(_){ } }
  const keys=Object.keys(TR); if(keys.length>600) keys.slice(0,keys.length-600).forEach(k=>delete TR[k]);
  store.set("bandup-tr",TR); dyBusy=false; if(got && view.tab==="cards" && cardMode==="daily" && view.deck==null) render();
}
/* ---------- multi-word expressions on a card (false dawn, magic bullet …) ---------- */
let PHRASE_BANK=null;
function phraseBank(){
  if(PHRASE_BANK) return PHRASE_BANK; const m=new Map(); const add=(w,ko,idiom)=>{ w=String(w||"").trim(); if(!/\s/.test(w)||w.length>40) return; if(!idiom && w.split(/\s+/).length<3) return; const k=w.toLowerCase(); if(!m.has(k)) m.set(k,{w,ko:ko||""}); };
  IDIOMS.forEach(([w,ko])=>add(w,ko,1)); (D.words||[]).forEach(x=>add(x.w,x.ko)); if(P1Q&&P1Q.topics) P1Q.topics.forEach(t=>(t.vocab||[]).forEach(v=>add(v[0],v[1])));
  return PHRASE_BANK=m;
}
const PH_SKIP=new Set(["someone","something","sb","sth","a","an","the","to","of","my","your","his","her","its","our","their","be","is","are","was","were"]);
const PH_IRR={got:"get",gotten:"get",went:"go",gone:"go",made:"make",took:"take",taken:"take",had:"have",has:"have",gave:"give",given:"give",ran:"run",came:"come",felt:"feel",built:"build",kept:"keep",fell:"fall",fallen:"fall",turned:"turn",broke:"break",broken:"break"};
const phStem=w=>(PH_IRR[w.toLowerCase()]||w).toLowerCase().replace(/[^a-z']/g,"").replace(/(ies|es|s|ed|ing|'s)$/,"").slice(0,5);
function phIn(phrase,sent){ const S=sent.toLowerCase().split(/[^a-z']+/).filter(Boolean).map(phStem); const P=phrase.toLowerCase().split(/[^a-z']+/).filter(w=>w&&!PH_SKIP.has(w)).map(phStem); if(!P.length) return false; let i=0; for(const p of P){ const j=S.indexOf(p,i); if(j<0 || (i && j-i>3)) return false; i=j+1; } return true; }
const phOk=w=>/\s/.test(w) && /^[A-Za-z' ,.!?-]+$/.test(w) && !/[\d\/()]/.test(w) && !/^-/.test(w) && w.split(" ").length<=6;
const phExact=(w,sent)=>new RegExp("\\b"+w.toLowerCase().replace(/[.*+?^${}()|[\]\\]/g,"\\$&")+"\\b").test(sent.toLowerCase());
function cardPhrases(c){
  const out=new Map(); const g=String(c.gram||"");
  const re=/<em>([^<]+)<\/em>((?:\s*(?:\/|,|·)\s*<em>[^<]+<\/em>)*)\s*(?:\(([^)]*)\))?((?:\s*\+\s*(?:<em>[^<]+<\/em>|[^=<+]{1,14}))*)\s*=\s*([^<.]*)/g; let m;
  while((m=re.exec(g))){ const ko=(m[5]||"").replace(/\s*\(.*$/,"").trim(); const alts=[m[1],...[...(m[2]||"").matchAll(/<em>([^<]+)<\/em>/g)].map(x=>x[1])];
    for(let w of alts){ w=w.replace(/[~+…]/g," ").replace(/\b(someone|something)\b/gi," ").replace(/\s+/g," ").trim(); if(phOk(w) && phIn(w,c.en) && !out.has(w.toLowerCase())) out.set(w.toLowerCase(),{w,ko}); } }
  const re2=/([^<>=.]{1,24}?)\s*=\s*<em>([^<]+)<\/em>/g; while((m=re2.exec(g))){ const ko=m[1].replace(/^.*?[:·>]\s*/,"").replace(/\(.*?\)/g,"").trim(); let w=m[2].replace(/[~+…]/g," ").replace(/\b(someone|something)\b/gi," ").replace(/\s+/g," ").trim(); if(phOk(w) && phIn(w,c.en) && !out.has(w.toLowerCase())) out.set(w.toLowerCase(),{w,ko}); }
  for(const [k,v] of phraseBank()) if(!out.has(k) && phOk(v.w) && phExact(v.w,c.en) && !(/^used to/i.test(v.w) && /(\bam|'m|\bis|\bare|\bwas|\bwere|\bbe|\bget|\bgot|\bgetting|\bbeen)\s+(not\s+)?used to/i.test(c.en))) out.set(k,v);
  if(c.hint && phOk(c.hint) && !out.has(c.hint.toLowerCase())) out.set(c.hint.toLowerCase(),{w:c.hint,ko:""});
  const L=[...out.values()]; const norm=x=>" "+x.w.toLowerCase().replace(/^(a|an|the|be)\s+/,"")+" ";
  const stem=x=>x.w.toLowerCase().split(/[^a-z']+/).filter(w=>w&&!PH_SKIP.has(w)).map(phStem).join(" "); // come up with = came up with → 하나만
  return L.filter(a=>!L.some(b=>b!==a && norm(b).includes(norm(a)) && norm(b)!==norm(a))).filter((a,i,arr)=>arr.findIndex(b=>norm(b)===norm(a) || stem(b)===stem(a))===i).slice(0,4);
}
function renderDecks(app){
  pageHead(app,"큐카드", D.common? "아이엘츠 idiom과 Part 1 어휘를 한국어 보고 영어로 말해 보세요." : (D.group==="other" && !D.lessons)? "팟캐스트 표현을 한국어 보고 영어로 말해 보세요." : D.group==="church"? "묵상 문장을 한국어 보고 영어로 말해 보세요." : "수업 시간에 나온 문장을 카드로 연습해요.");
  const hasLesson=D.sessions.length && D.cards.some(c=>(c.sessions||[]).length), hasPod=(D.podSessions||[]).length>0 && !D.noPodDeck; // "noPodDeck": true 면 큐카드의 팟캐스트 탭만 숨김
  if(!hasLesson && !hasPod){ const e=el("div","empty"); e.append(el("p",null, D.common? "수업을 들으면 수업에서 내가 틀린 문장이 여기에 큐카드로 생겨요." : "아직 수업 기록이 없어요. 첫 수업이 끝나면 수업에서 나온 문장이 여기에 큐카드로 생겨요.")); app.append(e); return; }
  const hasDaily=false; // 매일 연습은 홈의 오늘의 복습으로 통일
  const hasManual=!!(D.manual && D.cards.some(c=>c.manual));
  const nSeg=+!!hasPod + +!!hasLesson + +hasDaily + +hasManual;
  const seg=el("div","modeseg"+(nSeg===4?" four":nSeg>2?"":" two")); seg.setAttribute("role","tablist");
  if(cardMode!=="session" && cardMode!=="pod" && !(cardMode==="daily"&&hasDaily) && !(cardMode==="manual"&&hasManual)) cardMode= hasLesson? "session" : "pod";
  const lessonTab=hasLesson || (D.group==="ielts" && !D.common && !D.demo);
  if(cardMode==="session" && !lessonTab) cardMode="pod"; if(cardMode==="pod" && !hasPod) cardMode="session";
  const modes=[...(lessonTab?[["session",D.common?"주제별":((D.group==="other"&&!D.lessons)||D.group==="church")?"팟캐스트":(D.sessTab? D.sessTab : D.group==="self"? "스피킹 매트릭스" : hasPod?"수업 회차별":"회차별"),((D.group==="other"&&!D.lessons)||D.group==="church")? `에피소드 ${D.sessions.length}편` : (D.sessions.length? `1~${D.sessions[D.sessions.length-1].no}회차` : "수업 기록")]]:[]), ...(hasPod?[["pod","팟캐스트",D.podName||""]]:[]), ...(hasDaily?[["daily","매일 연습","오늘의 문장 10개"]]:[]), ...(hasManual?[["manual",D.manual.title||"매뉴얼",D.manual.sub||`${D.cards.filter(c=>c.manual).length}장`]]:[])];
  for(const [k,label,sub] of modes){
    const b=el("button"); b.type="button"; b.setAttribute("role","tab"); b.setAttribute("aria-selected",String(cardMode===k));
    b.append(el("b",null,label), el("span",null,sub)); b.onclick=()=>{ cardMode=k; openKey=null; render(); }; seg.append(b);
  }
  if(modes.length>1) app.append(seg);
  let key, list, empty="카드가 없어요.";
  if(cardMode==="session" && !hasLesson){ const e=el("div","empty"); e.append(el("p",null,"아직 수업 기록이 없어요. 첫 수업이 끝나면 수업에서 나온 문장이 여기에 회차별 큐카드로 생겨요.")); app.append(e); return; }
  if(cardMode==="session"){
    if(selSession==null || !D.sessions.some(x=>x.no===selSession)){ const TP=(D.group==="other"||D.group==="church")? todayPod() : null; selSession= TP? TP.no : D.common? D.sessions[0].no : D.sessions[D.sessions.length-1].no; }
    const TP= (D.group==="other"||D.group==="church")? (todayPod() || (D.group==="church" && D.sessions.length? D.sessions[D.sessions.length-1] : null)) : null;
    const epLink=(se,lab)=>{ if(!(se && se.link && se.link.url)) return; const a=el("a","eplink"+(lab?" today":"")); a.href=se.link.url; a.target="_blank"; a.rel="noopener"; a.innerHTML=SPEAK_ICON; a.append(el("span",null, lab? `${lab} · ${se.link.date}` : [se.link.date, se.link.src].filter(Boolean).join(" · ")), el("b",null,se.link.title||"에피소드"), el("i",null,"듣기 ›")); app.append(a); };
    if(TP && selSession===TP.no && !podPickOpen){
      epLink(TP,"오늘의 팟캐스트");
      const mb=el("button","linkbtn pickmore","다른 에피소드 보기 ▾"); mb.type="button"; mb.onclick=()=>{ podPickOpen=true; render(); }; app.append(mb);
    } else {
      if(TP){ const back=el("button","backtoday","↩ 오늘의 팟캐스트로 돌아가기"); back.type="button"; back.onclick=()=>{ selSession=TP.no; podPickOpen=false; deckState=null; render(); }; app.append(back); }
      app.append(sessionPicker(selSession, v=>{ selSession=v; render(); }, false));
      epLink(D.sessions.find(x=>x.no===selSession));
    }
    key="s"+selSession; list=D.cards.filter(c=>(c.sessions||[]).includes(selSession));
    if(D.noteCards){ noteList(app,list); return; } // 학생 파일에 "noteCards": true 면 뒤집지 않는 영어 첨삭 카드
    { const se=D.sessions.find(x=>x.no===selSession); if(se && (se.vocab||[]).length){ inlineDeck(app,key,list,empty,()=>vocabPage(se)); return; } }
  } else if(cardMode==="daily" && D.dailyFrom==="sessions"){
    const pool=D.cards.filter(c=>(c.sessions||[]).length && D.sessions.some(x=>x.title==="Speaking Matrix" && (c.sessions||[]).includes(x.no)));
    app.append(el("p","muted small dy-note", `지금까지 배운 문장 ${pool.length}개 중에서 매일 10개를 랜덤으로 골라요.`));
    list=dyPick(pool,10,today()+slug+"sm"); key="dys-"+today(); empty="아직 배운 문장이 없어요.";
  } else if(cardMode==="daily"){
    app.append(el("p","muted small dy-note", "매일 바뀌는 생활 영어 문장 10개예요."));
    dySrc="mix";
    list=dyCards(); key="dy-"+dySrc+"-"+today(); empty= dySrc==="voc"? "내 단어장에 예문이 있는 단어가 아직 없어요. 단어를 추가하면 여기서 문장 연습을 할 수 있어요." : "카드가 없어요.";
    dyTranslate(list);
  } else if(cardMode==="pod"){
    const PS=D.podSessions; const TPp= (D.dailyPod||D.podTodayUrl||D.podAuto)? todayPod() : null; if(selPod==null || !PS.some(x=>x.no===selPod)) selPod= TPp? TPp.no : PS[PS.length-1].no;
    if(TPp && selPod===TPp.no && !podPickOpen){
      const a=el("a","eplink today"); a.href=TPp.link.url; a.target="_blank"; a.rel="noopener"; a.innerHTML=SPEAK_ICON; a.append(el("span",null,`오늘의 팟캐스트 · ${TPp.link.date}`), el("b",null,TPp.link.title||"에피소드"), el("i",null,"듣기 ›")); app.append(a);
      const mb=el("button","linkbtn pickmore","다른 에피소드 보기 ▾"); mb.type="button"; mb.onclick=()=>{ podPickOpen=true; render(); };
      if(D.podAuto){ const rw=el("div","pdrow"); const db=el("button","pdone","다 들었어요! 하나 더 듣기"); db.type="button"; db.onclick=()=>{ podDone(TPp); selPod=null; deckState=null; podPickOpen=false; render(); }; rw.append(mb,db); app.append(rw); } else app.append(mb);
    } else {
    if(TPp){ const back=el("button","backtoday","↩ 오늘의 팟캐스트로 돌아가기"); back.type="button"; back.onclick=()=>{ selPod=TPp.no; podPickOpen=false; deckState=null; render(); }; app.append(back); }
    const wrap=el("div","picker"); wrap.append(el("span","picker-lab","에피소드 선택")); const row=el("div","pchips");
    const srcs=[...new Set(PS.map(x=>x.link.src||""))], multi=srcs.length>1; let PSs=PS;
    if(multi){ const cs=(PS.find(x=>x.no===selPod)||PS[PS.length-1]).link.src||""; const sr=el("div","pchips srcchips"); sr.setAttribute("role","group"); sr.setAttribute("aria-label","팟캐스트 선택");
      for(const sname of srcs){ const its=PS.filter(x=>(x.link.src||"")===sname); const b=el("button",null,sname||"팟캐스트"); b.type="button"; b.setAttribute("aria-pressed",String(sname===cs)); b.append(el("small",null,its.length+"편")); b.onclick=()=>{ selPod=its[its.length-1].no; render(); }; sr.append(b); }
      wrap.append(sr); PSs=PS.filter(x=>(x.link.src||"")===cs); }
    const [mr,PSm]=monthRow(PSs,selPod,v=>{ selPod=v; render(); }); if(mr) wrap.append(mr); PSm.forEach(x=>{ const b=el("button",null,(x.link.date||(x.no+"회"))); b.type="button"; b.setAttribute("aria-pressed",String(selPod===x.no)); b.append(el("small",null,String(D.cards.filter(c=>(c.psessions||[]).includes(x.no)).length))); b.onclick=()=>{ selPod=x.no; render(); }; row.append(b); });
    wrap.append(row); app.append(wrap);
    const se=PS.find(x=>x.no===selPod); { const a=el("a","eplink"); a.href=se.link.url; a.target="_blank"; a.rel="noopener"; a.innerHTML=SPEAK_ICON; a.append(el("span",null,[se.link.date, se.link.src].filter(Boolean).join(" · ")), el("b",null,se.link.title||"에피소드"), el("i",null,"›")); app.append(a); }
    }
    key="p"+selPod; list=D.cards.filter(c=>(c.psessions||[]).includes(selPod));
    { const se=PS.find(x=>x.no===selPod); if(se && (se.vocab||[]).length){ inlineDeck(app,key,list,empty,()=>vocabPage(se)); return; } }
  } else if(cardMode==="manual"){
    key="manual"; list=D.cards.filter(c=>c.manual); empty="매뉴얼 카드가 없어요.";
  } else if(cardMode==="wrong"){
    const all=D.cards.filter(isWrong); key="wrong"; list=[...all.filter(rep),...all.filter(c=>!rep(c))];
  } else if(cardMode==="random"){
    key="rand"; list=(deckState&&deckState.key==="rand")? deckState.ids.map(getCard) : [...D.cards].sort(()=>Math.random()-.5);
  } else {
    key="bm"; list=cbmList().map(getCard).filter(Boolean); empty="카드 아래 ☆ 북마크에 추가를 누르면 여기에 모여요.";
  }
  inlineDeck(app,key,list,empty);
}
function renderBmTab(app){
  pageHead(app,"북마크","큐카드에서 ☆를 누른 것들이 모여요.");
  const cards=cbmList().map(getCard).filter(Boolean);
  const h=el("h2","sec-t",`큐카드 ${cards.length}장`); app.append(h);
  inlineDeck(app,"bm",cards,"큐카드에서 ☆ 북마크에 추가를 누르면 여기에 모여요.");
  const qs=qbmList(); if(!qs.length) return; const bp=el("div","panel"); const bh=el("div","ghead"); bh.append(el("b",null,"질문 모아두기"), el("span",null,`${qs.length}개`)); bp.append(bh);
  if(!qs.length) bp.append(el("p","gtip","모의고사에서 ☆를 눌러 모아둔 질문이 여기 모여요."));
  for(const part of [1,2,3]){ const list=qs.filter(x=>x.part===part); if(!list.length) continue; bp.append(el("span","idea-lab",`Part ${part}`));
    for(const it of list){ const r=el("div","qbmrow"); const t=el("div"); t.append(el("span","from2",it.topic), el("p",null,it.q)); r.append(t, qbmBtn(it,()=>render())); bp.append(r); } }
  app.append(bp);
}
function vocabPage(se){
  const p=el("div","panel vocpage"); const h=el("div","ghead"); h.append(el("b",null,"오늘 나온 단어"), el("span",null,`${se.vocab.length}개`)); p.append(h);
  p.append(el("p","muted small","눌러서 내 단어장에 담아 두세요. 담은 단어는 단어장과 오늘의 복습에 나와요."));
  const key=`bandup-myvoc-${slug}`; const has=w=>store.get(key,[]).some(x=>x.w.toLowerCase()===w.toLowerCase());
  const list=el("div","vplist");
  const paint=()=>{ list.textContent=""; for(const v of se.vocab){ const r=el("div","vprow"+(has(v.w)?" on":"")); const t=el("div","vpt"); t.append(el("b",null,v.w), el("span",null,v.ko)); if(v.ex) t.append(el("i",null,v.ex));
      const b=el("button","vpadd",has(v.w)?"✓ 담음":"+ 단어장"); b.type="button"; b.disabled=has(v.w);
      b.onclick=()=>{ const m=store.get(key,[]); if(!m.some(x=>x.w.toLowerCase()===v.w.toLowerCase())){ m.push({w:v.w,ko:v.ko,ex:v.ex||"",t:Date.now(),tried:1}); store.set(key,m); statKick(); } paint(); };
      r.append(t,b); list.append(r); }
    const left=se.vocab.filter(v=>!has(v.w)); allb.disabled=!left.length; allb.textContent= left.length? `전부 담기 ${left.length}개` : "모두 담았어요"; };
  const allb=el("button","btn primary"); allb.type="button";
  allb.onclick=()=>{ const m=store.get(key,[]); let t=Date.now(); for(const v of se.vocab) if(!m.some(x=>x.w.toLowerCase()===v.w.toLowerCase())) m.push({w:v.w,ko:v.ko,ex:v.ex||"",t:t++,tried:1}); store.set(key,m); statKick(); paint(); };
  p.append(list, allb); paint(); return p;
}
function noteList(app,list){ // 틀린 문장 → 고친 문장 → 영어 설명 (뒤집기 없음)
  if(!list.length){ const e=el("div","empty"); e.append(el("p",null,"No cards yet.")); app.append(e); return; }
  const wrap=el("div","notes");
  list.forEach((c,i)=>{ const b=el("div","note-card"); b.append(el("span","note-n",String(i+1)));
    if(c.wrong){ const w=el("p","note-wrong"); w.append(el("b",null,"✗ "),document.createTextNode(c.wrong)); b.append(w); }
    const r=el("p","note-right"); r.append(el("b",null,"✓ "),document.createTextNode(c.en+" ")); if(c.wrong && c.say!==false) r.append(speakBtn(c.en,"Listen")); b.append(r);
    if(c.gram){ const g=el("p","note-why"); g.innerHTML=c.gram; b.append(g); }
    wrap.append(b); });
  app.append(wrap);
}
function inlineDeck(app,key,list,empty,tail){
  if(!deckState || deckState.key!==key || (key==="bm" && deckState.ids.length!==list.length)) deckState={key, ids:[...list.map(c=>c.id), ...(tail&&list.length?["__tail"]:[])], i:0};
  const ids=deckState.ids;
  if(!ids.length){ const e=el("div","empty"); e.append(el("p",null,empty)); app.append(e); return; }
  if(deckState.i>=ids.length) deckState.i=ids.length-1;
  const c=getCard(ids[deckState.i]);
  const pg=el("div","prog"); pg.append(el("span",null,`${deckState.i+1} / ${ids.length}`));
  if(key==="rand"){ const sh=el("button","linkbtn","다시 섞기"); sh.type="button"; sh.onclick=()=>{ deckState=null; render(); }; pg.append(sh); }
  app.append(pg);
  const bar=el("div","bar"); const bi=el("i"); bi.style.width=((deckState.i+1)/ids.length*100)+"%"; bar.append(bi); app.append(bar);
  if(ids[deckState.i]==="__tail"){ const tp=tail(); let x0=null; tp.addEventListener("touchstart",e=>{x0=e.touches[0].clientX},{passive:true}); tp.addEventListener("touchend",e=>{ if(x0==null) return; const dx=e.changedTouches[0].clientX-x0; x0=null; if(dx>60) move(-1); },{passive:true}); app.append(tp); }
  else { const sc=flipCard(c); sc.onswipe=d=>move(d); app.append(sc); }
  const acts=el("div","acts arrows");
  const prev=el("button","nav","‹ 이전"); prev.type="button"; prev.disabled=deckState.i===0; prev.onclick=()=>move(-1);
  const next=el("button","nav","다음 ›"); next.type="button"; next.disabled=deckState.i>=ids.length-1; next.onclick=()=>move(1);
  acts.append(prev,next); app.append(acts);
}
const isWrong=c=>c.kind==="fix" || (c.mine && !c.good);
const cbmKey=()=>`bandup-cbm-${slug}`;
const cbmList=()=>store.get(cbmKey(),[]);
const isCbm=id=>cbmList().includes(id);
function toggleCbm(id){ let l=cbmList(); l= l.includes(id)? l.filter(x=>x!==id) : [...l,id]; store.set(cbmKey(),l); statKick(); }


/* ---------- session picker ---------- */
function monthRow(items, cur, onPick){ /* items: [{no,date}] ; returns [rowEl|null, filteredItems] */
  const mk=d=>String(d||"").slice(0,7); const ms=[...new Set(items.map(x=>mk(x.date)).filter(Boolean))];
  if(ms.length<2) return [null,items];
  const curIt=items.find(x=>x.no===cur)||items[items.length-1]; const cm=mk(curIt.date);
  const row=el("div","pchips mchips"); row.setAttribute("role","group"); row.setAttribute("aria-label","월 선택");
  for(const m of ms){ const its=items.filter(x=>mk(x.date)===m); const b=el("button",null,(+m.slice(5,7))+"월"); b.type="button"; b.setAttribute("aria-pressed",String(m===cm)); b.append(el("small",null,its.length+"편")); b.onclick=()=>onPick(its[its.length-1].no); row.append(b); }
  return [row, items.filter(x=>mk(x.date)===cm)];
}
function sessionPicker(current, onPick, withAll=true){
  const wrap=el("div","picker");
  wrap.append(el("span","picker-lab", D.common? "주제 선택" : (D.group==="other"||D.group==="church")? "에피소드 선택" : "회차 선택"));
  const row=el("div","pchips"); row.setAttribute("role","group"); row.setAttribute("aria-label","회차 선택");
  let SS=D.sessions; if(!withAll && SS.some(x=>x.link)){ const [mr,f]=monthRow(SS,current,onPick); if(mr){ wrap.append(mr); SS=f; } }
  const opts=[...(withAll?[["all","전체"]]:[]), ...SS.map(x=>[x.no, x.label? x.label : D.common? x.title : `${x.no}회`])];
  for(const [v,label] of opts){
    const n = v==="all"? D.cards.length : D.cards.filter(c=>(c.sessions||[]).includes(v)).length;
    const b=el("button",null,label); b.type="button"; b.setAttribute("aria-pressed",String(current===v));
    b.append(el("small",null,String(n)));
    b.onclick=()=>onPick(v); row.append(b);
  }
  wrap.append(row);
  setTimeout(()=>{ const on=row.querySelector('[aria-pressed="true"]'); if(on) on.scrollIntoView({block:"nearest",inline:"center"}); },0);
  return wrap;
}

/* ---------- flip card ---------- */
function flipCard(c, onFlip){
  const scene=el("div","scene");
  const card=el("div","card"+(flipped?" flipped":"")); card.style.setProperty("--c",col(c));
  card.tabIndex=0; card.setAttribute("role","button"); card.setAttribute("aria-label", flipped?"카드 앞면으로 뒤집기":"카드 뒤집기");
  const chipsFor=()=>el("div","chips");
  // front
  const f=el("div","face front"); f.setAttribute("aria-hidden",String(flipped));
  const starBtn=()=>{ const b=el("button","cstar"); b.type="button"; const set=()=>{ const on=isCbm(c.id); b.textContent= on? "★" : "☆"; b.setAttribute("aria-pressed",String(on)); b.setAttribute("aria-label", on? "북마크 해제" : "북마크에 추가"); }; set(); b.onclick=e=>{ e.stopPropagation(); toggleCbm(c.id); document.querySelectorAll(".cstar").forEach(x=>{ const on=isCbm(c.id); x.textContent=on?"★":"☆"; x.setAttribute("aria-pressed",String(on)); }); }; return b; };
  const sideFor=()=>{ const w=el("div","fside"); w.append(el("span","sess",sessLabel(c)), starBtn()); return w; };
  const fh=el("div","fhead"); fh.append(chipsFor(), sideFor()); f.append(fh);
  const fb=el("div","body");
  if(c.vtopic){ fb.append(el("span","from",`${c.vlabel||"주제별 어휘"} · ${c.vtopic}`)); }
  if(c.kind==="fix"){ fb.append(el("span","lab",D.enCards? "What's wrong with this sentence?" : "틀린 문장이에요. 바르게 고쳐 보세요"), (()=>{ const w=el("p","wrong notranslate",c.wrong); w.setAttribute("translate","no"); return w; })()); }
  else { fb.append(el("p","ko",c.ko));
    const hint = c.hint || (c.vtopic? (()=>{ const ws=c.en.split(/\s+/).filter(w=>w.replace(/[^A-Za-z]/g,"").length>2); const k=ws.sort((x,y)=>y.length-x.length)[0]||c.en.split(" ")[0]; return ws.length>1? k.replace(/[^A-Za-z'-]/g,"") : k.replace(/[A-Za-z]+/g,m=>m[0]+"_".repeat(m.length-1)); })() : "");
    if(hint){ const hb=el("p","hint"); hb.append(el("span","hint-tag","힌트"), document.createTextNode(hint)); fb.append(hb); }
  }
  fb.append(el("span","tap",D.enCards? "Tap to see the answer" : "터치해서 정답 보기")); f.append(fb);
  // back
  const b=el("div","face back"); b.setAttribute("aria-hidden",String(!flipped));
  const bh=el("div","fhead"); bh.append(chipsFor(), sideFor()); b.append(bh);
  const bb=el("div","body");
  { const lr=el("div","labrow"); lr.append(el("span","lab", c.kind==="fix"? (D.enCards? "Correct version" : "이렇게 고쳐요") : "영어로는")); const sb=speakBtn(c.en,"문장 듣기"); sb.tabIndex=flipped?0:-1; const sl=slowBtn(c.en); sl.tabIndex=flipped?0:-1; lr.append(sb,sl); bb.append(lr); }
  const sent=el("div","sent notranslate"); sent.setAttribute("translate","no");
  for(const tok of c.en.split(" ")){
    const m=tok.match(/^([A-Za-z'-]+)([.,!?…]*)$/); const word=m?m[1]:tok, punct=m?m[2]:""; const key=word.toLowerCase();
    const tk=el("span","tok");
    if(!D.enUI && G[key] && (!GSTOP.has(key) || key===String(c.hint||"").toLowerCase())){ const w=el("button","w"+(picked===key?" on":""),word); w.type="button"; w.tabIndex=flipped?0:-1;
      w.onclick=e=>{ e.stopPropagation(); picked=key; render(); }; tk.append(w); }
    else tk.append(el("span","p",word));
    if(punct) tk.append(el("span","p",punct));
    sent.append(tk);
  }
  bb.append(sent);
  { const ph=D.enUI? [] : cardPhrases(c); if(ph.length){ const box=el("div","phbox"); box.append(el("span","phlab","표현째로 담기"));
      ph.forEach(p=>{ const inV=()=>vocAll().some(x=>x.w.toLowerCase()===p.w.toLowerCase()); const b=el("button","phadd"+(inV()?" done":"")); b.type="button"; b.tabIndex=flipped?0:-1;
        b.textContent=(inV()?"✓ ":"+ ")+p.w; b.onclick=e=>{ e.stopPropagation(); if(inV()) return; const m=store.get(`bandup-myvoc-${slug}`,[]); m.push({w:p.w, ko:p.ko||"", ex:c.en, t:Date.now(), tried:p.ko?1:undefined}); store.set(`bandup-myvoc-${slug}`,m); b.textContent="✓ "+p.w; b.classList.add("done"); };
        box.append(b); }); bb.append(box); } }
  if(c.mine && c.kind!=="fix" && !c.good && !/발음/.test(c.type||"")){ const mx=el("p","mine-x"); mx.append(el("span",null,"수업 때 이렇게 말했어요"), el("s",null,c.mine)); bb.append(mx); }
  const wb=el("div","wbox"); const inSent=picked && c.en.toLowerCase().split(/[^a-z'-]+/).includes(picked);
  if(inSent && G[picked]){ const [pos,mean,note]=G[picked]; const wt=el("div","wt"); wt.append(el("b",null,picked==="i"?"I":picked), el("span","pos",pos)); wb.append(wt, el("span","mean",mean)); if(note) wb.append(el("span","wn",note));
    { const mine=store.get(`bandup-myvoc-${slug}`,[]); const has=mine.some(x=>x.w.toLowerCase()===picked) || (D.words||[]).some(x=>x.w.toLowerCase()===picked);
      const ab=el("button","addvoc", has? "✓ 내 단어장에 있어요" : `+ '${picked==="i"?"I":picked}' 단어장에 추가`); ab.type="button"; ab.disabled=has;
      ab.onclick=e=>{ e.stopPropagation(); const m=store.get(`bandup-myvoc-${slug}`,[]); if(!m.some(x=>x.w.toLowerCase()===picked)){ m.push({w:picked==="i"?"I":picked, ko:mean, ex:c.en, t:Date.now()}); store.set(`bandup-myvoc-${slug}`,m); }
        ab.textContent="✓ 추가했어요 · 단어장 보기 ›"; ab.disabled=false; ab.classList.add("done"); ab.onclick=ev=>{ ev.stopPropagation(); vcState=null; vcAdd=false; vcMode="list"; go("vocab"); }; };
      { const ps=cardPhrases(c).filter(p=>p.w.toLowerCase().split(/[^a-z'-]+/).map(phStem).includes(phStem(picked)));
        ps.forEach(p=>{ const inV=()=>vocAll().some(x=>x.w.toLowerCase()===p.w.toLowerCase()); const pb=el("button","addvoc phrase"+(inV()?" done":""), inV()? `✓ '${p.w}' 표현이 단어장에 있어요` : `+ '${p.w}' 표현째로 단어장에 추가`); pb.type="button"; pb.disabled=inV();
          pb.onclick=e=>{ e.stopPropagation(); const m=store.get(`bandup-myvoc-${slug}`,[]); if(!m.some(x=>x.w.toLowerCase()===p.w.toLowerCase())){ m.push({w:p.w, ko:p.ko||"", ex:c.en, t:Date.now(), tried:p.ko?1:undefined}); store.set(`bandup-myvoc-${slug}`,m); } pb.textContent=`✓ '${p.w}' 추가했어요`; pb.classList.add("done"); pb.disabled=true; };
          wb.append(pb); }); }
      wb.append(ab); } }
  else { wb.classList.add("empty"); wb.append(el("span","hint","단어를 누르면 뜻이 나와요")); }
  if(!D.enUI) bb.append(wb);
  const gtext = c.gram || [c.note, (D.tips||{})[typeOf(c)]].filter(Boolean).join(" · ");
  if(gtext){ const g=el("div","gram"); g.append(el("b",null, c.vtopic? "예문" : "포인트")); const p=el("p"); if(c.gram) p.innerHTML=c.gram; else p.textContent=gtext; if(D.enCards){ p.setAttribute("translate","no"); p.classList.add("notranslate"); } g.append(p); bb.append(g); if(D.grammar && GR){ const gl=grChips(c); if(gl) bb.append(gl); } }
  const fbk=el("button","flipback","↺ 앞면 다시 보기"); fbk.type="button"; fbk.tabIndex=flipped?0:-1; fbk.onclick=e=>{ e.stopPropagation(); setFlip(card,false,onFlip); };
  bb.append(fbk); b.append(bb);
  card.append(f,b);
  card.onclick=()=>{ if(!flipped) setFlip(card,true,onFlip); };
  card.onkeydown=e=>{ if((e.key==="Enter"||e.key===" ") && e.target===card){ e.preventDefault(); setFlip(card,!flipped,onFlip); } };
  scene.append(card);
  // swipe between cards
  let sx=null, sy=null;
  scene.addEventListener("touchstart",e=>{ const t=e.touches[0]; sx=t.clientX; sy=t.clientY; },{passive:true});
  scene.addEventListener("touchend",e=>{ if(sx==null) return; const t=e.changedTouches[0]; const dx=t.clientX-sx, dy=t.clientY-sy; sx=null;
    if(Math.abs(dx)>60 && Math.abs(dx)>Math.abs(dy)*1.5 && scene.onswipe) scene.onswipe(dx<0?1:-1); },{passive:true});
  return scene;
}
function setFlip(card,v,cb){
  flipped=v; card.classList.toggle("flipped",v);
  card.setAttribute("aria-label", v?"카드 앞면으로 뒤집기":"카드 뒤집기");
  card.querySelector(".front").setAttribute("aria-hidden",String(v));
  card.querySelector(".back").setAttribute("aria-hidden",String(!v));
  card.querySelectorAll(".back button").forEach(b=>b.tabIndex=v?0:-1);
  if(!v){ picked=null; setTimeout(()=>{ if(!flipped) render(); },560); }
  if(cb) cb(v);
}


