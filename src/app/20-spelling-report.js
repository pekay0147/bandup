/* ---------- listening spelling ---------- */
/* 철자 채점: 영국식·미국식 철자와 붙여쓰기·하이픈 차이는 둘 다 정답 (어느 쪽이 문제로 나와도 같게) */
const SP_OUR="colo favo behavio neighbo labo hono humo harbo flavo rumo vapo odo endeavo savo armo vigo".split(" ");
const SP_IZE="organ real recogn apolog critic emphas memor special summar civil modern minim maxim priorit social util visual general final categor character custom econom familiar global industrial standard symbol sympath author central colon comput digit fertil harmon hospital immun legal local mobil normal optim personal popular privat public urban".split(" ");
// 받아쓰기(listening)는 하이픈을 등록한 합성어에만 허용하고, 단어장 퀴즈는 하이픈과 띄어쓰기를 같게 봐요.
function makeSpellingRules(listening){
  const SP_WORD=listening ? Object.create(null) : {}; /* 영국식 → 미국식 (비교할 때만 한쪽으로 맞춰요) */
  // 모든 표기에 s를 붙이면 mathss 같은 오타와 불규칙 복수형까지 매핑돼요.
  const regular=new Set(("centre theatre metre litre fibre calibre kilometre centimetre millimetre millilitre "+
    "licence defence offence pretence catalogue dialogue analogue monologue traveller counsellor enrolment instalment "+
    "programme tyre aeroplane archaeologist anaesthetic foetus manoeuvre encyclopaedia mum plough judgement acknowledgement doughnut yoghurt moustache mould").split(" "));
  ("centre:center theatre:theater metre:meter litre:liter fibre:fiber calibre:caliber kilometre:kilometer centimetre:centimeter millimetre:millimeter millilitre:milliliter "+
   "licence:license defence:defense offence:offense pretence:pretense catalogue:catalog dialogue:dialog analogue:analog monologue:monolog "+
   "travelling:traveling travelled:traveled traveller:traveler cancelled:canceled cancelling:canceling modelling:modeling labelled:labeled labelling:labeling counsellor:counselor jewellery:jewelry marvellous:marvelous fuelled:fueled signalling:signaling levelled:leveled woollen:woolen "+
   "fulfil:fulfill enrol:enroll enrolment:enrollment instalment:installment skilful:skillful wilful:willful "+
   "grey:gray programme:program tyre:tire aluminium:aluminum aeroplane:airplane archaeology:archeology archaeologist:archeologist paediatric:pediatric anaemia:anemia anaesthetic:anesthetic oestrogen:estrogen foetus:fetus diarrhoea:diarrhea manoeuvre:maneuver encyclopaedia:encyclopedia "+
   "mum:mom pyjamas:pajamas plough:plow sceptical:skeptical judgement:judgment ageing:aging acknowledgement:acknowledgment cosy:cozy doughnut:donut yoghurt:yogurt moustache:mustache sulphur:sulfur mould:mold smoulder:smolder practise:practice "+
   "learnt:learned dreamt:dreamed spelt:spelled burnt:burned analyse:analyze analysed:analyzed analysing:analyzing paralyse:paralyze catalyse:catalyze speciality:specialty maths:math")
   .split(" ").forEach(p=>{ const [uk,us]=p.split(":"); SP_WORD[uk]=us; if(regular.has(uk)) SP_WORD[uk+"s"]=us+"s"; });
  Object.assign(SP_WORD,{
    mediaeval:"medieval", "mediæval":"medieval", "archæology":"archeology", knowledgable:"knowledgeable",
    specialities:"specialties"
  });
  function spTok(t){
    if(SP_WORD[t]) return SP_WORD[t];
    for(const st of SP_OUR) if(t.startsWith(st+"ur")){
      // labouratory 같은 오타를 laboratory로 바꾸지 않도록 파생형을 제한해요.
      const tail=t.slice(st.length+2);
      if(/^(s|ed|ing|er|ers|able|ably|less|ful|ite|ites|hood|hoods|al|ally)?$/.test(tail)) return st+"r"+tail;
    }
    for(const st of SP_IZE){ if(t.startsWith(st+"is") && /^is(e|es|ed|ing|er|ers|ation|ations|ational)$/.test(t.slice(st.length))) return st+"iz"+t.slice(st.length+2); }
    return t;
  }
  function spCanon(x){
    const v=norm(x);
    if(!listening) return v.replace(/-/g," ").split(" ").filter(Boolean).map(spTok).join(" ");
    // 하이픈은 명시한 합성어에만 허용해요.
    return v.split(" ").map(spTok).join(" ");
  }
  /* 같은 답으로 치는 묶음 (붙여쓰기·줄임말) */
  const SP_GROUP=listening ? Object.create(null) : {};
  const groups=[["mathematics","maths","math"],["physical education","pe"],["check up","checkup"],["bachelor's","bachelors"],["master's","masters"],["bush fires","bushfires"],["hydro electrical power","hydroelectric power","hydroelectrical power"],["united kingdom","the united kingdom","uk"],
   ["cooperation","co operation"],["postcode","post code"],["ecosystem","eco system"],["midday","mid day"],["non renewable","nonrenewable"],["per cent","percent"],["teamwork","team work"],["windmill","wind mill"],["proofreading","proof reading"]];
  if(listening){
    const add=(key,...forms)=>groups.find(g=>g.includes(key)).push(...forms);
    add("pe","p.e","p. e");
    add("uk","the uk","u.k","the u.k","u. k","the u. k");
    add("bushfires","bush-fires");
    add("hydroelectric power","hydro electric power","hydro-electric power","hydro-electrical power");
    add("cooperation","coöperation");
    for(const key of ["check up","co operation","post code","eco system","mid day","non renewable","per cent","team work","wind mill","proof reading"])
      add(key,key.replace(" ","-"));
    for(const room of ["living","dining","waiting","storage"]) groups.push([room+" room",room+"-room"]);
  }
  groups.forEach((g,i)=>g.forEach(w=>{ SP_GROUP[spCanon(w)]=i; }));
  function spSame(a,b){ const x=spCanon(a), y=spCanon(b); if(!x||!y) return false; return x===y || (SP_GROUP[x]!=null && SP_GROUP[x]===SP_GROUP[y]); }
  return {spSame,spCanon,spTok,SP_WORD,SP_GROUP};
}
const {spSame,spCanon,spTok,SP_WORD,SP_GROUP}=makeSpellingRules(true);
const {spSame:vqSame}=makeSpellingRules(false);
let lsPart="Part 1", lsCat=null, LD=null;
const SPEAK_ICON='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M11 5 6 9H3v6h3l5 4z"/><path d="M15.5 8.5a5 5 0 0 1 0 7"/><path d="M18.5 5.5a9 9 0 0 1 0 13"/></svg>';
const canSpeak = ()=> "speechSynthesis" in window && typeof SpeechSynthesisUtterance!=="undefined";
let enVoice=null;
function pickVoice(){ try{ const vs=speechSynthesis.getVoices(); const good=v=>/natural|premium|enhanced|neural|siri/i.test(v.name+" "+(v.voiceURI||"")); const gb=vs.filter(v=>/en[-_]GB/i.test(v.lang)), en=vs.filter(v=>/^en/i.test(v.lang)); enVoice = gb.find(good) || en.find(good) || gb.find(v=>/google/i.test(v.name)) || gb[0] || en[0] || null; }catch(_){} }
if(canSpeak()){ pickVoice(); try{ speechSynthesis.onvoiceschanged=pickVoice; }catch(_){} }
let spAudio=null;
function spFile(word){ return String(word).toLowerCase().replace(/[^a-z0-9]+/g,"-").replace(/^-|-$/g,""); }
let SAY=null; fetch("audio/say/index.json").then(r=>r.ok? r.json():[]).then(a=>{ SAY=new Set(a); }).catch(()=>{});
function sayKey(t){ const s=String(t).replace(/\u2019/g,"'").trim().split(/\s+/).join(" "); let x=0x811c9dc5; for(let i=0;i<s.length;i++){ x^=s.charCodeAt(i); x=Math.imul(x,0x01000193)>>>0; } return x.toString(16).padStart(8,"0"); }
function speak(word, slow){
  if(D.spell2 && LS && spAll().some(w=>w[0]===word)){ // 새로 만든 철자 전용 녹음 (시험 적용 중인 학생만)
    try{ speechSynthesis.cancel(); }catch(_){}
    try{ if(spAudio) spAudio.pause(); const a=spAudio=new Audio(`audio/spell2/${spFile(word)}.mp3?v=3`); a.playbackRate= slow? .75 : 1; a.play().catch(()=>{ if(spAudio===a) ttsSpeak(word,slow); }); return true; }catch(_){ }
  }
  if(SAY && SAY.has(sayKey(word))){
    try{ speechSynthesis.cancel(); }catch(_){}
    try{ if(spAudio) spAudio.pause(); spAudio=new Audio(`audio/say/${sayKey(word)}.mp3`); spAudio.playbackRate= slow? .75 : 1; spAudio.play().catch(()=>ttsSpeak(word,slow)); return true; }catch(_){ }
  }
  if(LS && spAll().some(w=>w[0]===word)){
    try{ speechSynthesis.cancel(); }catch(_){}
    try{ if(spAudio) spAudio.pause(); spAudio=new Audio(`audio/spell/${spFile(word)}.mp3?v=k1`); spAudio.playbackRate= slow? .75 : 1; spAudio.play().catch(()=>ttsSpeak(word,slow)); return true; }catch(_){ }
  }
  return ttsSpeak(word,slow);
}
function ttsSpeak(word, slow){
  if(!canSpeak()) return false;
  try{ speechSynthesis.cancel(); const u=new SpeechSynthesisUtterance(word); u.lang="en-GB"; if(enVoice) u.voice=enVoice; u.rate= slow? .55 : .85; speechSynthesis.speak(u); return true; }catch(_){ return false; }
}
function speakBtn(word, label){ const b=el("button","spk"); b.type="button"; b.innerHTML=SPEAK_ICON; b.setAttribute("aria-label",label||`${word} 듣기`); b.onclick=e=>{ e.stopPropagation(); speak(word); }; return b; }
function renderListen(app){
  if(!LS){ const e=el("div","empty"); e.append(el("p",null,"자료를 불러오지 못했어요.")); app.append(e); return; }
  const all=LS.categories.flatMap(c=>c.words);
  const t=el("div","focus"); t.append(el("b",null,"철자 하나 틀려도 오답이에요"), document.createTextNode("리스닝에서 철자 때문에 자주 틀리는 단어예요. 듣고 직접 써 보세요. 영국식·미국식 철자는 둘 다 정답이에요.")); if(!D.spLite && !D.noSpTip) app.append(t);
  { const st=dailySpell(), tot=all.length, dn=st.done.length;
    const c=el("div","spday"); const h=el("div","spday-h"); h.append(el("b",null,"오늘의 철자"), el("span",null,`${dn} / ${tot}개 완료`)); c.append(h);
    const bar=el("div","bar"); const bi=el("i"); bi.style.width=Math.min(100,dn/tot*100)+"%"; bar.append(bi); c.append(bar);
    if(st.ok){ c.append(el("p","spday-ok",`오늘 ${st.cnt}개 완료! 계속하려면 다음 5개로 넘어가요.`)); const nx=el("button","btn primary","다음 5개"); nx.type="button"; nx.onclick=()=>startDaily(true); c.append(nx); }
    else { c.append(el("p","muted small", st.wrong.length? "5개씩 듣고 써요. 전에 틀린 단어도 다시 나와요." : "5개씩 듣고 써요. 끝나면 다음 5개로 계속할 수 있어요.")); const go5=el("button","btn primary","5개 시작"); go5.type="button"; go5.onclick=()=>startDaily(); c.append(go5); }
    app.append(c); }
  const row=el("div","btnrow");
  const s20=el("button","btn",`랜덤 20개 더 연습하기`); s20.type="button"; s20.onclick=()=>startDictation([...all].sort(()=>Math.random()-.5).slice(0,20),"받아쓰기");
  const sAll=el("button","btn",`전체 ${all.length}개`); sAll.type="button"; sAll.onclick=()=>startDictation([...all].sort(()=>Math.random()-.5),`전체 ${all.length}개`);
  if(!D.spLite){ row.append(s20); app.append(row); }
  const p=el("div","panel"); const h=el("div","ghead"); h.append(el("b",null,"단어 목록"), el("span",null,`${all.length}개 · 눌러서 듣기`)); p.append(h);
  if(D.spLite){ h.remove(); const ob=el("button","btn",spListOpen? "단어 목록 접기 ▴" : `단어 목록 보기 (${all.length}개) ▾`); ob.type="button"; ob.style.marginTop="14px"; ob.setAttribute("aria-expanded",String(spListOpen)); ob.onclick=()=>{ spListOpen=!spListOpen; render(); if(!spListOpen) setTimeout(()=>{ const b=[...document.querySelectorAll("button")].find(x=>x.textContent.startsWith("단어 목록 보기")); if(b) b.scrollIntoView({block:"center"}); },30); }; app.append(ob); if(!spListOpen) return; }
  for(const [w,ko,tip] of all){
    const r=el("div","lrow"); r.append(speakBtn(w));
    const t2=el("div"); const top=el("div","vtop"); top.append(el("b",null,w), el("span",null,ko)); t2.append(top); if(tip) t2.append(el("p","ltip",tip));
    r.append(t2); p.append(r);
  }
  app.append(p);
}
let spListOpen=false;
function spAll(){ return LS? LS.categories.flatMap(c=>c.words) : []; }
function spBuild(st){
  const all=spAll(), names=new Set(all.map(w=>w[0]));
  st.wrong=st.wrong.filter(w=>names.has(w)); st.done=st.done.filter(w=>names.has(w));
  if(st.done.length>=all.length) st.done=[];
  const order=all.map(w=>w[0]); for(let i=order.length-1;i>0;i--){ const k=Math.floor(Math.random()*(i+1)); [order[i],order[k]]=[order[k],order[i]]; }
  const prev=st.set||[];
  const pick= prev.length? prev.filter(w=>st.wrong.includes(w)).slice(0,5) : st.wrong.slice(0,2);
  for(const w of order){ if(pick.length>=5) break; if(!st.done.includes(w) && !st.wrong.includes(w) && !pick.includes(w) && !prev.includes(w)) pick.push(w); }
  for(const w of order){ if(pick.length>=5) break; if(!st.done.includes(w) && !pick.includes(w)) pick.push(w); }
  for(let i=pick.length-1;i>0;i--){ const k=Math.floor(Math.random()*(i+1)); [pick[i],pick[k]]=[pick[k],pick[i]]; }
  st.set=pick; st.ok=false;
}
function dailySpell(){
  const k=`bandup-spell-${slug}`; const st=Object.assign({done:[],wrong:[],day:null,set:[],ok:false,cnt:0}, store.get(k,{}));
  if(st.day===today() && st.set.length) return st;
  st.day=today(); st.cnt=0; st.set=[]; spBuild(st); store.set(k,st); return st;
}
function startDaily(next){ let st=dailySpell(); if(next && st.ok){ spBuild(st); store.set(`bandup-spell-${slug}`,st); } const all=spAll(); const ws=st.set.map(n=>all.find(w=>w[0]===n)).filter(Boolean); startDictation(ws,"오늘의 철자 5개"); LD.daily=true; }
function saveDaily(L){
  const k=`bandup-spell-${slug}`; const st=dailySpell();
  for(const r of L.res){ const w=r.w[0]; if(r.ok){ if(!st.done.includes(w)) st.done.push(w); st.wrong=st.wrong.filter(x=>x!==w); } else if(!st.wrong.includes(w)) st.wrong.push(w); }
  st.ok=true; st.cnt=(st.cnt||0)+L.res.length; store.set(k,st);
}
function startDictation(words, title){ LD={words, title, i:0, res:[], checked:false, typed:""}; wordMode="spell"; go("words"); setTimeout(()=>speak(words[0][0]),250); }
function norm(x){ return String(x||"").normalize("NFKC").trim().toLowerCase().replace(/[\u2018\u2019\u02bc`´]/g,"'").replace(/[\u2010-\u2015]/g,"-").replace(/[.!?,]+$/,"").replace(/\s+/g," "); } // 대소문자·아이폰 둥근 따옴표(’)·끝 마침표 무시
function isRight(word, typed){ return spSame(word,typed); }
function diffSpans(correct, typed){
  // align typed to correct (edit distance) and mark letters of the correct word that were missed or wrong
  const a=correct.toLowerCase(), b=norm(typed); const n=a.length, m=b.length;
  const d=Array.from({length:n+1},(_,i)=>Array.from({length:m+1},(_,j)=> i===0? j : j===0? i : 0));
  for(let i=1;i<=n;i++) for(let j=1;j<=m;j++) d[i][j]=Math.min(d[i-1][j]+1,d[i][j-1]+1,d[i-1][j-1]+(a[i-1]===b[j-1]?0:1));
  const bad=new Set(); let i=n, j=m;
  while(i>0 && j>0){ if(a[i-1]===b[j-1] && d[i][j]===d[i-1][j-1]){ i--; j--; } else if(d[i][j]===d[i-1][j-1]+1){ bad.add(i-1); i--; j--; } else if(d[i][j]===d[i-1][j]+1){ bad.add(i-1); i--; } else { if(i<n) bad.add(i); else bad.add(i-1); j--; } }
  while(i>0){ bad.add(i-1); i--; }
  const w=el("span","dword"); [...correct].forEach((ch,k)=>{ const sp=el("span", bad.has(k)? "bad" : null, ch); w.append(sp); }); return w;
}
function renderDictation(app){
  const L=LD;
  const back=el("button","back","‹ 철자 받아쓰기"); back.type="button"; back.onclick=()=>{ LD=null; try{ speechSynthesis.cancel(); }catch(_){} render(); };
  if(L.i>=L.words.length){
    if(L.daily && !L.saved){ saveDaily(L); L.saved=true; } if(!L.flushed){ L.flushed=true; statFlush(true); }
    app.append(back, el("h1",null,L.title));
    if(L.daily){ const st=dailySpell(); const w=el("div","spnext"); w.append(el("p","spday-ok",`오늘 ${st.cnt}개 완료! 틀린 단어는 나중에 다시 나와요.`)); app.append(w); }
    const ok=L.res.filter(r=>r.ok).length; const wrong=L.res.filter(r=>!r.ok);
    const e=el("div","empty"); e.append(el("div","big",`${ok}/${L.res.length}`), el("h2",null, ok===L.res.length? "전부 맞혔어요!" : "받아쓰기 끝!"));
    if(wrong.length){ const ul=el("div","wronglist"); wrong.forEach(r=>{ const row=el("div"); row.append(speakBtn(r.w[0]), el("b",null,r.w[0]), el("s",null,r.typed||"(빈칸)")); ul.append(row); }); e.append(ul);
      if(!L.daily){ const again=el("button","btn primary","틀린 단어 다시 하기"); again.type="button"; again.onclick=()=>startDictation(wrong.map(r=>r.w), L.title+" (다시)"); e.append(again); } }
    if(L.daily){ const nx=el("button","btn primary","다음 5개 하기"); nx.type="button"; nx.onclick=()=>startDaily(true); e.append(nx); }
    app.append(e); return;
  }
  const [w,ko,tip]=L.words[L.i];
  app.append(lessonBar(back.onclick, L.i, L.words.length));
  const card=el("div","dict");
  if(true){
    const row=el("div","playrow");
    const p1=el("button","btn primary play"); p1.type="button"; p1.innerHTML=SPEAK_ICON; p1.append(document.createTextNode(" 듣기")); p1.onclick=()=>speak(w);
    if(ko) card.append(el("p","dko",ko));
    row.append(p1); card.append(row);
    card.append(el("p","muted small", L.checked? "" : "뜻을 보고, 들리는 단어의 철자를 써 보세요"));
  } else { card.append(el("p","dko",ko), el("p","muted small","뜻을 보고 영어 철자를 써 보세요")); }
  const inp=el("input","dinput"); inp.id="dinput"; inp.type="text"; inp.value=L.typed; inp.placeholder="철자 입력";
  ["autocomplete","autocorrect","autocapitalize"].forEach(k=>inp.setAttribute(k,"off")); inp.spellcheck=false; inp.setAttribute("aria-label","들은 단어 철자"); inp.readOnly=L.checked;
  inp.oninput=()=>{ L.typed=inp.value; };
  const check=()=>{ if(L.checked) return next(); L.checked=true; const ok=isRight(w,L.typed); L.res.push({w:L.words[L.i], typed:L.typed, ok}); statSpell(w,L.typed,ok); touchDay(); render(); };
  const next=()=>{ L.i++; L.checked=false; L.typed=""; render(); if(L.i<L.words.length) setTimeout(()=>speak(L.words[L.i][0]),200); };
  inp.onkeydown=e=>{ if(e.key==="Enter"){ e.preventDefault(); check(); } };
  card.append(inp);
  if(L.checked){
    const r=L.res[L.res.length-1];
    const res=el("div","dres "+(r.ok?"ok":"no"));
    res.append(el("b",null, r.ok? "정답!" : "아쉬워요"));
    const ans=el("div","dans"); ans.append(diffSpans(w, r.ok? w : L.typed), el("span",null,ko)); res.append(ans);
    if(!r.ok && L.typed) res.append(el("p","mine2",`내 답: ${L.typed}`));
    if(tip) res.append(el("p","ltip",tip));
    card.append(res);
  }
  const btn=el("button","btn primary vstart", L.checked? (L.i+1<L.words.length? "다음 단어" : "결과 보기") : "확인"); btn.type="button"; btn.onclick=check; card.append(btn);
  app.append(card);
  if(!L.checked) setTimeout(()=>{ try{ document.getElementById("dinput").focus({preventScroll:true}); }catch(_){} },0);
}

/* ---------- report to teacher ---------- */

document.addEventListener("keydown",e=>{
  if(view.tab==="cards" && view.deck!=null && deckState && !/INPUT|TEXTAREA/.test(e.target.tagName)){
    if(e.key==="ArrowRight") move(1); if(e.key==="ArrowLeft") move(-1);
  }
});
window.addEventListener("hashchange",()=>{ if(window.BANDUP_SLUG || window.BANDUP_START) return; const h=location.hash.replace(/^#/,""); if(h && h!==slug){ location.reload(); } });
if("serviceWorker" in navigator && location.protocol==="https:" && !/claude|claudeusercontent/.test(location.hostname)){
  navigator.serviceWorker.register("sw.js").catch(()=>{});
}
function startBackground(){ capPending(); inboxPull(); cloudBoot(); document.addEventListener("visibilitychange",()=>{ if(document.visibilityState==="visible" && Date.now()-inboxLast>3000) inboxPull(); }); window.addEventListener("bandup-open",()=>{ if(Date.now()-inboxLast>1500) inboxPull(); }); }
(function autoUpdate(){
  const cur=((document.querySelector('script[src*="app.js?v="]')||{}).src||"").split("v=")[1]; if(!cur) return; let last=0; const day0=today();
  const check=()=>{ if(document.visibilityState!=="visible") return; if(MT || REC) return; /* 모의고사·녹음 중에는 새로고침하지 않아요 */ if(today()!==day0){ const a=document.activeElement; if(!(a && /INPUT|TEXTAREA/.test(a.tagName))){ location.reload(); return; } } if(Date.now()-last<60000) return; last=Date.now();
    fetch(location.pathname+"?u="+Date.now(),{cache:"no-store"}).then(r=>r.ok? r.text():"").then(t=>{ const m=t.match(/app\.js\?v=(\d+)/); if(!m || m[1]===cur) return;
      const a=document.activeElement; if(a && /INPUT|TEXTAREA/.test(a.tagName)) return; location.reload(); }).catch(()=>{}); };
  document.addEventListener("visibilitychange",check); setInterval(check,10*60*1000);
})();
boot();
})();
/* 영어 화면 (학생 파일 "enUI": true) — 화면에 그려진 한국어 문구를 영어로 바꿔요 */
const EN_EXACT={"가장 합리적인 아이엘츠":"The smartest way to IELTS","오늘도 화이팅!":"You've got this today!","꾸준함이 실력이 돼요. 오늘도 완료! 👏":"Consistency pays off. Done for today! 👏",
"오늘의 idiom":"Idiom of the day","오늘의 IDIOM":"IDIOM OF THE DAY","이디엄":"Idioms","전체 보기":"See all","오늘의 복습":"Today's review","오늘 목표":"Today's goal","복습 시작하기":"Start review","이어서 복습하기":"Continue review","더 복습하기":"Review more","약한 카드 연습하기":"Practise weak cards",
"학습":"Study","오늘의 철자":"Daily spelling","모의고사":"Mock test","내 단어장":"My vocabulary","북마크":"Bookmarks","이번 달":"This month","공부 기록과 내 단어장은 선생님께 전달돼요. 수업 준비에만 써요.":"Your study log and vocabulary are shared with your teacher to prepare your lessons.",
"홈 화면에 앱으로 추가하는 법 ›":"How to add this app to your home screen ›","홈":"Home","큐카드":"Cue cards","아이디어":"Ideas","철자":"Spelling",
"일":"Sun","월":"Mon","화":"Tue","수":"Wed","목":"Thu","금":"Fri","토":"Sat",
"수업 시간에 나온 문장을 카드로 연습해요.":"Practise the mistakes from your lessons.","회차 선택":"Choose a lesson","영어로는":"In English","포인트":"Point","힌트":"Hint","단어를 누르면 뜻이 나와요":"Tap a word to see its meaning","↺ 앞면 다시 보기":"↺ Show front again","‹ 이전":"‹ Back","다음 ›":"Next ›","‹ 홈":"‹ Home","확인":"OK","삭제":"Delete","듣기":"Listen",
"카드를 누르면 정답이 보여요 · 옆으로 밀어서 넘기기":"Tap the card to see the answer · swipe to move on","터치해서 정답 보기":"Tap to see the answer","틀린 문장이에요. 바르게 고쳐 보세요":"What's wrong with this sentence?","이렇게 고쳐요":"Correct version",
"아이엘츠 모의고사":"IELTS mock test","모의고사 시작":"Start mock test","실제 시험처럼 Part 1 → 2 → 3 순서로 랜덤 질문이 나와요.":"Random questions in the order of the real test: Part 1 → 2 → 3.","질문 모아두기":"Saved questions",
"모의고사를 보다가 다시 연습하고 싶은 질문에 ☆를 누르면 여기 모여요.":"Tap ☆ on any mock test question to save it here.","모의고사에서 ☆를 눌러 모아둔 질문이 여기 모여요.":"Questions you saved with ☆ in the mock test appear here.",
"큐카드에서 ☆ 북마크에 추가를 누르면 여기에 모여요.":"Cards you bookmark with ☆ appear here.","큐카드와 모의고사에서 ☆를 누른 것들이 모여요.":"Everything you starred in cue cards and mock tests.",
"+ 직접 추가":"+ Add a word","카드로 외우기":"Learn with cards","찾는 단어가 없어요.":"No matching words.","번역을 불러오면 한국어 문장으로 바뀌어요.":"",
"뜻을 보고, 들리는 단어의 철자를 써 보세요":"Read the meaning and type the word you hear.","식당 방":"",
"다음":"Next","이전":"Back","정답":"Answer","다시 듣기":"Listen again","건너뛰기":"Skip","녹음 시작":"Start recording","녹음 끝내기":"Stop recording","준비 시간":"Preparation time","말하기":"Speaking","끝내기":"Finish","다시 하기":"Try again","결과 보기":"See results","채점하기":"Get feedback","그만하기":"Quit","잘했어요!":"Well done!","헷갈려요":"Not sure","알아요":"I know it","몰라요":"I don't know","표현째로 담기":"Save the phrase","답하고 나서 해당하는 쪽을 누르면 그에 맞는 질문이 이어져요.":"After you answer, tap the option that fits you to get the matching questions.","말로 답하기":"Answer by speaking","일해요":"I work","학생이에요":"I'm a student","다시 섞기":"Shuffle again","바로 말하기 시작":"Start speaking now","말하기 끝":"Finish speaking","어휘":"Vocabulary","단·복수":"Plurals","주어-동사":"Subject–verb","동사·시제":"Verb tense","문장 구조":"Sentence structure","관사·전치사":"Articles & prepositions","품사":"Part of speech","단어 선택":"Word choice","표현":"Expression","발음·철자":"Pronunciation & spelling","다시 녹음하기":"Record again","다시 답하기":"Answer again","받아쓰는 중이에요…":"Transcribing…","+ 내 단어장에 추가":"+ Add to my vocabulary","1분 준비 시작":"Start 1-minute preparation","✓ 고칠 곳이 없어요":"✓ Nothing to fix","✓ 내 단어장에 담았어요":"✓ Added to my vocabulary","✓ 내 단어장에 있어요":"✓ Already in my vocabulary","✓ 틀린 곳이 없어요":"✓ No mistakes","고친 문장 듣기":"Listen to the corrected answer","내가 한 말":"What you said","너무 짧아요. 버튼을 누르고 답한 뒤 다시 눌러 주세요.":"Too short. Tap the button, answer, then tap it again.","녹음이 너무 길어요. 3분 안으로 답해 주세요.":"The recording is too long. Please answer within 3 minutes.","다시 시도":"Try again","다음 질문":"Next question","답을 다 말한 뒤 버튼을 눌러 주세요.":"Tap the button when you finish your answer.","더 자연스럽게 말하면":"A more natural way to say it","마이크를 쓸 수 없어요. 브라우저 설정에서 마이크를 허용해 주세요.":"Can't use the microphone. Please allow it in your browser settings.","말소리가 잘 들리지 않았어요. 마이크 가까이에서 다시 답해 주세요.":"We couldn't hear you clearly. Please answer again closer to the microphone.","모의고사 끝!":"Mock test finished!","모의고사 끝내기":"Finish mock test","새 모의고사 보기":"Take a new mock test","시간 끝! 다음으로 넘어가세요":"Time's up! Move on to the next part","연결하지 못했어요. 인터넷 연결을 확인하고 다시 해 주세요.":"Couldn't connect. Check your internet and try again.","영어로 답을 써 보세요":"Write your answer in English","오늘 쓸 수 있는 횟수를 다 썼어요. 내일 다시 해 주세요.":"You've used today's limit. Please try again tomorrow.","원하는 만큼 빠르게":"As fast as you like","이 기기에서는 녹음을 할 수 없어요. 사파리·크롬 최신 버전에서 열어 주세요.":"This device can't record. Please open the app in the latest Safari or Chrome.","이 답은 첨삭을 받지 못했어요.":"This answer didn't get feedback.","자연스러운 문장 듣기":"Listen to the natural version","잘못 들렸나요? 고치기":"Misheard? Edit it","잘못 들린 단어만 내가 말한 대로 고쳐 주세요.":"Only fix the words that were misheard.","저장":"Save","준비 1분 → 말하기 2분":"1 min prep → 2 min speaking","지금 쓰는 사람이 많아요. 잠시 후 다시 해 주세요.":"Too many people are using it now. Please try again shortly.","취소":"Cancel","틀린 부분 바로잡기":"Corrections","형광 표현을 누르면 뜻을 보고 내 단어장에 담을 수 있어요.":"Tap a highlighted phrase to save it to your vocabulary.","홈으로":"Back to home","수강생 전용 기능이에요. 선생님께 받은 내 링크로 들어와 주세요.":"This is for students only. Please use the link from your teacher.","복습 끝내기":"Finish review","1일 연속":"1-day streak","복습 끝내기":"Finish review","복습 완료!":"Review complete!","오늘 복습 완료!":"Today's review is done!","다시 보기":"Review again","홈으로":"Back to home","영어로 뭐였을까요? 눌러서 확인":"What was it in English? Tap to check"};
const EN_TOPIC={}; let EN_NAME="";
const EN_ATTR={"그만하고 나가기":"Quit","단어 검색":"Search words","들은 단어 철자":"Spelling of the word you heard","메뉴":"Menu","문장 듣기":"Listen to the sentence","북마크에 추가":"Add bookmark","북마크 해제":"Remove bookmark","영어나 한국어로 검색":"Search in English","천천히 듣기":"Listen slowly","철자 입력":"Type the spelling","카드 뒤집기":"Flip card","카드 앞면으로 뒤집기":"Flip to front","회차 선택":"Choose a lesson"};
const EN_RE=[[/^(.+)님,$/,(m,n)=>"Hi "+(EN_NAME||n)+","],[/^Part (\d) · (.+)$/,(m,n,t)=>"Part "+n+" · "+(EN_TOPIC[t]||t)],[/^(\d+)회차$/,"Lesson $1"],[/^(\d+)회$/,"Lesson $1"],[/^단어 (\d+)개$/,"$1 words"],[/^(\d+)개$/,"$1"],[/^큐카드 (\d+)장$/,"$1 cards"],[/^(\d{4})년 (\d+)월$/,(m,y,mo)=>["January","February","March","April","May","June","July","August","September","October","November","December"][mo-1]+" "+y],
[/^이번 달 (\d+)일 공부$/,"Studied $1 days this month"],[/^(\d+)월 (\d+)일 (.)요일$/,(m,mo,d,w)=>({"일":"Sun","월":"Mon","화":"Tue","수":"Wed","목":"Thu","금":"Fri","토":"Sat"}[w])+", "+["Jan","Feb","Mar","Apr","May","Jun","Jul","Aug","Sep","Oct","Nov","Dec"][mo-1]+" "+d],
[/^5개씩 듣고 쓰기 · (\d+)\/(\d+) 완료$/,"Listen and write 5 words · $1/$2 done"],[/^오늘 (\d+)개 완료 ✓ · 다음 5개 하기$/,"$1 done today ✓ · Do 5 more"],[/^Part 1·2·3 랜덤 · 약 (\d+)분$/,"Part 1·2·3 random · about $1 min"],
[/^주제 (\d+)개 · 질문 (\d+)개 \((.+)분\)$/,"$1 topics · $2 questions ($3 min)"],[/^큐카드 1장 · 준비 1분 \+ 말하기 2분$/,"1 cue card · 1 min prep + 2 min talk"],[/^Part 2 주제 심화 질문 (\d+)개 \((.+)분\)$/,"$1 follow-up questions on the Part 2 topic ($2 min)"],
[/^(.+) 삭제$/,"Delete $1"],[/^(\d+):(\d+) · 다 말했어요$/,"$1:$2 · I'm done"],[/^녹음 중 (\d+):(\d+)$/,"Recording $1:$2"],[/^말하는 중 (\d+):(\d+)$/,"Speaking $1:$2"],[/^준비 중 (\d+):(\d+)$/,"Preparing $1:$2"],[/^Part (\d)로 넘어가기$/,"Go to Part $1"],[/^Part (\d) 첨삭 받기$/,"Get Part $1 feedback"],[/^Part (\d) 첨삭$/,"Part $1 feedback"],[/^Part (\d)이 끝나면 한 번에 첨삭해 줘요\.$/,"You'll get feedback after Part $1."],[/^Part (\d) 답변을 고치는 중이에요… \(보통 10~30초\)$/,"Checking your Part $1 answers… (usually 10–30 seconds)"],[/^답한 (\d+)개 질문을 한 번에 고쳐요$/,"Get feedback on all $1 answers at once"],[/^Part 1 (\d+)문제 · Part 2 1문제 · Part 3 (\d+)문제를 풀었어요\.$/,"You answered $1 Part 1, 1 Part 2 and $2 Part 3 questions."],[/^모아둔 질문 보기 \((\d+)개\)$/,"See saved questions ($1)"],[/^내가 한 말 · (.+)$/,"What you said · $1"],[/^잘한 점 · (.+)$/,"Good point · $1"],[/^(\d+)일 연속$/,"$1-day streak"],[/^(\d+)개 질문$/,"$1 questions"],[/^오늘의 아이엘츠 idiom: (.+)\. 누르면 전체 idiom 보기$/,"Idiom of the day: $1. Tap to see all idioms"],[/^= (.+)$/,"= $1"],[/^(\d+) \/ (\d+)$/,"$1 / $2"]];
function enStr(s){ const t=s.trim(); if(!t || !/[가-힣]/.test(t)) return null; if(t in EN_EXACT) return s.replace(t,EN_EXACT[t]); for(const [re,to] of EN_RE){ if(re.test(t)) return s.replace(t,t.replace(re,to)); } return null; }
function enWalk(root){ const w=document.createTreeWalker(root,NodeFilter.SHOW_TEXT,{acceptNode:n=>n.parentElement&&n.parentElement.closest(".notranslate,script,style")?NodeFilter.FILTER_REJECT:NodeFilter.FILTER_ACCEPT}); const L=[]; let n; while(n=w.nextNode()) L.push(n);
  L.forEach(n=>{ const r=enStr(n.nodeValue); if(r!=null && r!==n.nodeValue) n.nodeValue=r; });
  (root.querySelectorAll? [root,...root.querySelectorAll("[placeholder],[aria-label],[title]")] : []).forEach(e=>{ if(!e.getAttribute) return; for(const a of ["placeholder","aria-label","title"]){ const v=e.getAttribute(a); if(v && /[가-힣]/.test(v)){ const r=EN_ATTR[v] || enStr(v); if(r!=null && r!==v) e.setAttribute(a,r); } } }); }
let enObs=null;
function enUIStart(nm){ if(nm) EN_NAME=nm; if(enObs) return; document.documentElement.lang="en";
  ["part1","part1q"].forEach(f=>fetch("data/"+f+".json").then(r=>r.json()).then(d=>{ (d.topics||d||[]).forEach(t=>{ if(t.ko&&(t.topic||t.en)) EN_TOPIC[t.ko]=t.topic||t.en; }); enWalk(document.body); }).catch(()=>{})); enWalk(document.body);
  enObs=new MutationObserver(ms=>{ for(const m of ms){ if(m.type==="attributes"){ const v=m.target.getAttribute(m.attributeName); if(v && /[가-힣]/.test(v)){ const r=EN_ATTR[v]||enStr(v); if(r!=null && r!==v) m.target.setAttribute(m.attributeName,r); } } else if(m.type==="characterData"){ const r=enStr(m.target.nodeValue); if(r!=null && r!==m.target.nodeValue) m.target.nodeValue=r; } else m.addedNodes.forEach(n=>{ if(n.nodeType===3){ const r=enStr(n.nodeValue); if(r!=null && r!==n.nodeValue && !(n.parentElement&&n.parentElement.closest(".notranslate"))) n.nodeValue=r; } else if(n.nodeType===1) enWalk(n); }); } });
  enObs.observe(document.body,{childList:true,subtree:true,characterData:true,attributes:true,attributeFilter:["aria-label","placeholder","title"]}); }
