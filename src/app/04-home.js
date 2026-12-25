/* ---------- daily podcast reminder ---------- */
const POD_URL="https://podcasts.apple.com/nz/podcast/6-minute-english/id262026947";
const PODS=[
 {id:"6min",name:"BBC 6 Minute English",lv:"중급",desc:"6분 동안 생활 주제 하나와 핵심 단어를 배워요.",url:POD_URL},
 {id:"conv",name:"BBC Learning English Conversations",lv:"초급~중급",desc:"짧은 대화로 일상 표현을 익혀요. 처음 시작하기 좋아요.",url:"https://podcasts.apple.com/podcast/learning-english-conversations/id262026989"},
 {id:"ielts",name:"IELTS Energy English",lv:"아이엘츠",desc:"아이엘츠 스피킹·리스닝 팁과 모범 답변을 들려줘요.",url:"https://podcasts.apple.com/podcast/ielts-energy-english-7/id969076668"},
 {id:"luke",name:"Luke's English Podcast",lv:"중상급",desc:"영국식 영어로 길고 재미있는 이야기를 들려줘요.",url:"https://podcasts.apple.com/podcast/id312059190"}];
const IS_ANDROID=/Android/i.test(navigator.userAgent||"");
const POD_WEB={"262026947":"https://www.bbc.co.uk/learningenglish/english/features/6-minute-english","1315817340":"https://www.desiringgod.org/solid-joys","1742967932":"https://www.bbc.co.uk/learningenglish/english/features/real-easy-english","262026989":"https://www.bbc.co.uk/learningenglish/english/features/real-easy-english","312059190":"https://teacherluke.co.uk/"};
function podUrl(P){ const u=P.url||""; if(!IS_ANDROID || !/podcasts\.apple\.com/.test(u)) return u; const m=u.match(/id(\d+)/); return (m&&POD_WEB[m[1]]) || ("https://open.spotify.com/search/"+encodeURIComponent(P.name||"")+"/podcasts"); }
function podSel(){ const v=store.get(`bandup-podsel-${slug}`,null); if(D && D.pod && D.pod.url && D.pod.since && !(v && v.at>Date.parse(D.pod.since))) return {id:"custom",name:D.pod.name||"내 팟캐스트",url:D.pod.url}; if(v && v.custom && v.url) return {id:"custom",name:v.name||"내 팟캐스트",url:v.url}; if(!v && D && D.pod && D.pod.url) return {id:"custom",name:D.pod.name||"내 팟캐스트",url:D.pod.url}; return PODS.find(p=>p.id===(v&&v.id))||PODS[0]; }
function renderPodPick(app){
  const back=el("button","back","‹ 홈"); back.type="button"; back.onclick=()=>go("home"); app.append(back);
  pageHead(app,"팟캐스트 고르기","매일 홈에서 바로 열 팟캐스트를 골라요.");
  const cur=podSel(); const box=el("div","podpick");
  PODS.forEach(p=>{ const b=el("button","pp"+(cur.id===p.id?" on":"")); b.type="button"; const t=el("div"); t.append(el("b",null,p.name), el("span","pp-lv",p.lv), el("p",null,p.desc)); b.append(t, el("i",null, cur.id===p.id? "✓":"")); b.onclick=()=>{ store.set(`bandup-podsel-${slug}`,{id:p.id,at:Date.now()}); go("home"); }; box.append(b); });
  app.append(box);
  const f=el("form","panel ppform"); f.append(el("b",null,"직접 넣기"), el("p","muted small","듣고 싶은 팟캐스트나 유튜브 채널 링크를 붙여 넣어요."));
  const nm=el("input"); nm.id="pp-name"; nm.placeholder="이름 (예: 내가 좋아하는 팟캐스트)"; const ur=el("input"); ur.id="pp-url"; ur.type="url"; ur.placeholder="https://…"; ur.inputMode="url";
  if(cur.id==="custom"){ nm.value=cur.name; ur.value=cur.url; }
  const er=el("p","mferr"); er.hidden=true; const sb=el("button","btn primary","이걸로 할게요"); sb.type="submit";
  f.append(nm,ur,er,sb);
  f.onsubmit=e=>{ e.preventDefault(); const u=ur.value.trim(); if(!/^https:\/\/\S+\.\S+/.test(u)){ er.textContent="https:// 로 시작하는 링크를 넣어 주세요."; er.hidden=false; return; } store.set(`bandup-podsel-${slug}`,{at:Date.now(),custom:true,name:nm.value.trim()||"내 팟캐스트",url:u}); go("home"); };
  app.append(f);
}
const LIC={
  reading:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 6c-3-2-6-2-10-1v14c4-1 7-1 10 1 3-2 6-2 10-1V5c-4-1-7-1-10 1v14"/><path d="M5.5 9h3m7 0h3m-13 4h3"/></svg>',
  gram:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="9" y="3" width="6" height="5" rx="1.2"/><rect x="3" y="16" width="6" height="5" rx="1.2"/><rect x="15" y="16" width="6" height="5" rx="1.2"/><path d="M12 8v4M6 16v-2.5a1.5 1.5 0 0 1 1.5-1.5h9a1.5 1.5 0 0 1 1.5 1.5V16"/></svg>',
  cloud:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M7 18h10a4 4 0 0 0 .6-7.96A6 6 0 0 0 6.2 9.1 4.5 4.5 0 0 0 7 18z"/></svg>',
  spell:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 19l4-12 4 12M5.5 15h5"/><path d="M14 13l2.5 2.5L21 10"/></svg>',
  voc:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 5.5A2.5 2.5 0 0 1 6.5 3H20v15H6.5A2.5 2.5 0 0 0 4 20.5z"/><path d="M4 20.5A2.5 2.5 0 0 0 6.5 23H20v-5"/><path d="M9 8h7M9 11.5h5"/></svg>',
  pod:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="10" r="2.2"/><path d="M12 13.5v7"/><path d="M8.2 14a5 5 0 1 1 7.6 0"/><path d="M5.6 16.6a8.5 8.5 0 1 1 12.8 0"/></svg>',
  mock:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="4" y="3" width="16" height="18" rx="2"/><path d="M8 8h8M8 12h8M8 16h5"/></svg>',
  bm:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 3.5l2.6 5.3 5.8.8-4.2 4.1 1 5.8L12 16.8l-5.2 2.7 1-5.8-4.2-4.1 5.8-.8z"/></svg>'
};
const BADGES=[3,7,14,30,50,100];
function secHead(title, right){ const h=el("div","sec-h"); h.append(el("b",null,title)); if(right) h.append(el("span",null,right)); return h; }
function listRow(icon, title, sub, onClick, href){
  const r=el(href? "a":"button","lrow2"); if(href){ r.href=href; r.target="_blank"; r.rel="noopener"; } else { r.type="button"; r.onclick=onClick; }
  const ic=el("span","lic"); ic.innerHTML=icon; const t=el("span","lt"); t.append(el("b",null,title), el("span",null,sub));
  r.append(ic,t,el("span","lchev","›")); return r;
}
function sendNotice(id,a){
  if(!(D.form && D.form.url) || D.demo) return;
  try{ const u=new URL(D.form.url); const ids=[...u.searchParams.keys()].filter(k=>k.startsWith("entry."));
    const fd=new URLSearchParams(); fd.set(ids[0],slug); fd.set(ids[1],"notice"); fd.set(ids[2],JSON.stringify({id,ans:a,at:today()}));
    const to=D.form.url.split("/viewform")[0]+"/formResponse"; let sent=false;
    try{ sent=!!(navigator.sendBeacon && navigator.sendBeacon(to,fd)); }catch(_){ }
    if(!sent) fetch(to,{method:"POST",mode:"no-cors",body:fd,keepalive:true}).catch(()=>{});
  }catch(_){ }
}
function noticeBox(app){
  const N=NOTICE; if(!N || !N.id || D.demo) return;
  if(N.to && N.to!=="all" && !(N.to||[]).includes(slug)) return;
  if(N.until && today()>N.until) return;
  const k=`bandup-notice-${slug}-${N.id}`; if(store.get(k,null)) return;
  const b=el("section","notice"); b.append(el("b",null,N.title||"선생님 공지"));
  if(N.text) b.append(el("p",null,N.text));
  const row=el("div","notice-r");
  const ans=(a,label)=>{ store.set(k,a); sendNotice(N.id,a); render(); };
  (N.buttons||[["yes","확인했어요"]]).forEach(([v,l],i)=>{ const bt=el("button","btn"+(i===0?" primary":""),l); bt.type="button";
    bt.onclick=()=>{ if(v==="go-pod"){ const P=podSel(); window.open(podUrl(P),"_blank","noopener"); } ans(v,l); }; row.append(bt); });
  b.append(row); app.append(b);
}
function podDoneList(){ return store.get(`bandup-poddone-${slug}`,[]); }
function podDone(TP){ const L=podDoneList(); if(TP && TP.link && !L.includes(TP.link.url)){ L.push(TP.link.url); store.set(`bandup-poddone-${slug}`,L); } }
function todayPod(){ if(D && D.podAuto && (D.podSessions||[]).length){ const done=podDoneList(); const L=[...D.podSessions].sort((a,b)=>String(b.date).localeCompare(String(a.date))); return L.find(x=>!done.includes(x.link.url)) || L[0]; }
  if(D && D.podTodayUrl && (D.podSessions||[]).length){ const f=D.podSessions.find(x=>x.link && x.link.url===D.podTodayUrl); if(f) return f; }
  if(D && D.dailyPod && (D.podSessions||[]).length){ const L=[...D.podSessions].sort((a,b)=>String(b.date).localeCompare(String(a.date))); const t=today(), st="2026-11-09"; let n=0; while(addD(st,n)<t && n<4000) n++; if(t<st) n=0; return L[Math.min(n,L.length-1)]; }
  const P=D&&D.podDaily; if(!P||!P.order||!P.order.length||!D.sessions) return null; const t=today(); let n=0; while(addD(P.start,n)<t && n<4000) n++; if(t<P.start) n=0; const no=P.order[Math.min(n,P.order.length-1)]; return D.sessions.find(x=>x.no===no)||null; }
function studyGuide(app){
  if(D.demo || D.noGuide || (D.group==="ielts" && !D.showGuide)) return; // 학생 파일에 "noGuide": true 면 숨김
  const P=podSel(); const podTab=(D.group==="church"||D.group==="other")? "session" : ((D.podSessions||[]).length? "pod" : "session");
  const steps=[
    (()=>{ const TP=todayPod(); return TP? ["팟캐스트 듣기", `오늘은 ${String(TP.link.src||"6 Minute English").replace(/^BBC /,"")} ${TP.link.date} 편 \u201c${TP.link.title}\u201d을 끝까지 들어요`, null, TP.link.url] : ["팟캐스트 듣기", `${P.name||"오늘의 팟캐스트"} 한 편을 끝까지 들어요`, null, podUrl(P)]; })(),
    ["큐카드 팟캐스트로 오늘 들은 팟캐스트 복습하기","큐카드 → 팟캐스트에서 오늘 날짜를 골라, 방금 들은 문장을 한국어만 보고 영어로 말해 봐요. 마지막 장의 단어는 단어장에 담아요",()=>{ cardMode=podTab; const TP=todayPod(); if(podTab==="pod"){ selPod=TP? TP.no : null; podPickOpen=false; } else { selSession=TP? TP.no : null; podPickOpen=false; } deckState=null; go("cards"); }],
    [D.dailyFrom==="sessions"? "오늘의 복습으로 배운 문장 복습하기" : "오늘의 복습으로 일상 영어 공부하기", D.dailyFrom==="sessions"? "지금까지 배운 스피킹 매트릭스 문장 중 매일 10개를 랜덤으로 소리 내 말해 봐요" : "매일 바뀌는 생활 영어 문장 10개를 소리 내 말해 봐요",()=>{ go("review",{extra:false}); }],
    ["그 외","시간이 더 있으면 골라서 해요. 철자 탭에서 단어 듣고 쓰기, 아이디어 탭에서 Part 1·2·3 질문별 단어와 답변 재료 보기, 내 단어장 외우기, 오늘의 복습까지!",null,null,[["철자",()=>go("words")],["아이디어",()=>go("ideas")],["내 단어장",()=>{ vcState=null; vcAdd=false; vcOcr=null; go("vocab"); }],["오늘의 복습",()=>{ const due=dueCards().length; go("review",{extra:!due, ids:reviewQueue(!due)}); }]]]];
  if(D.noPod) steps.splice(0,2);
  else if(D.noPodDeck) steps.splice(1,1); // 학생 파일에 "noPod": true 면 팟캐스트 단계 빼기
  const sec=el("section","sec sguide"); sec.append(secHead("오늘의 공부 순서","위에서부터 차례대로"));
  const box=el("div","box list2");
  steps.forEach(([title,sub,fn,href,chips],i)=>{
    if(chips){ const r=el("div","lrow2 sg-row sg-more"); const t=el("span","lt"); t.append(el("b",null,title), el("span",null,sub));
      const cr=el("span","sg-chips"); chips.forEach(([lab,f])=>{ const c=el("button","sg-chip",lab); c.type="button"; c.onclick=f; cr.append(c); }); t.append(cr);
      r.append(el("span","sg-n",String(i+1)),t); box.append(r); return; }
    const r=el(href? "a":"button","lrow2 sg-row"); if(href){ r.href=href; r.target="_blank"; r.rel="noopener"; } else { r.type="button"; r.onclick=fn; }
    const t=el("span","lt"); t.append(el("b",null,title), el("span",null,sub));
    r.append(el("span","sg-n",String(i+1)),t,el("span","lchev","›")); box.append(r); });
  sec.append(box); app.append(sec);
}
let deferredInstall=null;
window.addEventListener("beforeinstallprompt",e=>{ e.preventDefault(); deferredInstall=e; const h=document.querySelector(".instbar"); if(!h && typeof render==="function" && document.querySelector(".guidelink")) render(); });
window.addEventListener("appinstalled",()=>{ deferredInstall=null; const h=document.querySelector(".instbar"); if(h) h.remove(); });
function installBar(app){
  if((window.matchMedia&&matchMedia("(display-mode: standalone)").matches) || navigator.standalone || D.demo || D.noInstall) return;
  const ua=navigator.userAgent||"";
  if(/KAKAOTALK/i.test(ua)){ const b=el("div","instbar"); b.append(el("span",null,"카카오톡 안에서는 앱 설치가 안 돼요. 브라우저로 열어서 설치해 주세요."));
    const a=el("a","instbtn","브라우저로 열기"); a.href="kakaotalk://web/openExternal?url="+encodeURIComponent(location.href); b.append(a); app.append(b); return; }
  if(deferredInstall){ const b=el("div","instbar"); b.append(el("span",null,"밴드업을 홈 화면에 앱으로 설치할 수 있어요."));
    const a=el("button","instbtn","앱 설치하기"); a.type="button"; a.onclick=async()=>{ const ev=deferredInstall; if(!ev) return; ev.prompt(); try{ await ev.userChoice; }catch(_){} deferredInstall=null; b.remove(); }; b.append(a); app.append(b); }
}

/* ── 문법 분석기 (학생 파일에 "gparse": true 인 앱만) ── */
let GMR={text:"",A:null,msg:"",err:false,busy:false};
/* 색은 성분마다 고정: 주어 보라, 동사 주황, 간접목적어 초록, 목적어·직접목적어 청록, 보어 분홍, 수식어·접속사 회색 */
const GR_ROLES = { S:"주어", V:"동사", IO:"간접목적어", DO:"직접목적어", O:"목적어", C:"주격 보어", OC:"목적격 보어", M:"수식어", CONJ:"접속사" };
const GR_PHRASES = "한 단어|명사구|동사구|형용사구|부사구|전치사구|to부정사구|동명사구|분사구|명사절|부사절|관계절|병렬구조".split("|");
const GR_POS = "명사|고유명사|대명사|동사|조동사|형용사|부사|전치사|접속사|관사|한정사|소유한정사|관계대명사|관계부사|의문사|부정사 표지|동명사|현재분사|과거분사|불변화사|감탄사|수사".split("|");
const GR_COL={S:"S",V:"V",IO:"IO",DO:"DO",O:"DO",C:"C",OC:"C",M:"M",CONJ:"M"};
const GR_SAMPLE={ko:"그 젊은 선생님은 어제 학생들에게 어려운 시험을 냈어요.",chunks:[
 {text:"The young teacher",ko:"그 젊은 선생님은",role:"S",role_ko:"주어",phrase_ko:"명사구",words:[{w:"The",pos_ko:"관사",note:"teacher를 특정해요"},{w:"young",pos_ko:"형용사",note:"teacher를 꾸며요"},{w:"teacher",pos_ko:"명사",head:true,note:"주어의 중심 단어예요"}]},
 {text:"gave",ko:"주었다",role:"V",role_ko:"동사",phrase_ko:"한 단어",words:[{w:"gave",pos_ko:"동사",head:true,note:"give의 과거형, 목적어 두 개를 받아요"}]},
 {text:"her students",ko:"그녀의 학생들에게",role:"IO",role_ko:"간접목적어",phrase_ko:"명사구",words:[{w:"her",pos_ko:"소유한정사",note:"누구의 학생인지 알려 줘요"},{w:"students",pos_ko:"명사",head:true,note:"받는 사람이에요"}]},
 {text:"a difficult test",ko:"어려운 시험을",role:"DO",role_ko:"직접목적어",phrase_ko:"명사구",words:[{w:"a",pos_ko:"관사",note:"하나의 test"},{w:"difficult",pos_ko:"형용사",note:"test를 꾸며요"},{w:"test",pos_ko:"명사",head:true,note:"주어진 것이에요"}]},
 {text:"yesterday",ko:"어제",role:"M",role_ko:"수식어",phrase_ko:"한 단어",words:[{w:"yesterday",pos_ko:"부사",head:true,note:"동사 gave를 꾸며요 (언제)"}]}]};
const grTokens = s => (s.replace(/’/g, "'").replace(/(n't|'(?:m|s|re|ve|ll|d))\b/gi, " $1")
  .match(/'?[\p{L}\p{N}]+(?:['-][\p{L}\p{N}]+)*/gu) ?? []).join(" ");
function grValid(A,text){
  if(typeof A?.ko!=="string" || !A.ko.trim() || !Array.isArray(A.chunks) || !A.chunks.length) return false;
  if(!/[가-힣]/.test(A.ko)) return false; // 해석이 영어 그대로 오면 버려요
  return A.chunks.every(c=>{
    if(typeof c?.text!=="string" || typeof c.role!=="string" || !Object.hasOwn(GR_ROLES,c.role) ||
       !GR_PHRASES.includes(c.phrase_ko) || !Array.isArray(c.words) || !c.words.length ||
       (c.words.length===1)!==(c.phrase_ko==="한 단어")) return false;
    const head=c.words.find(w=>w?.head===true);
    if(!head || (c.role==="V" && (!["한 단어","동사구"].includes(c.phrase_ko) ||
       !["동사","조동사","현재분사","과거분사"].includes(head.pos_ko))) ||
       (c.role==="CONJ" && !["접속사","부사"].includes(head.pos_ko))) return false;
    return c.words.every(w=>typeof w?.w==="string" && grTokens(w.w) && !/\s/.test(w.w) && GR_POS.includes(w.pos_ko) &&
      (w.head===undefined || typeof w.head==="boolean") && (w.note==null || typeof w.note==="string")) &&
      c.words.filter(w=>w.head).length===1 && grTokens(c.text)===grTokens(c.words.map(w=>w.w).join(" "));
  }) && grTokens(A.chunks.map(c=>c.text).join(" "))===grTokens(text) && (A.loose===true || grOneVerb(A)); // loose: 절 나누기만 확실하지 않은 답
}
// 연결어로 절을 나눠요. "When she left, I cried"처럼 연결어가 앞에 오면 두 번째 주어에서 나눠요.
function grClauses(chunks){
  const clauses=[];
  let clause=[], leading=false;
  for(const c of chunks){
    if(c.role==="CONJ" || (leading && c.role==="S" && clause.some(x=>x.role==="S") && clause.some(x=>x.role==="V"))){
      if(clause.length) clauses.push(clause);
      leading=c===chunks[0] && c.role==="CONJ";
      clause=[];
    }
    if(c.role!=="CONJ") clause.push(c);
  }
  if(clause.length) clauses.push(clause);
  return clauses;
}
function grOneVerb(A){
  return grClauses(A.chunks).every(clause=>{
    const sv=clause.filter(c=>c.role==="S" || c.role==="V");
    const inverted=sv.map(c=>c.role).join("")==="VSV" && sv[0].words.some(w=>w.head && w.pos_ko==="조동사");
    const has=r=>clause.some(c=>c.role===r);
    if((has("O") && (has("IO") || has("DO"))) || (has("IO") && !has("DO"))) return false; // 목적어가 주절 밖(분사구문 안 등)에서 새어 나온 분석
    return ["S","O","DO","IO"].every(r=>clause.filter(c=>c.role===r).length<=1) &&
      (inverted || sv.filter(c=>c.role==="V").length<=1);
  });
}
function grLabels(chunks){
  const labels=chunks.map(c=>({...c,label:GR_ROLES[c.role]}));
  const pairs=grClauses(labels).filter(cl=>cl.some(c=>c.role==="S") && cl.some(c=>c.role==="V"));
  if(pairs.length>1) pairs.forEach((cl,i)=>{
    for(const c of cl) if(c.role==="S" || c.role==="V") c.label+=i+1;
  });
  return labels;
}
/* 화면에 보일 덩어리 글자: 원래 문장에서 쉼표·마침표까지 그대로 가져와요 (AI 답에는 문장부호가 빠져 있어요) */
function grPunct(A,text){
  const an=/[\p{L}\p{N}]/u, cnt=s=>[...String(s)].filter(ch=>an.test(ch)).length;
  if(A.chunks.reduce((n,c)=>n+cnt(c.text),0)!==cnt(text)) return;
  const T=[...text]; let i=0;
  A.chunks.forEach(c=>{ let need=cnt(c.text), st=-1, en=-1;
    while(i<T.length && need>0){ if(an.test(T[i])){ if(st<0) st=i; en=i; need--; } i++; }
    if(st<0) return;
    while(i<T.length && !/\s/.test(T[i]) && !an.test(T[i])){ en=i; i++; } // 바로 붙은 , . ! ? " 등
    c.show=T.slice(st,en+1).join(""); });
}
/* 덩어리 안의 작은 묶음(parts): AI가 준 묶음이 단어 수와 맞을 때만 써요. 안 맞으면 예전처럼 단어를 바로 보여 줘요. */
function grParts(c){
  const P=c.parts, n=c.words.length; if(!Array.isArray(P) || P.length<2 || P.length>=n) return null;
  let at=0; const out=[];
  for(const p of P){ const k=p&&p.n; if(!Number.isInteger(k) || k<1 || at+k>n) return null;
    const ws=c.words.slice(at,at+k), text=ws.map(w=>w.w).join(" ").replace(/ (n't|'\w+)/g,"$1");
    out.push({from:at,n:k,ws,text,ko:typeof p.ko==="string"?p.ko:"",single:k===1,head:ws.some(w=>w.head),
      label:k===1? ws[0].pos_ko : [typeof p.phrase_ko==="string"?p.phrase_ko:"", typeof p.func_ko==="string"?p.func_ko:""].filter(Boolean).join(" · ")||"묶음"}); at+=k; }
  return at===n? out : null;
}
function grDraw(host, A, note){
  // 아래 설명은 개별 단어를 선택했을 때만 보여 줘요.
  const clearNote=()=>{ note.textContent=""; note.hidden=true; };
  clearNote();
  const NS="http://www.w3.org/2000/svg", FF=getComputedStyle(document.body).fontFamily||"sans-serif";
  const S=(n,a,p,t)=>{ const e=document.createElementNS(NS,n); for(const k in a) e.setAttribute(k,a[k]); if(t!=null) e.textContent=t; p.appendChild(e); return e; };
  const cv=document.createElement("canvas").getContext("2d"), mw=(t,f)=>{ cv.font=f+" "+FF; return cv.measureText(String(t)).width; };
  const T=(p,cls,x,y,t,fill)=>{ const e=S("text",{class:cls,x,y,"text-anchor":"middle","dominant-baseline":"central"},p,t); if(fill) e.style.fill=fill; return e; };
  const key=(g,fn)=>{ g.onclick=fn; g.onkeydown=e=>{ if(e.key==="Enter"||e.key===" "){ e.preventDefault(); fn(e); } }; };
  /* 글자를 78%까지 줄여 보고, 그래도 넘치면 다음 줄로. 긴 덩어리는 덩어리 안에서도 줄을 바꿔요. */
  host.textContent=""; const sets=[], GAP=6, SY=178, LH=40, PH=44, PAD=8, LS=24, VG=8, cw0=Math.max(280,host.clientWidth||680), avail=cw0/0.78, TW=avail-44, BW=avail-20-PAD*2;
  const wrapT=(t,f,max)=>{ const out=[]; let cur=""; for(const w of String(t).split(" ")){ const n=cur?cur+" "+w:w; if(cur && mw(n,f)>max){ out.push(cur); cur=w; } else cur=n; } if(cur) out.push(cur); return out; };
  /* 칸들을 max 너비 안에서 여러 줄로 놓아요 */
  const flow=(ws,max)=>{ const lines=[]; let L=[], x=0; ws.forEach((w,idx)=>{ if(L.length && x+w>max){ lines.push({it:L,w:x-6}); L=[]; x=0; } L.push({idx,x,w}); x+=w+6; }); if(L.length) lines.push({it:L,w:x-6});
    const W=Math.max(...lines.map(l=>l.w)); lines.forEach(l=>{ const off=(W-l.w)/2; l.it.forEach(b=>{ b.x+=off; }); }); return {lines,W,n:lines.length}; };
  const bh=(F,h)=>F.n*h+(F.n-1)*VG;
  const plan=C=>{ const tl=C.map(c=>wrapT(c.show||c.text,"600 17px",TW));
    const cw=C.map((c,i)=>Math.max(Math.max(...tl[i].map(t=>mw(t,"600 17px")))+24,mw(c.label,"700 14px")+10,mw(c.ko||"","12px")+10)), tot=cw.reduce((a,b)=>a+b,0)+GAP*(C.length-1);
    const lay=C.map((c,i)=>{ const lws=c.words.map(w=>Math.max(60,mw(w.w,"600 14.5px")+22,mw(w.pos_ko,"12px")+18)), pw=mw(c.phrase_ko,"700 11.5px")+20;
      const parts=grParts(c), pws=parts? parts.map(p=>Math.min(BW,Math.max(64,mw(p.text,"600 14.5px")+22,mw((p.single?"":"＋ ")+p.label,"12px")+18))) : null;
      const F1=flow(parts?pws:lws,BW), F2=parts? parts.map(p=>p.single?null:flow(lws.slice(p.from,p.from+p.n),BW)) : null;
      return {lws,pw,parts,pws,F1,F2,fw:Math.max(F1.W+PAD*2,pw+16,...(F2? F2.filter(Boolean).map(f=>f.W+PAD*2) : [])),up:i%2===0,lines:tl[i]}; });
    const cxs=[]; let xx=0; cw.forEach(w=>{ cxs.push(xx+w/2); xx+=w+GAP; });
    const rowW=Math.max(tot,...lay.map(L=>L.fw)); lay.forEach((L,i)=>{ L.left=Math.max(0,Math.min(cxs[i]-L.fw/2,rowW-L.fw)); });
    return {C,cw,cxs,lay,tot,lo:-10,hi:rowW+10,X:(Math.max(...tl.map(l=>l.length))-1)*LS}; };
  const rows=[]; let cur=[];
  grLabels(A.chunks).forEach(c=>{ const t=plan(cur.concat([c])); if(cur.length && t.tot>avail-20){ rows.push(plan(cur)); cur=[c]; } else cur=cur.concat([c]); });
  if(cur.length) rows.push(plan(cur));
  const sc=Math.min(1, cw0/Math.max(...rows.map(R=>R.hi-R.lo))); // 모든 줄을 같은 비율로 줄여요 (옆으로 밀지 않게)
  rows.forEach(R=>{ const W=R.hi-R.lo, X=R.X, svg=document.createElementNS(NS,"svg"), OP=new Map(), EXT=[], SET=[]; svg.setAttribute("role","img"); svg.setAttribute("aria-label","문장 분석 그림");
    /* 접혀 있을 땐 문장 줄만큼만 자리를 차지해서 줄끼리 바로 이어져요. 펼친 쪽(위·아래)과 펼친 만큼만 늘어나요. */
    const fit=()=>{ let y0=SY-8, y1=SY+82+X; OP.forEach((lv,i)=>{ const e=EXT[i](lv); y0=Math.min(y0,e[0]); y1=Math.max(y1,e[1]); });
      svg.setAttribute("viewBox",`${R.lo} ${y0} ${W} ${y1-y0}`); svg.style.width=(W*sc)+"px"; svg.style.maxWidth="100%"; svg.style.height="auto"; };
    fit(); host.appendChild(svg);
    const deep=S("g",{},svg), front=S("g",{},svg);
    R.C.forEach((c,i)=>{ const k=GR_COL[c.role], bg=`var(--g${k}-b)`, fg=`var(--g${k}-t)`, L=R.lay[i], w=R.cw[i], cx=R.cxs[i], P=L.parts, F1=L.F1, up=L.up;
      const RH=P?PH:LH, H1=bh(F1,RH), lT=up?106-H1:306+X, e0=up?SY-2:SY+76+X, l0=up?lT+H1:lT, mid=(e0+l0)/2;
      const bw=F1.W+PAD*2, bx=L.left+(L.fw-bw)/2, bcx=bx+bw/2, dy=up?10:-10;
      const g=S("g",{class:"gzbr"},deep), band=S("g",{class:"gzband"},g), under=S("g",{},g);
      S("rect",{x:bx,y:lT-PAD,width:bw,height:H1+PAD*2,rx:14,fill:bg,"fill-opacity":.45,stroke:fg,"stroke-opacity":.35,"stroke-width":1,"stroke-dasharray":"3 4"},band);
      const pos=[]; F1.lines.forEach((ln,r)=>ln.it.forEach(b=>{ pos[b.idx]={x:bx+PAD+b.x,y:lT+r*(RH+VG),w:b.w}; }));
      const link=(par,cls,x0,y0,x1,y1,hd)=>{ const m=(y0+y1)/2; S("path",{class:cls,pathLength:1,d:`M${x0} ${y0} C${x0} ${m} ${x1} ${m} ${x1} ${y1}`,fill:"none",stroke:fg,"stroke-width":hd?2:1.25,"stroke-opacity":hd?.9:.5,"stroke-linecap":"round"},par); };
      if(F1.n>1) link(under,"gzln",cx,e0,bcx,up?lT+H1+PAD:lT-PAD,true); // 여러 줄이면 묶음 띠까지만 한 줄로 이어요
      const say=wd=>ev=>{ if(ev) ev.stopPropagation(); note.hidden=false; note.textContent=`${wd.w}${wd.ko?" ("+wd.ko+")":""} — ${wd.pos_ko}${wd.head?" · 핵심 단어":""}${wd.note?": "+wd.note:""}`; };
      const leafAt=(par,cls,x,y,lw,wd,j)=>{ const leaf=S("g",{class:cls,tabindex:0,role:"button"},par); leaf.style.setProperty("--d",(140+Math.min(j,8)*70)+"ms"); leaf.style.setProperty("--dy",dy+"px");
        S("rect",{x,y,width:lw,height:LH,rx:10,fill:wd.head?bg:"var(--surface)",stroke:fg,"stroke-opacity":wd.head?.9:.3,"stroke-width":wd.head?1.5:1},leaf);
        T(leaf,"gzlw",x+lw/2,y+13,wd.w,wd.head?fg:null); T(leaf,"gzlp",x+lw/2,y+29,wd.pos_ko,wd.head?fg:null); key(leaf,say(wd)); return leaf; };
      const subs=[]; let cur2=null;
      const closeSubs=()=>{ subs.forEach(s=>{ s.g2.classList.remove("open"); s.lb.textContent="＋ "+s.label; }); cur2=null; };
      if(!P) c.words.forEach((wd,j)=>{ const p=pos[j]; if(F1.n===1) link(under,"gzln",cx,e0,p.x+p.w/2,l0,wd.head); leafAt(g,"gzleaf",p.x,p.y,p.w,wd,j); });
      else P.forEach((pt,j)=>{ /* 두 단계: 먼저 작은 묶음, 묶음을 누르면 그 안의 단어 (한 번에 한 묶음만) */
          const p=pos[j], pc=p.x+p.w/2;
          if(F1.n===1) link(under,"gzln",cx,e0,pc,l0,pt.head);
          let sub=null;
          if(!pt.single){ const g2=S("g",{class:"gzbr2"},under), F2=L.F2[j], H2=bh(F2,LH), T2=up?lT-56-H2:lT+H1+58;
            const x2=Math.max(L.left+PAD,Math.min(pc-F2.W/2,L.left+L.fw-PAD-F2.W)), from=up?p.y:p.y+PH, to=up?T2+H2:T2;
            if(F2.n>1){ S("rect",{class:"gzband2",x:x2-PAD,y:T2-PAD,width:F2.W+PAD*2,height:H2+PAD*2,rx:14,fill:bg,"fill-opacity":.3,stroke:fg,"stroke-opacity":.3,"stroke-width":1,"stroke-dasharray":"3 4"},g2);
              link(g2,"gzln2",pc,from,x2+F2.W/2,up?T2+H2+PAD:T2-PAD,true); }
            F2.lines.forEach((ln,r)=>ln.it.forEach(b=>{ const wd=pt.ws[b.idx], lx=x2+b.x;
              if(F2.n===1) link(g2,"gzln2",pc,from,lx+b.w/2,to,wd.head);
              leafAt(g2,"gzleaf2",lx,T2+r*(LH+VG),b.w,wd,b.idx); }));
            sub={g2,label:pt.label,ext:up?T2-PAD-6:T2+H2+PAD+6}; subs.push(sub); }
          const box=S("g",{class:"gzleaf gzpart",tabindex:0,role:"button"},g); box.style.setProperty("--d",(140+j*70)+"ms"); box.style.setProperty("--dy",dy+"px");
          S("rect",{x:p.x,y:p.y,width:p.w,height:PH,rx:10,fill:pt.head?bg:"var(--surface)",stroke:fg,"stroke-opacity":pt.single?.3:.8,"stroke-width":pt.single?1:1.5},box);
          let tx=pt.text; if(mw(tx,"600 14.5px")>p.w-16){ while(tx.length>4 && mw(tx+"…","600 14.5px")>p.w-16) tx=tx.slice(0,-1); tx+="…"; }
          T(box,"gzlw",pc,p.y+15,tx,pt.head?fg:null); const lb=T(box,"gzlp",pc,p.y+32,(pt.single?"":"＋ ")+pt.label,pt.head?fg:null);
          if(pt.single) key(box,say(pt.ws[0]));
          else{ sub.lb=lb; key(box,ev=>{ if(ev) ev.stopPropagation(); const o=cur2!==sub; closeSubs(); if(o){ sub.g2.classList.add("open"); lb.textContent="－ "+pt.label; cur2=sub; }
            if(OP.has(i)){ OP.set(i,cur2?2:1); fit(); } clearNote(); }); } });
      EXT[i]=lv=>[up?(lv===2&&cur2?cur2.ext:lT-34):SY-8, up?SY+82+X:(lv===2&&cur2?cur2.ext:lT+H1+40)];
      const py=up?lT-PAD-13:lT+H1+PAD+13; /* 구 이름표는 띠 바깥에 둬서 칸과 안 겹치게 */
      S("rect",{x:bcx-L.pw/2,y:py-10,width:L.pw,height:20,rx:10,fill:"var(--surface)",stroke:fg,"stroke-opacity":.5,"stroke-width":1},band); T(band,"gzpl",bcx,py,c.phrase_ko,fg);
      const p=S("g",{class:"gzph",tabindex:0,role:"button"},front);
      S("rect",{x:cx-w/2,y:SY,width:w,height:76+X,fill:"transparent"},p); // 이름·뜻을 눌러도 펼쳐지게
      S("rect",{class:"gzhl",x:cx-w/2,y:SY,width:w,height:34+X,rx:8,fill:bg,stroke:fg,"stroke-width":1.5,"stroke-opacity":0},p);
      L.lines.forEach((t,q)=>T(p,"gzsent",cx,SY+17+X/2+(q-(L.lines.length-1)/2)*LS,t,fg)); T(p,"gzrk",cx,SY+48+X,c.label,fg); if(c.ko) T(p,"gzko",cx,SY+66+X,c.ko);
      const set=o=>{ if(o) R.lay.forEach((M,j)=>{ if(j!==i && OP.has(j) && M.up===up && M.left<L.left+L.fw+12 && L.left<M.left+M.fw+12) SET[j](false); }); // 같은 쪽에서 겹치는 건 닫아요
        clearNote();
        g.classList.toggle("open",o); p.classList.toggle("on",o);
        if(o) OP.set(i,1); else{ OP.delete(i); closeSubs(); }
        fit(); }; sets.push(set); SET[i]=set;
      key(p,()=>set(!g.classList.contains("open"))); }); });
  return sets;
}
// 학생별로 최근 분석을 기기에만 보관해요. 저장 공간이 부족해도 현재 페이지에서는 재사용해요.
let grCache;
/* 분석 API와 검증기는 요청 한 건에 문장 하나만 처리한다. */
function grSentences(raw){
  const out=[];
  for(const paragraph of raw.trim().split(/\n\s*\n|\r?\n(?=\s*["“(]?[A-Z])/)){
    const s=paragraph.replace(/\s+/g," ").trim();
    if(!s) continue;
    let from=0;
    for(const m of s.matchAll(/[.!?]+["'”’)\]]*(?=\s|$)/g)){
      const end=m.index+m[0].length, left=s.slice(from,end).trim(), rest=s.slice(end).trimStart();
      if(!rest)break;
      if(m[0]==="."){
        if(/\b(?:Mr|Mrs|Ms|Dr|Prof|Rev|Sr|Jr|St|Mt|No|Fig|vs|e\.g|i\.e)\.$/i.test(left))continue;
        if(/(?:^|\s)[A-Z]\.$/.test(left)&&/^[A-Z]/.test(rest))continue;
        if(/\b(?:[A-Za-z]\.){2,}$/.test(left)&&!/^(?:I|It|She|He|We|You|They|The|This|That|There|Then|But|However|When|What|How|Why|Do|Is|Are)\b/.test(rest))continue;
      }
      if((/["”’]$/.test(left)||m[0].startsWith("..."))&&/^[a-z]/.test(rest))continue;
      if(grTokens(left)){out.push(left);from=end;}
    }
    const tail=s.slice(from).trim();if(tail)out.push(tail);
  }
  return out;
}
// 종속접속사는 뒤 절에 남겨야 조건·시간이 해석에도 반영된다. 임의의 단어에서 자르지 않는다.
function grClausePair(text){
  const fits=t=>t.length<=300 && grTokens(t).split(" ").length>=2;
  const pairs=[];
  for(const m of text.matchAll(/\s+(?=(?:even though|as soon as|unless|whenever|whereas|although|because|while|until|when|before|after|since|if|but|and|or)\s+)/gi)){
    const a=text.slice(0,m.index), b=text.slice(m.index).trimStart();
    if(!fits(a)||!fits(b)||grTokens(b).split(" ").length<3)continue;
    if(/^(?:and|or|but|after|before|since)\s/i.test(b)&&!/^\w+\s+(?:i|you|he|she|it|we|they|there|this|that|the|a|an|my|your|his|her|our|their)\b/i.test(b))continue;
    pairs.push({a,b,weight:Math.abs(a.length-b.length)+(/^(and|or|but)\b/i.test(b)?text.length:0)});
  }
  if(!pairs.length)return null;
  const {a,b}=pairs.sort((x,y)=>x.weight-y.weight)[0];
  return [a,b];
}
// 목적어가 없는 연결동사 문장에서 형용사를 보충하는 to부정사를 목적격 보어로 표시하지 않는다.
// 원문과 저장된 응답은 그대로 두고, 분석 그림의 상위 묶음만 정리한다.
function grDisplayChunks(chunks){
  const join=new Set();
  for(const clause of grClauses(chunks)){
    if(clause.some(c=>["O","IO","DO"].includes(c.role)))continue;
    for(let i=1;i<clause.length;i++){
      const adj=clause[i-1],inf=clause[i];
      if(adj.role!=="C"||inf.role!=="OC"||!adj.words.some(w=>w.head&&w.pos_ko==="형용사"))continue;
      if(inf.words[0]?.w.toLowerCase()!=="to"||!inf.words.slice(1).some(w=>w.pos_ko==="동사"))continue;
      if(!clause.slice(0,i-1).some(c=>c.role==="V"&&c.words.some(w=>/^(?:am|is|are|was|were|be|been|being|'m|'s|'re|feel|feels|felt|seem|seems|seemed|appear|appears|appeared|become|becomes|became|look|looks|looked|remain|remains|remained)$/i.test(w.w))))continue;
      join.add(inf);
    }
  }
  const out=[];
  for(const c of chunks){
    if(!join.has(c)){out.push({...c});continue;}
    const adj=out[out.length-1];
    adj.parts=[
      {n:adj.words.length,phrase_ko:adj.phrase_ko,func_ko:"보어",ko:adj.ko},
      {n:c.words.length,phrase_ko:"to부정사구",func_ko:"형용사 보충",ko:c.ko}
    ];
    adj.text+=" "+c.text;
    adj.phrase_ko="형용사구";
    adj.words=adj.words.concat(c.words.map((w,i)=>({...w,head:false,
      pos_ko:i===0?"부정사 표지":w.pos_ko,
      note:i===0?"형용사의 내용을 보충하는 to부정사를 이끌어요.":w.note})));
    adj.ko=[adj.ko,c.ko].filter(Boolean).join(" · ");
  }
  return out;
}
// 두 문법 화면에서 같은 원인에는 같은 안내를 보여 줘요.
function grErrorMessage(code,seconds){
  switch(code){
    case "parse_rate_limit": case "http 429":
      if(Number.isInteger(seconds)&&seconds>0&&seconds<=86400){
        const wait=seconds<60?seconds+"초":Math.ceil(seconds/60)+"분";
        return "AI 분석 요청 한도에 도달했어요. "+wait+" 후에 다시 시도해 주세요.";
      }
      return "AI 분석 요청 한도에 도달했어요. 잠시 후 다시 시도해 주세요.";
    case "parse_daily_limit": return "오늘 밴드업 전체의 문법 분석 한도를 다 썼어요. 내일 다시 시도해 주세요.";
    case "daily_limit": return "오늘 사용할 수 있는 문법 분석 횟수를 다 썼어요. 내일 다시 시도해 주세요.";
    case "invalid_analysis": return "AI가 원문에 맞는 분석 결과를 완성하지 못했어요. 다시 시도하거나 문장을 나눠 보세요.";
    case "parse_too_large": return "한 번에 분석하기엔 문장이 길어요. 짧게 나눠서 시도해 주세요.";
    case "too_long_text": return "한 문장이 300자를 넘어요. 문장을 더 짧게 나눠 주세요.";
    case "bad_text": case "no_text": return "분석할 영어 문장을 입력해 주세요.";
    case "busy": return "문법 분석을 마치지 못했어요. 잠시 후 다시 시도해 주세요.";
    case "failed": case "parse_unavailable": case "server_not_ready": case "not_found":
    case "http 404": case "http 500": case "http 502": case "http 503": case "http 504":
      return "문법 분석 서버에 연결할 수 없어요. 잠시 후 다시 시도해 주세요.";
    default: return aiErrMsg(new Error(code));
  }
}
const grBatch={text:"",rows:[],job:null,paint:null};
// 공통 화면은 한 번에 한 문장만 보내고 분당 한도에 막힌 문장에서 한 번만 재개해요.
async function grSequentialRequest(send,job,active,report){
  const pause=async seconds=>{
    const until=Date.now()+seconds*1000;
    while(active()&&Date.now()<until){
      const left=until-Date.now();
      report("AI 요청 한도에 도달했어요. "+Math.ceil(left/1000)+"초 후 이 문장부터 이어서 분석해요.");
      await new Promise(ok=>setTimeout(ok,Math.min(1000,left)));
    }
  };
  if(job.sent)await new Promise(ok=>setTimeout(ok,700));
  for(let attempt=0;attempt<2;attempt++){
    if(!active())throw new Error("cancelled");
    job.sent=true;
    report("분석하는 중…");
    try{return await send();}
    catch(e){
      if(attempt||!["parse_rate_limit","http 429"].includes(e?.message))throw e;
      const delay=Number.isInteger(e.retryAfter)&&e.retryAfter>0?e.retryAfter:60;
      if(delay>60)throw e;
      await pause(delay);
    }
  }
}
function renderSentenceParser(app){
  const state=grBatch, key="bandup-parse-"+slug+"-v5";
  const shared=window.BANDUP_START===true;
  if(!grCache){const old=store.get(key,[]);grCache=Array.isArray(old)?old:[];}
  const cached=t=>grCache.find(item=>item?.text===t&&grValid(item.A,t))?.A;
  const read=async t=>{
    const hit=cached(t);
    if(hit)return hit;
    const send=()=>aiPost("parse",JSON.stringify({s:slug,text:t}),"application/json",aiBase()||aiRemote());
    const job=state.job;
    const A=aiMock()?GR_SAMPLE:shared?await grSequentialRequest(send,job,
      ()=>state.job===job&&box.isConnected,
      msg=>{job.msg=job.prefix+msg;status.textContent=job.msg;status.hidden=false;}):await send();
    if(!grValid(A,t)) throw new Error("invalid_analysis");
    if(!aiMock()){
      grCache=[{text:t,A},...grCache.filter(o=>o?.text!==t)].slice(0,100);
      try{localStorage.setItem(key,JSON.stringify(grCache));}catch(_){}
    }
    return A;
  };
  const box=el("section","sec gpz");box.append(secHead("문법 분석기","문장성분 · 품사"));
  const ta=el("textarea","gpzin");ta.placeholder="영어 문장을 입력하세요. 여러 문장도 한 번에 넣을 수 있어요.";
  ta.setAttribute("aria-label","분석할 영어 문장");ta.rows=3;ta.value=state.text;
  const button=(label,fn,primary=false)=>{
    const b=el("button","btn"+(primary?" primary":""),label);b.type="button";b.onclick=fn;return b;
  };
  const controls=el("div","gpzrow"),goB=button("분석하기",()=>start(),true);
  const stopB=button("중지",()=>{
    if(!state.job)return;
    for(const r of state.rows)if(!r.fix&&!r.error&&!(r.pair||[r]).every(p=>p.A))r.started=false;
    state.job=null;paint();
  });
  const status=el("p","small muted"), results=el("div","gpzresults");
  status.setAttribute("role","status");controls.append(goB);box.append(ta,controls,status,results);app.append(box);
  if(shared)controls.append(stopB);
  const fit=()=>{ta.style.height="auto";ta.style.height=Math.min(230,Math.max(102,ta.scrollHeight+3))+"px";};
  fit();
  function diagram(host,t,A){
    const display={...A,chunks:grDisplayChunks(A.chunks)};
    grPunct(display,t);
    const wrap=el("div","gpzscroll"),note=el("p","muted small gpznote","");
    host.append(el("p","muted small",A.ko),wrap,note);grDraw(wrap,display,note);
  }
  const norm=t=>String(t).toLowerCase().replace(/[^a-z0-9]+/g," ").trim();
  let finished=new WeakMap();
  function paint(){
    if(!box.isConnected)return;
    const rows=state.rows, job=state.job;
    goB.disabled=!!job;
    stopB.hidden=!job;
    status.textContent=job?.msg||"";
    status.hidden=!status.textContent;
    if(!rows.length)results.replaceChildren();
    if(!rows.length&&!ta.value.trim())diagram(results,"The young teacher gave her students a difficult test yesterday.",GR_SAMPLE);
    rows.forEach((r,i)=>{
      const done=!r.fix&&(r.pair||[r]).every(piece=>piece.A);
      let panel=done&&finished.get(r);
      if(panel)return;
      panel=el("div","gpzitem");
      const previous=results.children[i];
      if(previous)previous.replaceWith(panel);else results.append(panel);
      if(done)finished.set(r,panel);
      if(rows.length>1){
        panel.style.cssText="min-width:0;overflow-wrap:anywhere;padding:14px 0 4px;border-top:1px solid var(--line)";
        panel.append(el("b","small","문장 "+(i+1)),el("p",null,r.text));
      }
      if(r.pair)panel.append(el("b","small muted","절별 분석"));
      if(r.fix){
        const f=r.fix, fx=el("div","gpzfix"),actions=el("div","gpzrow");
        const yes=button("고쳐서 분석하기",()=>{
          r.text=f.corrected.trim();r.skip=true;r.fix=null;r.A=null;
          ta.value=state.text=rows.map(o=>o.text).join(" ");fit();start([r]);
        },true);
        yes.disabled=!!job;
        const no=button("그대로 분석하기",()=>{r.fix=null;touchDay();paint();});
        actions.append(yes,no);
        fx.append(el("b",null,"문법이 틀린 곳이 있어요. 고쳐서 분석할까요?"),el("p","small",typeof f.why==="string"?f.why:""),el("p","gpzto",f.corrected.trim()),actions);
        panel.append(fx);return;
      }
      for(const piece of r.pair||[r]){
        if(piece.A)diagram(panel,piece.text,piece.A);
        else if(piece.error){
          if(r.pair)panel.append(el("p",null,piece.text));
          const err=el("p","small gpzerr",grErrorMessage(piece.error,piece.retryAfter));err.setAttribute("role","alert");panel.append(err);
        }
      }
      if(!job&&(r.pair||[r]).some(o=>o.error&&!["daily_limit","parse_daily_limit","full","not_student","too_long_text","bad_text","need_login"].includes(o.error))){
        const actions=el("div","gpzrow");actions.append(button("다시 분석하기",()=>start([r])));panel.append(actions);
      }
    });
    if(rows.length)while(results.children.length>rows.length)results.lastElementChild.remove();
    const pending=rows.filter(r=>!r.started);
    if(!job&&pending.length){
      const more=el("div","gpzrow");
      const next=shared?pending:pending.slice(0,3);
      more.append(button("다음 "+next.length+"문장 분석하기",()=>start(next),true));results.append(more);
    }
  }
  state.paint=paint;
  const clear=()=>{state.text=ta.value;state.rows=[];state.job=null;fit();paint();};
  async function start(retry){
    if(state.job)return;
    if(!retry){
      state.text=ta.value;
      const texts=grSentences(ta.value);
      if(!texts.length){status.hidden=false;status.textContent="문장을 먼저 넣어 주세요.";ta.focus();return;}
      state.rows=texts.map(text=>({text}));
    }
    const queue=retry||(shared?state.rows:state.rows.slice(0,3)), job={msg:"",prefix:"",sent:false};state.job=job;
    const active=()=>state.job===job&&box.isConnected;
    const fallback=e=>["invalid_analysis","parse_too_large"].includes(e?.message);
    const stop=e=>["daily_limit","parse_daily_limit","not_student","full","need_login","server_not_ready",
      "parse_rate_limit","parse_unavailable","busy","failed","http 429","http 500","http 502","http 503","http 504"].includes(e?.message);
    try{
      for(const r of queue){
        if(!active())return;
        const prefix=state.rows.length>1?(state.rows.indexOf(r)+1)+" / "+state.rows.length+" · ":"";
        job.prefix=prefix;
        r.started=true;r.error="";
        job.msg=prefix+"분석하는 중…";state.paint();
        if(!/[a-z]/i.test(r.text)){r.error="bad_text";continue;}
        const pair=grClausePair(r.text);
        if(!r.pair&&!cached(r.text)&&pair&&r.text.length>300)r.pair=pair.map(text=>({text}));
        if(!r.pair){
          if(r.text.length>300){r.error="too_long_text";continue;}
          try{
            const A=await read(r.text);if(!active())return;
            r.A=A;
            const f=A.fix;
            if(!r.skip&&typeof f?.corrected==="string"&&f.corrected.trim()&&f.corrected.trim().length<=300&&norm(f.corrected)!==norm(r.text))r.fix=f;
            else touchDay();
            continue;
          }catch(e){
            if(!active())return;
            if(!pair||!fallback(e)){r.error=e.message||"failed";r.retryAfter=e.retryAfter;if(stop(e))break;continue;}
            r.pair=pair.map(text=>({text}));
          }
        }
        // 각 절은 원문의 연속된 구간이다. 절 일부를 독립 문장으로 고치지 않는다.
        for(const piece of r.pair){
          if(!active())return;
          if(piece.A)continue;
          piece.error="";job.msg=prefix+"절별로 분석하는 중…";state.paint();
          try{
            const A=await read(piece.text);if(!active())return;
            piece.A=A;touchDay();
          }catch(e){
            if(!active())return;
            piece.error=e.message||"failed";piece.retryAfter=e.retryAfter;
            if(stop(e))return;
          }
        }
      }
    }finally{if(active()){state.job=null;state.paint();}}
  }
  ta.oninput=clear;
  ta.onkeydown=e=>{if(e.key==="Enter"&&!e.shiftKey&&!e.isComposing){e.preventDefault();start();}};
  let resize, width=box.clientWidth;
  const redraw=()=>{
    if(!box.isConnected){removeEventListener("resize",redraw);return;}
    if(box.clientWidth===width)return;
    clearTimeout(resize);resize=setTimeout(()=>{
      if(!box.isConnected||box.clientWidth===width)return;
      width=box.clientWidth;finished=new WeakMap();fit();paint();
    },180);
  };
  addEventListener("resize",redraw);paint();
}

function renderParser(app){
  if(!D.gparse){ go("home"); return; }
  if(window.BANDUP_START===true||window.BANDUP_SENTENCES===true){ renderSentenceParser(app); return; }
  const box=el("section","sec gpz"); box.append(secHead("문법 분석기","문장성분 · 품사"));
  const ta=el("textarea","gpzin"); ta.placeholder="The young teacher gave her students a difficult test yesterday."; ta.value=GMR.text; ta.rows=2;
  const row=el("div","gpzrow"), goB=el("button","btn primary","분석하기"); goB.type="button"; row.append(goB);
  const msg=el("p","small "+(GMR.err?"gpzerr":"muted"),GMR.msg||"");
  const ko=el("p","muted small"), wrap=el("div","gpzscroll"), note=el("p","muted small gpznote","");
  const fx=el("div","gpzfix"); fx.hidden=true;
  box.append(ta,row,msg,fx,ko,wrap,note); app.append(box);
  const norm=t=>String(t).toLowerCase().replace(/[^a-z0-9]+/g," ").trim();
  let shown=null; const show=A=>{ shown=A; ko.textContent=A.ko||""; grDraw(wrap,A,note); };
  let rz=0; const onRz=()=>{ if(!document.body.contains(wrap)){ removeEventListener("resize",onRz); return; } clearTimeout(rz); rz=setTimeout(()=>{ if(shown) show(shown); },200); }; addEventListener("resize",onRz);
  if(GMR.A) show(GMR.A);
  else if(!GMR.text.trim()) show(GR_SAMPLE);
  const say=(t,err)=>{ GMR.msg=t; GMR.err=!!err; msg.textContent=t; msg.className="small "+(err?"gpzerr":"muted"); };
  const clearResult=()=>{ GMR.A=shown=null; fx.hidden=true; note.hidden=true; ko.textContent=wrap.textContent=note.textContent=""; };
  ta.oninput=()=>{ GMR.text=ta.value; clearResult(); say(""); if(!ta.value.trim()) show(GR_SAMPLE); };
  const inputText=()=>GMR.text.replace(/\s+/g," ").trim();
  const run=async skipFix=>{ GMR.text=ta.value; const t=inputText();
    if(GMR.busy) return;
    clearResult();
    if(!t){ say("문장을 먼저 넣어 주세요.",true); ta.focus(); return; }
    if(t.length>300){ say("문장이 너무 길어요. 한 문장만 넣어 주세요 (300자까지).",true); return; }
    GMR.busy=true; goB.disabled=true; say("분석하는 중…");
    try{
      const key="bandup-parse-"+slug+"-v5", mock=aiMock();
      if(!grCache){
        const saved=store.get(key,[]);
        grCache=Array.isArray(saved)?saved:[];
      }
      const cached=!mock && grCache.find(item=>item?.text===t && grValid(item.A,t));
      const A=mock?GR_SAMPLE:cached?cached.A:await aiPost("parse",JSON.stringify({s:slug,text:t}),"application/json",aiBase()||aiRemote());
      if(inputText()!==t) return;
      if(!grValid(A,t)){ say(grErrorMessage("invalid_analysis"),true); return; }
      if(!mock && !cached){
        grCache.unshift({text:t,A});
        grCache.length=Math.min(grCache.length,100);
        try{ localStorage.setItem(key,JSON.stringify(grCache)); }catch(_){}
      }
      grPunct(A,t);
      const f=A.fix;
      if(skipFix!==true && f && typeof f.corrected==="string" && f.corrected.trim() && f.corrected.trim().length<=300 && norm(f.corrected)!==norm(t)){ // 틀린 문장이면 먼저 물어봐요
        say(""); fx.textContent=""; const yes=el("button","btn primary","고쳐서 분석하기"), no=el("button","btn","그대로 분석하기"), r2=el("div","gpzrow"); yes.type=no.type="button"; r2.append(yes,no);
        fx.append(el("b",null,"문법이 틀린 곳이 있어요. 고쳐서 분석할까요?"), el("p","small",typeof f.why==="string"? f.why:""), el("p","gpzto",f.corrected.trim()), r2); fx.hidden=false;
        yes.onclick=()=>{ ta.value=GMR.text=f.corrected.trim(); run(true); }; no.onclick=()=>{ fx.hidden=true; GMR.A=A; show(A); };
        return; }
      GMR.A=A; show(A); say(""); touchDay();
    }catch(e){ if(inputText()!==t) return; say(grErrorMessage(e?.message,e?.retryAfter),true); }
    finally{ GMR.busy=false; goB.disabled=false; } };
  goB.onclick=()=>run(); ta.onkeydown=e=>{ if(e.key==="Enter"&&!e.shiftKey){ e.preventDefault(); run(); } };
}
let BR=null;
function renderBarista(app){
  const B=D.barista; if(!B){ go("home"); return; } if(!BR) BR={i:0};
  const P=B.parts, N=P.length, i=Math.max(0,Math.min(N-1,BR.i)), p=P[i], last=i===N-1;
  const back=el("button","back","‹ 홈"); back.type="button"; back.onclick=()=>go("home"); app.append(back);
  const hd=el("div"); hd.style.cssText="display:flex;justify-content:space-between;align-items:baseline;margin:6px 2px 10px"; hd.append(el("b",null,"☕ "+(B.title||"바리스타 영어")), el("span","muted small",`${i+1} / ${N}`)); app.append(hd);
  const pr=el("div"); pr.style.cssText="display:flex;gap:4px;margin:0 2px 12px"; for(let k=0;k<N;k++){ const d=el("i"); d.style.cssText="flex:1;height:3px;border-radius:2px;background:"+(k<=i? "currentColor":"rgba(128,128,128,.25)"); pr.append(d); } app.append(pr);
  const wrap=el("div"); wrap.style.cssText="position:relative;margin:0 auto;width:100%;max-width:min(420px,calc((100vh - 345px)*720/1166));aspect-ratio:720/1166;border-radius:20px;overflow:hidden;background:#fdf6e9;box-shadow:0 10px 30px -14px rgba(0,0,0,.35);cursor:pointer;-webkit-tap-highlight-color:transparent";
  const v=document.createElement("video"); v.src=B.base+p.f; v.poster=B.base+p.f.replace(/\.mp4$/,".jpg"); v.playsInline=true; v.setAttribute("playsinline",""); v.preload="auto"; v.style.cssText="width:100%;height:100%;object-fit:cover;display:block";
  const hint=el("div",null, last? "끝! 탭하면 완료돼요" : "탭하면 다음 문장 ›"); hint.style.cssText="position:absolute;left:50%;bottom:14px;transform:translateX(-50%);padding:8px 16px;border-radius:999px;background:rgba(20,20,20,.78);color:#fff;font-size:13px;font-weight:600;white-space:nowrap;opacity:0;transition:opacity .25s;pointer-events:none";
  wrap.append(v,hint); app.append(wrap);
  const done=()=>{ store.set(`bandup-barista-${slug}`,{d:today()}); touchDay(); BR=null; toast("오늘의 바리스타 연습 완료! ☕",true); go("home"); };
  const next=()=>{ if(last){ done(); return; } BR.i=i+1; render(); window.scrollTo(0,0); };
  wrap.onclick=next;
  v.onended=()=>{ hint.style.opacity="1"; };
  const pl=v.play(); if(pl && pl.catch) pl.catch(()=>{ hint.textContent="▶ 탭해서 재생"; hint.style.opacity="1"; wrap.onclick=()=>{ hint.style.opacity="0"; hint.textContent= last? "끝! 탭하면 완료돼요" : "탭하면 다음 문장 ›"; v.play(); wrap.onclick=next; }; });
  if(!last){ const pre=document.createElement("link"); pre.rel="preload"; pre.as="video"; pre.href=B.base+P[i+1].f; app.append(pre); }
  const row=el("div"); row.style.cssText="display:flex;gap:8px;margin:14px auto 0;max-width:420px";
  const mk=(t,fn,dis)=>{ const b=el("button","btn",t); b.type="button"; b.style.flex="1"; b.disabled=!!dis; b.onclick=fn; return b; };
  row.append(mk("‹ 이전",()=>{ BR.i=i-1; render(); },i===0), mk("↻ 다시 듣기",()=>{ hint.style.opacity="0"; v.currentTime=0; v.play(); }), mk(last? "완료 ✓":"다음 ›",next));
  app.append(row);
  if(p.en){ const t=el("p",null,p.en); t.style.cssText="margin:14px auto 0;max-width:420px;font-size:15px;line-height:1.5;text-align:center"; app.append(t); if(p.ko){ const k=el("p","muted small",p.ko); k.style.cssText="margin:4px auto 0;max-width:420px;text-align:center"; app.append(k); } }
}
function renderHome(app){
  statFlush(false);
  installBar(app);
  const DQ=dailyLeft(); const due= DQ? DQ.length : dueCards().length;
  const doneToday= DQ? (dailyIds().length-DQ.length) : Object.values(srs).filter(x=>x&&x.last===today()).length;
  const goalDone = DQ? (DQ.length===0) : doneToday>=DAILY;
  if(D.demo){ const bn=el("div","demobn"); bn.append(el("b",null,"체험용 앱이에요"), el("p",null,"실제 수업을 들으면, 수업에서 내가 틀린 문장으로 이런 큐카드가 매번 만들어져요. 큐카드·모의고사·예상 기출을 마음껏 써 보세요."));
    const k=el("a","demok","카톡으로 수업 상담하기 ›"); k.href="https://open.kakao.com/o/s6FxwzEi"; k.target="_blank"; k.rel="noopener"; bn.append(k); app.append(bn); }
  const h1=el("h1","h-title"); if(D.name) h1.append(document.createTextNode(`${D.name}님,`), el("br"));
  if(!D.cards.length || (due && !goalDone)){ h1.append(document.createTextNode("오늘도 화이팅!")); }
  else h1.append(document.createTextNode("꾸준함이 실력이 돼요. 오늘도 완료! 👏"));
  app.append(h1);
  if((D.pubAsk || studentToken) && PROFILE && PROFILE.goal){ const g=PROFILE.goal, dd=g.x? dday(g.x) : null, T=[dd!=null && dd>=0 && (dd? "시험 D-"+dd : "오늘 시험이에요"), goalTxt(g) && "목표 "+goalTxt(g)].filter(Boolean); if(T.length) app.append(el("p","goalline",T.join(" · "))); }
  noticeBox(app);
  app.append(quoteBox()); startIdiomTimer();
  studyGuide(app);
  const podBlock=()=>{ const P=podSel(); const TP=todayPod(); const pr=TP? listRow(LIC.pod,"오늘의 팟캐스트",`${String(TP.link.src||"6 Minute English").replace(/^BBC /,"")} · ${TP.link.date} · ${TP.link.title}`,null,TP.link.url) : listRow(LIC.pod,"오늘의 팟캐스트",P.name,null,podUrl(P)); pr.classList.add("podrow"); const pw=el("div","podwrap"); const cb= (D.podAuto && TP)? el("button","podchg","✓ 다 들었어요") : el("button","podchg","바꾸기"); cb.type="button"; cb.onclick= (D.podAuto && TP)? (e=>{ e.preventDefault(); e.stopPropagation(); podDone(TP); render(); }) : (()=>go("podpick")); pw.append(pr,cb); return pw; };
  if(D.homePod){ const sp=el("section","sec"); sp.append(secHead("오늘의 팟캐스트")); const bx=el("div","box list2"); bx.append(podBlock()); sp.append(bx); app.append(sp); }
  if(D.homeMock){ const sm=el("section","sec"); sm.append(secHead("오늘의 모의고사"));
    const md=store.get(`bandup-mockday-${slug}`,{}); const nm= md.d===today()? (md.n||0) : 0;
    const b=el("button","btn primary", D.pub? pubHomeLabel() : nm? "✓ 오늘 완료 · 한 번 더" : "모의고사 시작하기  ›"); b.type="button"; b.onclick=()=>{ MT=null; go("mock"); };
    sm.append(b);
    if(D.sendRec){ const n=newComments(); if(n){ const c=el("button","btn","💬 선생님 코멘트가 도착했어요 ("+n+")"); c.type="button"; c.style.marginTop="8px"; c.onclick=()=>{ MT=null; const seen=store.get(recSeenKey(),""); const nw=(MYREC||[]).filter(m=>m.review&&hasFb(m.review)&&String(m.review.at)>seen).sort((a,b)=>String(b.review.at).localeCompare(String(a.review.at)))[0]; MH_OPEN=nw? nw.m : null; go("mock"); }; sm.append(c); } else if(!MYREC) loadMyRec().then(()=>{ if(newComments() && view.tab==="home") render(); }); }
    app.append(sm); }
  if(D.barista){ const sb=el("section","sec"); const bd=store.get(`bandup-barista-${slug}`,{}); const dn= bd.d===today(); sb.append(secHead("바리스타 영어", D.barista.title||""));
    const b=el("button","btn primary", dn? "✓ 오늘 완료 · 한 번 더" : "☕ 오늘의 연습 시작하기  ›"); b.type="button"; b.onclick=()=>{ BR={i:0}; go("barista"); }; sb.append(b); app.append(sb); }
  // 오늘의 복습
  if(!D.homePod && !D.noteCards && !D.homeMock){
  const s1=el("section","sec"); s1.append(secHead("오늘의 복습"));
  const rv=el("div","box rv"); const n=el("div","rv-n"); n.append(document.createTextNode(String(Math.min(doneToday,DAILY))), el("small",null,` / ${DAILY}`));
  rv.append(n, el("div","rv-l","오늘 목표"));
  const bar=el("div","bar"); const bi=el("i"); bi.style.width=Math.min(100,doneToday/DAILY*100)+"%"; bar.append(bi); rv.append(bar);
  if(!D.cards.length){ rv.append(el("p","muted small", D.common? "큐카드 탭에서 외우고 싶은 문장을 넣으면 여기서 매일 복습할 수 있어요." : "첫 수업이 끝나면 수업에서 나온 문장으로 복습이 시작돼요.")); s1.append(rv); app.append(s1); }
  else {
  const XTRA= DQ? goalDone : !due; const queue=reviewQueue(XTRA);
  const b=el("button","btn primary", (!DQ && !due)? "약한 카드 연습하기" : goalDone? "더 복습하기" : doneToday? "이어서 복습하기" : "복습 시작하기"); b.type="button"; b.onclick=()=>go("review",{extra:XTRA, ids:queue}); rv.append(b);
  s1.append(rv); app.append(s1);
  }
  }
  // 학습
  const s2=el("section","sec"); s2.append(secHead("학습"));
  const list=el("div","box list2");
  if(!D.homePod && !D.noPod) list.append(podBlock());
  const homeOptions = window.BANDUP_HOME || {};
  if(!homeOptions.hideDailySpelling && LS && !D.enUI){ const st=dailySpell(); const r=listRow(LIC.spell,"오늘의 철자", st.ok? `오늘 ${st.cnt}개 완료 ✓ · 다음 5개 하기` : `5개씩 듣고 쓰기 · ${st.done.length}/${spAll().length} 완료`,()=>startDaily(true)); if(st.ok) r.classList.add("spdone"); list.prepend(r); }
  if(!D.homeMock && !D.noMock && (D.group==="ielts" || D.group==="common" || D.demo || D.keepMock)) list.append(listRow(LIC.mock,"모의고사","Part 1·2·3 랜덤 · 약 12분",()=>{ MT=null; go("mock"); }));
  if(D.grammar) list.append(listRow(LIC.gram,"문법 지도","문장 성분 다섯 개로 보는 문법 한 장",()=>{ grAt={c:null,g:null,h:null,l:null,i:null}; go("grammar"); }));
  if(D.reading) list.append(listRow(LIC.reading,"리딩 연습",`True / False / Not Given · ${READING_COUNT}문항`,()=>go("reading")));
  { const n=vocAll().length; list.append(listRow(LIC.voc,"내 단어장", n? `단어 ${n}개` : "모르는 단어를 모아 보세요",()=>{ vcState=null; vcAdd=false; vcOcr=null; go("vocab"); })); }
  if(D.inbox){ const sc=store.get(`bandup-screens-${slug}`,[]); if(sc.length) list.append(listRow(LIC.voc,"📸 캡쳐한 글",`${sc.length}개 · 모르는 단어를 눌러 담아요`,()=>go("screens"))); else if(!homeOptions.hideCaptureSetup && (D.capLink || D.capOn) && /iPhone|iPad/i.test(navigator.userAgent||"")) list.append(listRow(LIC.voc,"📸 뒷면 톡톡 캡쳐","보던 화면의 단어를 바로 담기 · 설정 1분",()=>go("inbox"))); }
  if(D.inbox && D.yt){ const nv=store.get(`bandup-yt-${slug}`,[]).length; list.append(listRow(LIC.pod,"🎬 영상으로 공부", (()=>{ const nc=store.get(`bandup-clips-${slug}`,[]).length; return nc? `클립 ${nc}개 · 쉐도잉하러 가기` : nv? `영상 ${nv}개 · 이중자막으로 보고 안 들린 문장 담기` : "유튜브 보다가 뒷면 톡톡으로 클립 저장"; })(),()=>{ ytState=null; go("yt"); })); }
  list.append(listRow(LIC.bm,"북마크",`${cbmList().filter(id=>getCard(id)).length+qbmList().length}개`,()=>go("bm")));
  if(D.cloud){ const se=cloudSess(); list.append(listRow(LIC.cloud,"계정 · 기록 저장", se? `${se.email||"로그인됨"} · 자동 저장 중` : "로그인하면 폰을 바꿔도 기록이 이어져요",()=>go("transfer"))); }
  if(studentToken) list.append(listRow(LIC.cloud,"내 목표",goalTxt(PROFILE.goal)||"목표 점수와 시험 날짜 설정",()=>go("studentgoal")));
  if(D.pubAsk) list.append(listRow(LIC.cloud,"내 정보 · 의견 보내기","이름 바꾸기, 개인정보, 불편한 점 알려 주기",()=>go("pubset")));
  s2.append(list); app.append(s2);
  // 이번 주
  if(!D.noMonth){ const st=streak(); const s3=el("section","sec"); const h3=secHead("이번 달"); if(st){ const fl=el("span","streak"); fl.innerHTML='<svg viewBox="0 0 24 24" aria-hidden="true"><path class="f-out" d="M12 2c.5 3.2 3 4.6 4.4 7 1.3 2.2 1.6 4.6.8 6.8A6 6 0 0 1 6 14.6c0-2.2 1-3.6 2.3-4.8.2 1.5.9 2.6 2 3.1-.6-3.5.4-7.6 1.7-10.9z" fill="#ff7a1a"/><path class="f-in" d="M12.2 11.5c1.3 1.4 2.3 2.7 2.3 4.4a2.5 2.5 0 0 1-5 0c0-1.3.7-2.3 1.6-3 .1.8.5 1.3 1.1 1.5-.3-1-.3-1.9 0-2.9z" fill="#ffc94a"/></svg>'; fl.append(document.createTextNode(`${st}일 연속`)); h3.append(fl); } s3.append(h3); s3.append(weekCard()); app.append(s3); }
  if(studentToken){
    const out=el("button","guidelink student-logout","로그아웃"); out.type="button";
    out.onclick=signOut; app.append(out);
  }
  if(D.common && PROFILE){ const pe=el("button","guidelink","내 정보 (이름·시험 날짜·목표) 고치기 ›"); pe.type="button"; pe.style.cssText="border:0;background:none;width:100%;cursor:pointer;font:inherit;font-size:13px"; pe.onclick=()=>go("profile"); app.append(pe); }
  if(D.form && D.form.url && !D.demo) app.append(el("p","muted small sharenote","공부 기록과 내 단어장은 선생님께 전달돼요. 수업 준비에만 써요."));
  if(D.group==="church"||D.group==="other"){ const mg=el("a","guidelink","앱 사용 설명서 ›"); mg.href="guide/"+D.group+".html"; app.append(mg); }
  if(D.cloud){}
  else if(D.backup){ const tb=el("button","guidelink","📲 폰 바꿀 때 · 공부 기록 옮기기 ›"); tb.type="button"; tb.onclick=()=>go("transfer"); app.append(tb); }
  if(!(window.matchMedia&&matchMedia("(display-mode: standalone)").matches) && !navigator.standalone){ const g=el("a","guidelink","홈 화면에 앱으로 추가하는 법 ›"); g.href="guide/"; app.append(g); }
}

