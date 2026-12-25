/* ---------- 공개용 앱 (학생 파일 "pub": true): 이름 → 카카오·구글 로그인 → 모의고사 하루 1번 ---------- */
const IN_APP=/Instagram|FBAN|FBAV|KAKAOTALK|NAVER\(|Line\//i.test(navigator.userAgent||"");
const PUB_V=2; // 안내 문구가 크게 바뀌면 올려요. 그러면 다시 동의를 받아요
const pubNeed=()=> !(PROFILE && PROFILE.name) || !!(D.pubAsk && !(PROFILE.agree && PROFILE.agree.v===PUB_V));
function pubName(app){
  const had=!!(PROFILE && PROFILE.name);
  const f=el("form","onb ob2"); f.append(obTop(1), el("h1",null, had? "시작하기 전에\n확인해 주세요" : "반가워요!\n뭐라고 부를까요?"));
  const nm=el("input","obname"); nm.id="p-name"; nm.placeholder="이름 또는 닉네임"; nm.maxLength=12; nm.autocomplete="nickname"; nm.setAttribute("aria-label","이름"); if(had) nm.value=PROFILE.name; else f.append(nm);
  let ck=null;
  if(D.pubAsk){ const box=el("div","aglist"); const mk=(id,t,sub)=>{ const r=el("div","agr"), w=el("label"), i=el("input"); i.type="checkbox"; i.id=id; w.append(i,el("span",null,t)); r.append(w);
      if(sub){ const m=el("button","agm"), d=el("p",null,sub); m.type="button"; m.setAttribute("aria-label",t+" 자세히 보기"); m.setAttribute("aria-expanded","false"); d.hidden=true; m.onclick=()=>{ d.hidden=!d.hidden; m.setAttribute("aria-expanded",String(!d.hidden)); }; r.append(m,d); } box.append(r); return i; };
    const all=mk("ag-all","모두 동의하기"); all.closest(".agr").classList.add("agall");
    ck={ai:mk("ag-ai","[필수] 녹음을 AI 회사(Groq, 미국)로 보내 첨삭","모의고사에서 녹음한 목소리와 답변을 글로 바꾸고 첨삭하려고 보내요. 밴드업 서버에는 녹음을 저장하지 않아요. 하루 횟수는 이 기기에서 만든 무작위 번호로 세요."), age:mk("ag-age","[필수] 만 14세 이상이에요"), stat:mk("ag-stat","[선택] 내 정보와 이용 기록 보내기","이름, 목표 점수, 목적, 시험 날짜, 지금 점수와 방문·모의고사 기록을 밴드업 운영자가 볼 수 있어요. 앱을 고치고 공부 자료를 만드는 데 써요. 동의하지 않아도 모두 쓸 수 있어요.")};
    const L=Object.values(ck); all.onchange=()=>L.forEach(i=>i.checked=all.checked); L.forEach(i=>i.onchange=()=>{ all.checked=L.every(x=>x.checked); });
    const a=el("a","aglink","개인정보 처리방침"); a.href="privacy/"; box.append(a); f.append(box); }
  const err=el("p","onb-err"); err.hidden=true; f.addEventListener("input",()=>{ err.hidden=true; }); const say=t=>{ err.textContent=t; err.hidden=false; }; const b=el("button","btn primary","다음"); b.type="submit"; const ft=el("div","obfoot"); ft.append(err,b); f.append(ft);
  f.onsubmit=e=>{ e.preventDefault(); const n=nm.value.trim(); if(!n){ say("이름을 적어 주세요."); nm.focus(); return; } if(ck && !(ck.ai.checked && ck.age.checked)){ say("필수 항목 두 개에 동의하면 시작할 수 있어요."); return; }
    PROFILE={...(PROFILE||{}),name:n,at:(PROFILE&&PROFILE.at)||today()}; if(ck) PROFILE.agree={v:PUB_V,at:new Date().toISOString(),stat:ck.stat.checked}; store.set(`bandup-profile-${slug}`,PROFILE); D.name=n; pubVisit(); pubInfo(); go("home"); window.scrollTo(0,0); };
  app.append(f);
}
function obTop(n,skip){ const t=el("div","obtop"), d=el("div","obdots"); d.setAttribute("aria-label",`2단계 중 ${n}단계`); d.setAttribute("role","img"); for(let i=1;i<=2;i++) d.append(el("i",i<=n?"on":null)); t.append(d); if(skip) t.append(skip); return t; }
/* 목표: 점수 기준(오버롤·이치·둘 다·과목별), 목적, 시험 날짜, 지금 점수. 건너뛰면 {skip:1} */
const pubAskGoal=()=> !!(D.pubAsk && PROFILE && !PROFILE.goal);
const GW=["유학","이민·비자","취업","교환학생","그냥 공부","기타"], GS=[["L","리스닝"],["R","리딩"],["W","라이팅"],["S","스피킹"]];
const goalTxt=g=>{ if(!g || g.skip || !g.k || g.k==="x") return ""; if(g.k==="s") return GS.filter(x=>g[x[0]]).map(x=>x[1]+" "+g[x[0]]).join(", "); return [["o","b"].includes(g.k)&&g.o? "오버롤 "+g.o : "",["e","b"].includes(g.k)&&g.e? "이치 "+g.e : ""].filter(Boolean).join(", "); };
const goalFields={o:["o"],e:["e"],b:["o","e"],s:["L","R","W","S"]};
function missingGoal(g){
  if(!g || g.skip || !Object.hasOwn(goalFields,g.k)) return "목표 점수 기준을 선택해 주세요.";
  if(!goalFields[g.k].every(key=>typeof g[key]==="string" && /^(?:[4-8]\.[05]|9\.0)$/.test(g[key])))
    return g.k==="s"?"네 과목의 목표 점수를 모두 선택해 주세요.":g.k==="b"?"오버롤과 이치 점수를 모두 선택해 주세요.":"목표 점수를 선택해 주세요.";
  return GW.includes(g.w)?"":"공부 목적을 선택해 주세요.";
}
function pubGoal(app){
  const old=(PROFILE.goal && !PROFILE.goal.skip)? PROFILE.goal : {}, G={...old}, first=!PROFILE.goal;
  const err=el("p","onb-err"); err.setAttribute("role","alert"); err.hidden=true;
  const save=async g=>{
    if(!studentToken){
      PROFILE.goal=g; store.set(`bandup-profile-${slug}`,PROFILE); pubInfo(); go(first?"home":"pubset"); return;
    }
    if(ok.disabled || missingGoal(g)) return;
    err.hidden=true;
    const fields=Array.from(f.elements); fields.forEach(c=>c.disabled=true); ok.textContent="저장 중…";
    try{
      const j=await accessRequest("goal",{slug,goal:g,first});
      if(j.slug!==slug || missingGoal(j.goal)) throw new Error("unavailable");
      PROFILE.goal=j.goal;
      if(first){ window.scrollTo(0,0); await openStudent(); } else go("home");
    }catch(e){
      if(e.message==="expired"){ forgetStudent(); location.reload(); return; }
      err.hidden=false; err.textContent="저장하지 못했어요. 입력한 내용은 그대로예요. 다시 시도해 주세요.";
      fields.forEach(c=>c.disabled=false); ok.textContent=first?"시작하기":"저장하기";
    }
  };
  const f=el("form","onb ob2");
  if(first && studentToken) f.append(obTop(2));
  else if(first){ const sk=el("button","obskip","건너뛰기"); sk.type="button"; sk.onclick=()=>save({skip:1}); f.append(obTop(2,sk)); }
  else { const bk=el("button","back","‹ 뒤로"); bk.type="button"; bk.onclick=()=>go(studentToken?"home":"pubset"); f.append(bk); }
  f.append(el("h1",null,"목표가 뭐예요?"));
  const pickBtns=(cls,list,key,label,cb)=>{ const c=el("div",cls); c.setAttribute("role","group"); c.setAttribute("aria-label",label); list.forEach(([v,t])=>{ const b=el("button",null,t); b.type="button"; b.setAttribute("aria-pressed",String(G[key]===v)); b.onclick=()=>{ G[key]= G[key]===v? undefined : v; [...c.children].forEach((x,i)=>x.setAttribute("aria-pressed",String(list[i][0]===G[key]))); if(cb) cb(); if(studentToken) check(); }; c.append(b); }); return c; };
  /* 한 줄: 왼쪽 이름, 오른쪽 값. 줄 전체를 누르면 기기의 고르기 창이 열려요 */
  const line=(label,ctl,show)=>{ const w=el("label","obrow"), v=el("span","obv"); const up=()=>{ const t=show(); v.textContent=t||"선택"; v.classList.toggle("no",!t); }; ctl.setAttribute("aria-label",label); ctl.addEventListener("change",up); up(); w.append(el("span",null,label),v,ctl); return w; };
  const score=(label,key,from)=>{ const sl=el("select"); sl.id="g-"+key; const o0=el("option",null,"선택 안 함"); o0.value=""; sl.append(o0); for(let v=9;v>=from;v-=.5){ const o=el("option",null,v.toFixed(1)); o.value=v.toFixed(1); sl.append(o); } sl.value=G[key]||""; sl.onchange=()=>{ G[key]=sl.value||undefined; if(studentToken) check(); }; return line(label,sl,()=>sl.value); };
  const sec=t=>{ const b=el("section","obsec"); b.append(el("h2",null,t)); f.append(b); return b; };
  const s1=sec(studentToken?"목표 점수 (필수)":"목표 점수"), rows=el("div","obrows"), tip=el("p","obtip","이치(each)는 네 과목이 모두 넘어야 하는 점수예요.");
  const draw=()=>{ rows.textContent=""; const L={o:[["오버롤","o"]],e:[["이치","e"]],b:[["오버롤","o"],["이치","e"]],s:GS.map(x=>[x[1],x[0]])}[G.k]||[]; L.forEach(([t,k])=>rows.append(score(t,k,4))); rows.hidden=!L.length; tip.hidden=!["e","b"].includes(G.k); };
  const modes=[["o","오버롤"],["e","이치"],["b","둘 다"],["s","과목별"]];
  if(!studentToken) modes.push(["x","미정"]);
  s1.append(pickBtns("obseg",modes,"k","목표 점수 기준",()=>draw()),rows,tip); draw();
  sec(studentToken?"목적 (필수)":"목적").append(pickBtns("obgrid",GW.map(x=>[x,x]),"w","목적"));
  const dt=el("input"); dt.type="date"; dt.id="g-x"; dt.min=studentToken && G.x && G.x<today()?G.x:today(); dt.value=G.x||""; dt.onchange=()=>{ G.x=dt.value||undefined; }; dt.onclick=()=>{ try{ dt.showPicker(); }catch(_){} };
  const nr=el("div","obrows"); nr.append(line("시험 날짜",dt,()=>{ if(!dt.value) return ""; const [y,m,d]=dt.value.split("-"); return `${y}년 ${+m}월 ${+d}일`; }),score("지금 오버롤","no",3),score("지금 스피킹","ns",3)); const s3=sec(studentToken?"시험 (선택)":"시험"); s3.append(nr);
  const ok=el("button","btn primary",first?"시작하기":"저장하기"); ok.type="submit"; const ft=el("div","obfoot");
  const help=el("p","obtip goal-help"); help.setAttribute("aria-live","polite");
  function check(){
    help.textContent=missingGoal(G); help.hidden=!help.textContent;
    ok.disabled=!!help.textContent; err.hidden=true;
  }
  if(studentToken){
    ft.append(el("p","obtip","입력한 목표와 시험 정보는 강은수 선생님이 수업 준비를 위해 확인해요."),help,err);
    check();
  }
  ft.append(ok); f.append(ft);
  f.onsubmit=e=>{ e.preventDefault(); const use=goalFields[G.k]||[], g={}; if(G.k) g.k=G.k; [...use,"w","x","no","ns"].forEach(k=>{ if(G[k]) g[k]=G[k]; }); if(studentToken && missingGoal(g)) return check(); save(Object.keys(g).length? g : {skip:1}); };
  app.append(f);
}
/* 이름과 목표 (선택 동의한 사람만). 바뀔 때마다 한 줄을 보내고, 관리자는 마지막 줄을 써요 */
function pubInfo(){ if(!D.statForm || pubNeed() || pubAskGoal() || !PROFILE.agree.stat || localStorage.getItem("bandup-me")) return; pubSend({v:2,u:pubUid(),e:"info",d:today(),nm:String(PROFILE.name).slice(0,12),g:PROFILE.goal&&!PROFILE.goal.skip? PROFILE.goal : {}}); }
/* 이용 기록 (선택 동의한 사람만): 녹음과 답변은 보내지 않아요. 임의 번호 u, 한 일 e, 날짜 d 만 보내요 */
const pubUid=()=>{ let u=""; try{ u=localStorage.getItem("bandup-uid")||""; if(!/^[0-9a-f]{8}$/.test(u)){ u=[...crypto.getRandomValues(new Uint8Array(4))].map(x=>("0"+x.toString(16)).slice(-2)).join(""); localStorage.setItem("bandup-uid",u); } }catch(_){} return u; };
function pubSend(o){ try{ const u=new URL(D.statForm), ids=[...u.searchParams.keys()].filter(k=>k.startsWith("entry.")), fd=new URLSearchParams(); fd.set(ids[0],slug); fd.set(ids[1],"pub"); fd.set(ids[2],JSON.stringify(o));
    const to=D.statForm.split("/viewform")[0]+"/formResponse"; if(!(navigator.sendBeacon && navigator.sendBeacon(to,fd))) fetch(to,{method:"POST",mode:"no-cors",body:fd,keepalive:true}).catch(()=>{}); }catch(_){} }
function pubEv(e,x){ if(!D || !D.statForm || !(PROFILE && PROFILE.agree && PROFILE.agree.stat) || localStorage.getItem("bandup-me")) return;
  const k=`bandup-stat-pv-${slug}`, t=today(); let c=store.get(k,{}); if(c.d!==t) c={d:t}; if((c[e]||0)>=(e==="err"?5:1)) return; c[e]=(c[e]||0)+1; store.set(k,c); pubSend({v:1,u:pubUid(),e,d:t,...(x||{})}); }
function pubVisit(){ if(!D || !D.pub || pubNeed()) return; const seen=store.get(`bandup-stat-first-${slug}`,0); pubEv("visit",{...(seen? {} : {n:1}), f:store.get("bandup-from","")||undefined}); if(PROFILE.agree && PROFILE.agree.stat) store.set(`bandup-stat-first-${slug}`,1); }
/* 링크 끝의 ?f=reel1 은 어디서 왔는지, ?me=1 은 운영자 기기라서 기록에서 빼는 표시 */
function pubFrom(){ const q=new URLSearchParams(location.search), f=(q.get("f")||"").replace(/[^A-Za-z0-9_-]/g,"").slice(0,20); if(f && !store.get("bandup-from","")) store.set("bandup-from",f); if(q.get("me")==="1") localStorage.setItem("bandup-me","1"); if(f || q.get("me")) history.replaceState(null,"",location.pathname); }
function pubSet(app){
  const back=el("button","back","‹ 홈"); back.type="button"; back.onclick=()=>go("home"); app.append(back); pageHead(app,"내 정보 · 의견 보내기","");
  const p1=el("div","panel txbox"), nm=el("input","txin"), m1=el("p","small txmsg",""), b1=el("button","btn","이름 바꾸기"); nm.value=D.name||""; nm.maxLength=12; nm.setAttribute("aria-label","이름"); b1.type="button";
  b1.onclick=()=>{ const n=nm.value.trim(); if(!n) return; PROFILE.name=D.name=n; store.set(`bandup-profile-${slug}`,PROFILE); pubInfo(); m1.textContent="바꿨어요."; }; p1.append(el("b",null,"이름"),nm,b1,m1); app.append(p1);
  { const g=PROFILE.goal||{}, p=el("div","panel txbox"), b=el("button","btn","목표 바꾸기"); b.type="button"; b.onclick=()=>go("pubgoal"); const T=[goalTxt(g)&&"목표 "+goalTxt(g), g.w, g.x&&"시험 "+g.x.slice(5).replace("-","/"), g.ns&&"지금 스피킹 "+g.ns].filter(Boolean); p.append(el("b",null,"목표"),el("p","small muted",T.length? T.join(" · ") : "아직 적지 않았어요."),b); app.append(p); }
  const p2=el("div","panel txbox"), ta=el("textarea","txin"), m2=el("p","small txmsg",""), b2=el("button","btn primary","의견 보내기"); ta.rows=4; ta.maxLength=500; ta.placeholder="불편한 점이나 있었으면 하는 기능을 적어 주세요."; ta.setAttribute("aria-label","의견"); b2.type="button";
  b2.onclick=()=>{ const t=ta.value.trim(); if(t.length<2) return; pubSend({v:1,u:PROFILE.agree&&PROFILE.agree.stat? pubUid() : "",e:"say",d:today(),t}); ta.value=""; m2.textContent="보냈어요. 고마워요!"; }; p2.append(el("b",null,"의견"),el("p","small muted","내 정보 보내기에 동의했으면 누가 보낸 의견인지 운영자가 알 수 있어요. 전화번호 같은 개인정보는 적지 말아 주세요."),ta,b2,m2); app.append(p2);
  const p3=el("div","panel txbox"); p3.append(el("b",null,"개인정보")); const w=el("label","agrow"), i=el("input"), x=el("span"); i.type="checkbox"; i.checked=!!(PROFILE.agree&&PROFILE.agree.stat); x.append(el("b",null,"내 정보와 이용 기록 보내기"),el("small",null,"이름과 목표, 방문·모의고사 기록이에요. 끄면 더 이상 보내지 않아요.")); w.append(i,x);
  i.onchange=()=>{ PROFILE.agree={...PROFILE.agree,stat:i.checked}; store.set(`bandup-profile-${slug}`,PROFILE); if(i.checked) pubInfo(); render(); }; p3.append(w);
  if(i.checked) p3.append(el("p","small muted",`내 번호: ${pubUid()} · 보낸 기록을 지우고 싶으면 이 번호를 인스타그램 @ielts_tim 으로 알려 주세요.`));
  const a=el("a","aglink","개인정보 처리방침 보기 ›"); a.href="privacy/"; p3.append(a);
  const d=el("button","linkbtn txdel","이 기기의 기록 모두 지우기"); d.type="button"; let sure=0; d.onclick=()=>{ if(!sure){ sure=1; d.textContent="한 번 더 누르면 녹음, 카드, 단어장이 모두 지워져요"; return; }
    try{ const keep=["bandup-dev","bandup-me",`bandup-mockone-${slug}`]; Object.keys(localStorage).filter(k=>k.startsWith("bandup-") && !keep.includes(k)).forEach(k=>localStorage.removeItem(k)); }catch(_){} const go2=()=>location.reload(); try{ const q=indexedDB.deleteDatabase(`bandup-mock-${slug}`); q.onsuccess=q.onerror=q.onblocked=go2; }catch(_){ go2(); } }; p3.append(d); app.append(p3);
}
/* 로그인: Supabase PKCE. 카카오·구글 화면에 다녀오면 주소에 ?code= 가 붙어서 돌아와요 */
async function pubGo(provider,msg){
  try{ const v=[...crypto.getRandomValues(new Uint8Array(48))].map(x=>("0"+x.toString(16)).slice(-2)).join("");
    const h=new Uint8Array(await crypto.subtle.digest("SHA-256",new TextEncoder().encode(v))); const c=btoa(String.fromCharCode(...h)).replace(/\+/g,"-").replace(/\//g,"_").replace(/=+$/,"");
    localStorage.setItem("bandup-pkce",v); if(view.tab==="login") localStorage.setItem("bandup-after","mock"); else localStorage.removeItem("bandup-after");
    location.href=SB_URL+"/auth/v1/authorize?provider="+provider+"&redirect_to="+encodeURIComponent(location.origin+location.pathname)+"&code_challenge="+c+"&code_challenge_method=s256"; }
  catch(_){ msg.textContent="로그인을 시작하지 못했어요. 사파리나 크롬에서 다시 열어 주세요."; }
}
let PUB_ERR="";
async function pubAuthReturn(){
  const q=new URLSearchParams(location.search), h=new URLSearchParams(location.hash.replace(/^#/,"")), code=q.get("code"), bad=q.get("error")||h.get("error"); if(!code && !bad) return;
  history.replaceState(null,"",location.pathname); const v=localStorage.getItem("bandup-pkce"), after=localStorage.getItem("bandup-after"); localStorage.removeItem("bandup-pkce"); localStorage.removeItem("bandup-after");
  if(code && v){ try{ cloudSave(await sbAuth("token?grant_type=pkce",{auth_code:code,code_verifier:v})); await cloudSync(false); if(after) view={tab:after}; return; }catch(_){ } }
  PUB_ERR= bad==="access_denied"? "로그인을 취소했어요." : "로그인하지 못했어요. 한 번 더 눌러 주세요."; view={tab:"login"};
}
function pubButtons(box){
  const msg=el("p","small txmsg",PUB_ERR); PUB_ERR=""; const k=el("button","btn soc kakao","카카오로 시작하기"), g=el("button","btn soc google","Google로 시작하기"); k.type=g.type="button";
  k.onclick=()=>pubGo("kakao",msg); g.onclick=()=>pubGo("google",msg); box.append(k);
  if(IN_APP) box.append(el("p","muted small","Google 로그인은 사파리나 크롬에서 열었을 때 쓸 수 있어요.")); else box.append(g);
  box.append(msg);
}
function pubLogin(app){
  const back=el("button","back","‹ 뒤로"); back.type="button"; back.onclick=()=>go("home"); app.append(back);
  const w=el("div","gate"); w.append(el("h1","gate-t","로그인하면 모의고사를\n볼 수 있어요"), el("p","gate-s","하루 한 번 AI가 첨삭해 줘요. 내 실수 카드와 단어장도 계정에 저장돼요.")); const b=el("div","socbox"); pubButtons(b); w.append(b); app.append(w);
}
/* 로그인 없이 쓰는 시험 기간 ("pubOpen": true): 이 기기에서 만든 임의 번호로만 하루 횟수를 세요 */
const pubDev=()=>{ let d=""; try{ d=localStorage.getItem("bandup-dev")||""; if(!/^dev-[0-9a-f]{32}$/.test(d)){ d="dev-"+[...crypto.getRandomValues(new Uint8Array(16))].map(x=>("0"+x.toString(16)).slice(-2)).join(""); localStorage.setItem("bandup-dev",d); } }catch(_){} return d; };
const pubIn=()=> !!(D.pubOpen || cloudSess());
/* 하루 1번: 첫 답변이 글로 바뀐 순간에 세요. 다 못 끝내면 그날 안에 이어서 볼 수 있어요 */
const pubOne=()=>store.get(`bandup-mockone-${slug}`,{});
function pubCount(){ if(!MT) return; const o=pubOne(), t=today(); if(o[t]) return; const n={}; Object.keys(o).sort().slice(-6).forEach(k=>n[k]=o[k]); n[t]=MT.id; store.set(`bandup-mockone-${slug}`,n); pubEv("start"); }
function pubKeep(){ if(!D || !D.pub || !MT || !MT.steps[MT.i] || !pubOne()[today()]) return;
  const ai={}; for(const [k,a] of Object.entries(MT.ai||{})) if(a && a.text) ai[k]={text:a.text}; const fix={}; for(const [k,f] of Object.entries(MT.fix||{})) if(f && f.items) fix[k]=f;
  store.set(`bandup-mtsave-${slug}`,{d:today(),id:MT.id,i:MT.i,review:MT.review||null,phase:MT.phase==="done"?"done":null,steps:MT.steps,ai,fix}); }
function pubDrop(){ try{ localStorage.removeItem(`bandup-mtsave-${slug}`); }catch(_){} }
function pubSaved(){ const m=store.get(`bandup-mtsave-${slug}`,null); return m && m.d===today() && Array.isArray(m.steps) && m.steps[m.i]? m : null; }
const pubHomeLabel=()=> pubSaved()? "모의고사 이어서 보기  ›" : pubOne()[today()]? "✓ 오늘 모의고사 완료" : "모의고사 시작하기  ›";
async function pubResume(m){ const old=(await mhAll()).find(x=>x.id===m.id); if(old) for(const a of old.answers){ const t=m.ai[a.i]||(a.text? m.ai[a.i]={text:a.text} : null); if(t && a.blob){ t.blob=a.blob; t.url=URL.createObjectURL(a.blob); } }
  MT={...m,left:0}; delete MT.d; render(); window.scrollTo(0,0); }
function pubStart(app){
  const m=pubSaved(), done=pubOne()[today()];
  if(!m && done){ const p=el("div","panel pubdone"); p.append(el("b",null,"오늘 모의고사는 끝났어요"), el("p","muted small","하루에 한 번 볼 수 있어요. 밤 12시가 지나면 새 모의고사가 열려요."));
    const a=el("button","btn primary","내 실수 카드 연습하기"), b=el("button","btn","철자 연습하기"); a.type=b.type="button"; a.onclick=()=>go("cards"); b.onclick=()=>go("words"); p.append(a,b); app.append(p); return; }
  if(IN_APP) app.append(el("p","panel small","녹음이 안 되면 화면 위나 아래의 ⋯ 메뉴에서 ‘외부 브라우저에서 열기’를 눌러 주세요."));
  const b=el("button","btn primary vstart", m? "이어서 보기" : pubIn()? "모의고사 시작" : "로그인하고 시작하기"); b.type="button";
  b.onclick=()=>{ if(!pubIn()){ go("login"); return; } if(m){ pubResume(m); return; } MT=buildMock(); render(); window.scrollTo(0,0); };
  app.append(b, el("p","muted small","하루에 한 번 볼 수 있어요. 첫 답변을 녹음하면 오늘 횟수로 세요."));
  if(D.pubOpen) app.append(el("p","muted small","기록은 이 기기에만 저장돼요. 브라우저 기록을 지우면 함께 사라져요."));
}

