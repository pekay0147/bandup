/* ---------- 말하기 첨삭: 답할 때마다 받아쓰기 → Part가 끝나면 한 번에 문법·단어·표현 교정 ----------
   서버: 학생용(GitHub Pages) = Supabase Edge Function "speak-fix" (supabase/README.md)
         내 PC 테스트(localhost·Tailscale) = server/speak_fix.py 의 /api/
   AI_LIVE 가 false 면 GitHub Pages 에서는 기능이 숨겨져요. Supabase 함수를 배포·확인한 뒤 true 로.
   테스트용: localStorage "bandup-ai-mock" = "1" (가짜 응답), "bandup-ai-url" = "supabase" (PC에서 Supabase 함수로 시험) */
let REC=null; // {mr, stream, chunks, t0, timer, key, send}
const canRecord=()=>!!(navigator.mediaDevices&&navigator.mediaDevices.getUserMedia&&window.MediaRecorder);
const aiMock=()=>{ try{ return !!window.BANDUP_AI_MOCK || localStorage.getItem("bandup-ai-mock")==="1"; }catch(_){ return !!window.BANDUP_AI_MOCK; } };
const AI_LIVE=false; // true 로 바꾸면 모든 학생에게 켜져요. false 면 학생 파일(data/students/*.json)에 "ai": true 인 학생만
const aiRemote=()=>SB_URL+"/functions/v1/speak-fix/";
if(/^(localhost|127\.0\.0\.1)$|\.ts\.net$/.test(location.hostname)) try{ const q=new URLSearchParams(location.search).get("ai"); // 내 PC 테스트용: 주소 뒤에 ?ai=supabase / ?ai=local / ?ai=off
  if(q==="supabase") localStorage.setItem("bandup-ai-url","supabase");
  else if(q==="local") localStorage.setItem("bandup-ai-url","/api/");
  else if(q==="off") localStorage.removeItem("bandup-ai-url"); }catch(_){}
const aiBase=()=>{ let o=""; try{ o=localStorage.getItem("bandup-ai-url")||""; }catch(_){}
  if(window.BANDUP_AI_URL) return window.BANDUP_AI_URL;
  if(o) return o==="supabase"? aiRemote() : o;
  if(/^(localhost|127\.0\.0\.1)$|\.ts\.net$/.test(location.hostname)) return "/api/"; // 내 PC 서버
  return (AI_LIVE || (D && D.ai))? aiRemote() : ""; }; // 학생 파일에 "ai": true 가 있으면 그 학생만 먼저 켜짐
const aiOn=()=>aiMock() || !!(aiBase() && D && !D.demo && D.group!=="common"); // 체험·공용 링크에서는 숨김
const AI_ERR={need_login:"로그인이 풀렸어요. 홈의 '계정'에서 다시 로그인해 주세요.", full:"오늘 준비된 AI 첨삭이 모두 끝났어요. 내일 다시 열려요.", daily_limit:"오늘 쓸 수 있는 횟수를 다 썼어요. 내일 다시 해 주세요.", busy:"지금 쓰는 사람이 많아요. 잠시 후 다시 해 주세요.",
  too_long:"녹음이 너무 길어요. 3분 안으로 답해 주세요.", server_not_ready:"첨삭 서버에 Groq 키가 아직 없어요.",
  not_student:"수강생 전용 기능이에요. 선생님께 받은 내 링크로 들어와 주세요."};
const aiErrMsg=e=>AI_ERR[e && e.message] || "연결하지 못했어요. 인터넷 연결을 확인하고 다시 해 주세요.";
function stopRec(send){ if(REC){ REC.send=!!send; REC.user=true; try{ if(REC.mr.state!=="inactive") REC.mr.stop(); }catch(_){} } }
async function aiPost(path, body, type, baseOver){
  const base=baseOver||aiBase(), headers={"Content-Type":type};
  if(base.startsWith(SB_URL+"/")){ headers.apikey=SB_KEY; headers.Authorization="Bearer "+SB_KEY; Object.assign(headers,sessionHeader()); if(D && D.pub && D.pubOpen) headers["x-user-token"]=pubDev(); else if(D && D.pub){ const se=await cloudToken(); if(!se) throw new Error("need_login"); headers["x-user-token"]=se.at; } } // Supabase 함수 호출용 공개 키 (비밀 아님)
  const r=await fetch(base+path,{method:"POST",headers,body}).catch(e=>{ if(D && D.pub) pubEv("err",{c:"network"}); throw e; }); const j=await r.json().catch(()=>({}));
  if(!r.ok || (j.error && j.error!=="no_speech")){
    if(D && D.pub) pubEv("err",{c:String(j.error||("http "+r.status)).slice(0,30)});
    const error=new Error(j.error||("http "+r.status));
    if(path==="parse" && error.message==="parse_rate_limit") error.retryAfter=j.retry_after;
    throw error;
  }
  return j;
}
const mockFix=t=>{ const bad=/as fast you/i.test(t); return {corrected:t.replace(/\b(um+|uh+)\b,?\s*/gi,"").replace(/as fast you/i,"as fast as you"),
  fixes: bad? [{from:"as fast you can",to:"as fast as you can",type:"문장 구조",why:"'as + 부사 + as' 구문이라 두 번째 as가 필요해요."}] : [],
  better: bad? "Yes, you can run as fast as you like." : "", upgrades: bad? [{from:"as fast as you can",to:"as fast as you like",ko:"원하는 만큼 빠르게",why:"테스트용 가짜 설명이에요."}] : [], good:"질문에 바로 답했어요."}; };
function aiSTT(blob,q){
  if(aiMock()) return new Promise(r=>setTimeout(()=>r({transcript:"Yes, um, you can run as fast you can.",duration:5}),700));
  return aiPost("stt?s="+encodeURIComponent(slug)+"&q="+encodeURIComponent(String(q||"").slice(0,300)), blob, (blob.type||"audio/webm").split(";")[0]).then(r=>{ if(D.pub && !r.error) pubCount(); return r; });
}
function aiFix(part, items){
  if(aiMock()) return new Promise(r=>setTimeout(()=>r({items:items.map(x=>mockFix(x.text)),mock:true}),1200));
  return aiPost("fix", JSON.stringify(Object.assign(D.p2rec? {s:slug,part,items,v:2,...(D.lessonFeedback? {lesson:true} : {})} : {s:slug,part,items}, D.enUI? {lang:"en"} : {})), "application/json"); // v:2 = 어색한 표현은 '더 자연스럽게 말하면'의 형광으로 (은수·기현)
}
/* 원래 문장과 고친 문장을 단어 단위로 비교 (머뭇거림 um/uh 는 빼고) */
const FILLER=/^(um+|uh+|er+|erm+|ah+|hmm+|mm+|uhm+)[.,!?]*$/i;
function wordDiff(a,b){
  const A=String(a).split(/\s+/).filter(x=>x && !FILLER.test(x)), B=String(b).split(/\s+/).filter(Boolean);
  const n=x=>x.toLowerCase().replace(/[^a-z0-9']/g,"");
  const L=Array.from({length:A.length+1},()=>new Uint16Array(B.length+1));
  for(let i=A.length-1;i>=0;i--) for(let j=B.length-1;j>=0;j--) L[i][j]= n(A[i])===n(B[j])? L[i+1][j+1]+1 : Math.max(L[i+1][j],L[i][j+1]);
  const out=[]; let i=0,j=0;
  while(i<A.length || j<B.length){
    if(i<A.length && j<B.length && n(A[i])===n(B[j])){ out.push({t:B[j],k:"="}); i++; j++; }
    else if(i<A.length && (j>=B.length || L[i+1][j]>=L[i][j+1])){ out.push({t:A[i],k:"-"}); i++; }
    else { out.push({t:B[j],k:"+"}); j++; }
  }
  return out;
}
/* 형광은 실제로 바뀐 단어에만: to 에서 from 과 같은 앞뒤 단어를 빼요 ("very big"→"quite big" 이면 quite 만). 누르면 뜻·단어장은 to 전체 */
function upSpan(to,from){
  const ws=[...String(to).matchAll(/\S+/g)], key=s=>s.toLowerCase().replace(/[’]/g,"'").replace(/^[^\w']+|[^\w']+$/g,""), fw=String(from||"").split(/\s+/).filter(Boolean).map(key);
  let s=0, e=ws.length, fs=0, fe=fw.length;
  while(s<e && fs<fe && key(ws[s][0])===fw[fs]){ s++; fs++; }
  while(e>s && fe>fs && key(ws[e-1][0])===fw[fe-1]){ e--; fe--; }
  return s<e? [ws[s].index, ws[e-1].index+ws[e-1][0].length] : [0,String(to).length];
}
/* '더 자연스럽게 말하면' 문장에서 바뀐 표현을 형광으로. 누르면 한국어 뜻 + 내 단어장에 추가 */
function upText(better,ups){
  const wrap=el("div","aiupwrap"), p=el("p","aitxt"), info=el("div","aiupinfo"); info.hidden=true; const lb=better.toLowerCase(), hits=[];
  for(const u of ups){ const i=lb.indexOf(String(u.to).toLowerCase()); if(i<0 || hits.some(h=>i<h.e && i+u.to.length>h.i)) continue; const [a,b]=u.idea? [0,u.to.length] : upSpan(u.to,u.from); hits.push({i:i+a,e:i+b,u}); }
  hits.sort((a,b)=>a.i-b.i); let at=0, open=null;
  for(const h of hits){ if(h.i>at) p.append(document.createTextNode(better.slice(at,h.i)));
    const m=el("button","aiup",better.slice(h.i,h.e)); m.type="button";
    m.onclick=()=>{ if(open===m){ info.hidden=true; m.classList.remove("on"); open=null; return; } if(open) open.classList.remove("on"); open=m; m.classList.add("on"); info.textContent="";
      const w=h.u.to.replace(/[’]/g,"'"); info.append(el("b",null,w)); if(h.u.ko) info.append(el("p","aiupko",h.u.ko)); if(h.u.why) info.append(el("p","aiwhy",h.u.why)); if(h.u.from) info.append(el("p","aiwhy","내가 한 말 · "+h.u.from));
      const source=h.u.source;
      if(source){
        info.append(el("b","ailab","아이디어 · "+source.topic),
          el("p","aiupko",source.row[0]), el("b","aiwhy",source.row[1]));
        if(source.row[2]) info.append(el("p","aiwhy","예문 · "+source.row[2]));
      }
      const saved=vocAll().some(x=>String(x.w).toLowerCase()===w.toLowerCase());
      const ab=el("button","addvoc",saved? (D.lessonFeedback? "✓ 단어장" : "✓ 내 단어장에 있어요") : (D.lessonFeedback? "+ 단어장" : "+ 내 단어장에 추가")); ab.type="button"; ab.disabled=saved;
      ab.onclick=()=>{ vocAddKo(w,h.u.ko,better.replace(/[’]/g,"'"));
        if(vocAll().some(x=>String(x.w).toLowerCase()===w.toLowerCase())){ ab.textContent=D.lessonFeedback? "✓ 단어장" : "✓ 내 단어장에 담았어요"; ab.disabled=true; }
        else toast("단어장을 저장하지 못했어요.",false); };
      info.append(ab); info.hidden=false; };
    p.append(m); at=h.e; }
  if(at<better.length) p.append(document.createTextNode(better.slice(at)));
  wrap.append(p,info); return wrap;
}
function diffNode(a,b){ const p=el("p","aitxt"); wordDiff(a,b).forEach((d,i)=>{ if(i) p.append(" "); p.append(d.k==="="? document.createTextNode(d.t) : el(d.k==="+"?"ins":"del",null,d.t)); }); return p; }
/* 답변 하나의 첨삭 결과 */
function fixView(text,res){
  const box=el("div","aibox");
  const fx=el("div","aicorr"); const hd=el("div","aihd"); hd.append(el("span","ailab", D.p2rec? "틀린 부분 바로잡기" : "이렇게 고쳐요"), speakBtn(res.corrected,"고친 문장 듣기")); fx.append(hd); // p2rec(v2): 이 칸은 확실히 틀린 것(문법·잘못 쓴 표현)만, 더 좋은 표현은 '더 자연스럽게 말하면'으로
  if(!res.fixes.length) fx.append(el("p","aiok", D.p2rec? "✓ 틀린 곳이 없어요" : "✓ 고칠 곳이 없어요"));
  fx.append(diffNode(text,res.corrected));
  if(res.fixes.length){ const ul=el("ul","ailist");
    for(const f of res.fixes){ const li=el("li"); const tag=el("span","aitag",f.type); tag.style.setProperty("--c",TCOL[f.type]||"var(--blue)");
      const ch=el("p","aich"); ch.append(el("del",null,f.from), document.createTextNode(" → "), el("ins",null,f.to));
      li.append(tag,ch); if(f.why) li.append(el("p","aiwhy",f.why)); ul.append(li); }
    fx.append(ul); }
  box.append(fx);
  if(res.better && (res.better!==res.corrected || res.upgrades?.some(u=>u.idea))){ const ups=Array.isArray(res.upgrades)? res.upgrades : []; const d=el("details","aibetter"); if(ups.length) d.open=true; const sm=el("summary",null,"더 자연스럽게 말하면"); const row=el("div","aihd"); row.append(ups.length? upText(res.better,ups) : el("p","aitxt",res.better), speakBtn(res.better,"자연스러운 문장 듣기")); d.append(sm,row); if(ups.length) d.append(el("p","muted small","형광 표현을 누르면 뜻을 보고 내 단어장에 담을 수 있어요.")); box.append(d); }
  if(res.good) box.append(el("p","aigood","잘한 점 · "+res.good));
  return box;
}
/* 질문마다: 녹음 → 받아쓰기 → '내가 한 말' 확인·수정. 첨삭은 Part 끝에서. */
function recBox(st,key,timed){ // timed = Part 2: 녹음은 타이머 버튼(바로 말하기 시작 / 말하기 끝)이 켜고 꺼요
  MT.ai=MT.ai||{}; const S=()=>MT.ai[key]||(MT.ai[key]={});
  const w=el("div","recbox"); const alive=()=>document.body.contains(w);
  const setText=t=>{ const s=S(); s.text=t; if(MT.fix) delete MT.fix[st.part]; if(MT.onAns) MT.onAns(); mhSaveSoon(); pubKeep(); }; // 답이 바뀌면 그 Part 첨삭을 다시 받게
  const start=async()=>{
    let wasPlaying=false; try{ speechSynthesis.cancel(); }catch(_){} try{ if(spAudio && !spAudio.paused){ wasPlaying=true; spAudio.pause(); spAudio.currentTime=0; } }catch(_){} stopRec(); // 질문 음성이 나오는 중에 누르면 음성을 먼저 끄고 녹음 (iOS 는 재생 중엔 마이크가 막혀요)
    if(wasPlaying) await new Promise(r=>setTimeout(r,250));
    const s=S(); let stream;
    try{ stream=await navigator.mediaDevices.getUserMedia({audio:{channelCount:1,echoCancellation:true,noiseSuppression:false,autoGainControl:true}}); } // 잡음 제거는 자음을 뭉개서 끔 (Whisper 가 잡음에 강함)
    catch(_){ s.err="마이크를 쓸 수 없어요. 브라우저 설정에서 마이크를 허용해 주세요."; draw(); return; }
    s.err=""; s.typing=false; s.editing=false;
    let mr; try{ mr=new MediaRecorder(stream,{audioBitsPerSecond:128000}); }catch(_){ mr=new MediaRecorder(stream); } const chunks=[];
    REC={mr,stream,chunks,t0:Date.now(),key,send:false,timer:setInterval(()=>{ if(alive()) draw(); },1000)};
    mr.ondataavailable=e=>{ if(e.data.size) chunks.push(e.data); };
    mr.onstop=async()=>{ const R=REC; clearInterval(R&&R.timer); stream.getTracks().forEach(t=>t.stop()); REC=null;
      if(R && !R.user) R.send=true; // 전화·알림으로 녹음이 저절로 끊기면 그때까지 말한 부분은 살려요
      if(!R || !R.send){ if(alive()) draw(); return; }
      const blob=new Blob(chunks,{type:mr.mimeType||"audio/webm"});
      if(s.url) URL.revokeObjectURL(s.url); s.url=URL.createObjectURL(blob); s.blob=blob;
      if(Date.now()-R.t0<1500 || blob.size<1500){ s.err="너무 짧아요. 버튼을 누르고 답한 뒤 다시 눌러 주세요."; if(alive()) draw(); return; }
      s.busy=true; if(alive()) draw();
      try{ const r=await aiSTT(blob, [st.q, ...(st.say||[])].join(". ")); if(r.error==="no_speech"){ s.err="말소리가 잘 들리지 않았어요. 마이크 가까이에서 다시 답해 주세요."; } else setText(r.transcript); }
      catch(e){ s.err=aiErrMsg(e); }
      s.busy=false; if(alive()) draw(); };
    mr.onerror=()=>{ try{ if(mr.state!=="inactive") mr.stop(); }catch(_){} };
    stream.getAudioTracks().forEach(t=>{ t.onended=()=>{ try{ if(mr.state!=="inactive") mr.stop(); }catch(_){} }; });
    mr.start(); draw();
  };
  const editor=(val,ph,label,onSave,onCancel)=>{ const ta=el("textarea","aiin"); ta.id="aitxt-"+key; ta.rows=3; ta.value=val||""; ta.placeholder=ph; ta.autocapitalize="off"; ta.spellcheck=false;
    const row=el("div","airow"); if(onCancel){ const no=el("button","btn","취소"); no.type="button"; no.onclick=onCancel; row.append(no); }
    const ok=el("button","btn primary",label); ok.type="button"; ok.onclick=()=>{ const t=ta.value.trim(); if(t) onSave(t); }; row.append(ok);
    const d=el("div","aibox"); d.append(ta,row); return d; };
  const draw=()=>{ w.textContent=""; const s=S();
    if(REC && REC.key===key){ const b=el("button","btn rec on"); b.type="button"; const sec=Math.floor((Date.now()-REC.t0)/1000);
      if(timed){ const p=el("p","aiwait"); p.append(el("i","recdot"), document.createTextNode(` 녹음 중 ${Math.floor(sec/60)}:${String(sec%60).padStart(2,"0")}`)); w.append(p); return; }
      b.append(el("i","recdot"), document.createTextNode(` ${Math.floor(sec/60)}:${String(sec%60).padStart(2,"0")} · 다 말했어요`)); b.onclick=()=>stopRec(true); w.append(b);
      w.append(el("p","muted small","답을 다 말한 뒤 버튼을 눌러 주세요.")); return; }
    const row=el("div","airow");
    if(canRecord() && timed){ if(s.err && !s.text && !s.busy){ const r=el("button","btn rec"); r.type="button"; r.append(el("i","recdot"), document.createTextNode(" 다시 녹음하기")); r.onclick=start; row.append(r); } } // Part 2 는 다시 답하기 없음 (녹음이 실패했을 때만 다시)
    else if(canRecord()){ const r=el("button","btn rec"); r.type="button"; r.append(el("i","recdot"), document.createTextNode(s.text||s.url? " 다시 답하기" : " 말로 답하기")); r.disabled=!!s.busy; r.onclick=start; row.append(r); }
    w.append(row); if(!canRecord()) w.append(el("p","aierr","이 기기에서는 녹음을 할 수 없어요. 사파리·크롬 최신 버전에서 열어 주세요."));
    if(s.typing) w.append(editor(s.text,"영어로 답을 써 보세요","저장",t=>{ setText(t); s.typing=false; s.err=""; draw(); }));
    if(s.url && !s.typing) { const a=el("audio","recaudio"); a.controls=true; a.src=s.url; w.append(a); }
    if(s.busy){ const p=el("p","aiwait"); p.append(el("i","aispin"), document.createTextNode(" 받아쓰는 중이에요…")); w.append(p); }
    if(s.err) w.append(el("p","aierr",s.err));
    if(s.text && !s.busy && !s.typing){
      const said=el("div","aisaid"); said.append(el("span","ailab","내가 한 말"));
      if(s.editing){ said.append(el("p","muted small","잘못 들린 단어만 내가 말한 대로 고쳐 주세요."), editor(s.text,"","저장",t=>{ setText(t); s.editing=false; draw(); },()=>{ s.editing=false; draw(); })); }
      else { said.append(el("p","aitxt",s.text)); const ed=el("button","linkbtn aiedit","잘못 들렸나요? 고치기"); ed.type="button"; ed.onclick=()=>{ s.editing=true; draw(); }; said.append(ed); }
      w.append(said, el("p","muted small aihint",`Part ${st.part}이 끝나면 한 번에 첨삭해 줘요.`));
    }
  };
  w.start=start; draw(); return w;
}
const partAnswers=part=>MT.steps.map((st,i)=>({st,i,a:(MT.ai||{})[i]})).filter(x=>x.st.part===part && x.a && x.a.text);
// 관련 어휘 상자에 쓰이는 자료에서 답변 하나에 필요한 후보만 추려 보낸다.
function ideaVocabFor(st,text){
  const topics=P1Q?.topics||[];
  const stop=new Set(["people","something","describe","think","like","next","often"]);
  const words=s=>(s.toLowerCase().match(/[a-z]{3,}/g)||[]).filter(w=>!GSTOP.has(w) && !stop.has(w))
    .map(w=>w.replace(/(\w{3,})ing$/, "$1").replace(/(\w{3,})s$/, "$1"));
  const terms=new Set(words([st.q,st.topic,text].join(" ")));
  const related={"집·고향":["Home","Hometown"],"일·공부":st.chosen==="study"? ["Study"] : st.chosen==="work"? ["Work"] : ["Study","Work"]};
  const candidates=[];
  for(const tp of topics){
    const same=st.part===1 && (tp.ko===st.topic || related[st.topic]?.includes(tp.en));
    if(st.part===1){
      if(same) for(const row of tp.vocab||[]) candidates.push({topic:tp.ko,row,score:0});
      continue;
    }
    const topicMatch=words(tp.en).some(w=>terms.has(w));
    for(const row of tp.vocab||[]){
      const [phrase,,example]=row;
      const overlap=s=>new Set(words(s).filter(w=>terms.has(w))).size;
      const phraseHits=overlap(phrase), exampleHits=overlap(example||"");
      if(topicMatch || phraseHits || exampleHits>=2)
        candidates.push({row,topic:tp.ko,score:4*phraseHits+2*Number(topicMatch)+exampleHits});
    }
  }
  candidates.sort((a,b)=>b.score-a.score);
  const sources=new Map();
  for(const entry of candidates){
    if(!sources.has(entry.row[0])) sources.set(entry.row[0],entry);
    if(st.part!==1 && sources.size===8) break;
  }
  return sources;
}
/* Part 끝: 답한 질문을 한 번에 첨삭 */
function renderMockReview(app){
  const part=MT.review, S=MT.steps, list=partAnswers(part);
  const lastI=Math.max(...S.map((x,i)=>x.part===part? i : -1)), next=S[lastI+1];
  app.append(lessonBar(()=>{ MT=null; endMock(); render(); }, lastI, S.length));
  const head=el("div","mockq"); head.append(el("span","mpart",`Part ${part} 첨삭`), el("p","mq",`답한 ${list.length}개 질문을 한 번에 고쳐요`)); app.append(head);
  MT.fix=MT.fix||{}; const F=MT.fix[part];
  if(!F){ const sent=list.map(x=>x.i); MT.fix[part]={busy:true};
    const sources=D.lessonFeedback? list.map(({st,a})=>ideaVocabFor(st,a.text)) : [];
    aiFix(part, list.map(({st,a},i)=>D.lessonFeedback
      ? {q:st.q,text:a.text,vocab:[...sources[i].keys()]}
      : {q:st.q,text:a.text}))
      .then(r=>{
        const items=r.items||[];
        items.forEach((item,i)=>{ for(const u of item?.upgrades||[]) u.source=sources[i]?.get(u.idea); });
        if(MT && MT.fix) MT.fix[part]={keys:sent,items,mock:r.mock}; mhSaveSoon(); pubKeep();
      })
      .catch(e=>{ if(MT && MT.fix) MT.fix[part]={err:aiErrMsg(e)}; })
      .finally(()=>{ if(MT && MT.review===part && view.tab==="mock") render(); }); }
  const G=MT.fix[part];
  if(G.busy){ const p=el("p","aiwait"); p.append(el("i","aispin"), document.createTextNode(` Part ${part} 답변을 고치는 중이에요… (보통 10~30초)`)); app.append(p); }
  else if(G.err){ const e=el("div","panel"); e.append(el("p","aierr",G.err)); const again=el("button","btn","다시 시도"); again.type="button"; again.onclick=()=>{ delete MT.fix[part]; render(); }; e.append(again); app.append(e); }
  else {
    list.forEach(x=>{ const k=G.keys.indexOf(x.i), res=k>=0? G.items[k] : null; const card=el("div","mockq airev");
      card.append(el("span","mpart",`Q${S.slice(0,x.i+1).filter(y=>y.part===part).length}`+(part===1? ` · ${x.st.topic}` : "")), el("p","airq",x.st.q));
      const said=el("div","aisaid"); said.append(el("span","ailab","내가 한 말"), el("p","aitxt",x.a.text)); card.append(said);
      card.append(res? fixView(x.a.text,res) : el("p","aierr","이 답은 첨삭을 받지 못했어요."));
      app.append(card); });
    if(G.mock) app.append(el("p","muted small","테스트용 가짜 응답이에요."));
  }
  const nx=el("button","btn primary vstart", next? `Part ${next.part}로 넘어가기` : "모의고사 끝내기"); nx.type="button"; nx.disabled=!!G.busy;
  nx.onclick=()=>{ MT.review=null; MT.i=lastI+1; MT.phase=null; MT.left=0; render(); window.scrollTo(0,0); const n=MT.steps[MT.i]; if(n && canSpeak()) setTimeout(()=>speak(n.q),250); };
  app.append(nx);
}

