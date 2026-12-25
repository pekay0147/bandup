/* ---------- 영상으로 공부 (유튜브 이중자막 플레이어) ---------- */
const YTK=()=>`bandup-yt-${slug}`;
let ytState=null, ytP=null, ytTimer=null, ytApiP=null;
function ytApi(){ if(window.YT && YT.Player) return Promise.resolve(); if(ytApiP) return ytApiP;
  ytApiP=new Promise(res=>{ const prev=window.onYouTubeIframeAPIReady; window.onYouTubeIframeAPIReady=()=>{ try{ prev&&prev(); }catch(_){ } res(); }; const sc=document.createElement("script"); sc.src="https://www.youtube.com/iframe_api"; document.head.append(sc); }); return ytApiP; }
function ytId(u){ u=String(u||"").trim(); const m=u.match(/(?:youtu\.be\/|[?&]v=|shorts\/|embed\/|live\/)([A-Za-z0-9_-]{11})/) || u.match(/^([A-Za-z0-9_-]{11})$/); return m? m[1] : null; }
function ytFmt(t){ t=Math.max(0,Math.floor(t)); return Math.floor(t/60)+":"+String(t%60).padStart(2,"0"); }
function ytParse(raw){ const lines=String(raw||"").replace(/\r/g,"").split("\n").map(x=>x.trim()).filter(Boolean); const out=[]; let cur=null;
  const sec=x=>x.split(":").map(Number).reduce((a,b)=>a*60+b,0);
  for(const ln of lines){
    let m=ln.match(/^((?:\d{1,2}:)?\d{1,2}:\d{2})(?:[.,]\d+)?\s*-->/); if(m){ cur={t:sec(m[1]),text:""}; out.push(cur); continue; }
    if(/^WEBVTT|^NOTE\b|^\d+$/.test(ln)) continue;
    m=ln.match(/^\[?((?:\d{1,2}:)?\d{1,2}:\d{2})\]?(?:\s+(.*))?$/); if(m){ cur={t:sec(m[1]),text:m[2]||""}; out.push(cur); continue; }
    if(/^\d+\s*(초|분|시간|seconds?|minutes?|hours?)\b/i.test(ln)) continue;
    if(cur) cur.text=(cur.text+" "+ln).trim(); }
  return out.map(x=>({t:x.t, text:x.text.replace(/<[^>]+>/g,"").replace(/\[[^\]]*\]|\([^)]*(music|applause|laugh)[^)]*\)/gi,"").replace(/\s+/g," ").trim()})).filter(x=>/[A-Za-z]/.test(x.text)).sort((a,b)=>a.t-b.t); }
function ytMerge(segs){ const punct=segs.filter(x=>/[.!?]["”’']?$/.test(x.text)).length > segs.length*.25; const out=[]; let cur=null;
  for(const x of segs){ if(!cur){ cur={...x}; continue; } const wc=cur.text.split(" ").length; const end= punct? /[.!?]["”’']?$/.test(cur.text) : wc>=9;
    if(end || wc>=26){ out.push(cur); cur={...x}; } else cur.text+=" "+x.text; }
  if(cur) out.push(cur); return out; }
function ytVids(){ return store.get(YTK(),[]); }
/* 뒷면 탭으로 찍은 유튜브 화면 → 제목으로 영상 찾기 */
const YT_UI=/조회수|views|구독|subscribe|쇼츠|shorts|댓글|comments|좋아요|공유|share|리믹스|remix|저장|save|오프라인|download|클립|clip|감사|thanks/gi;
function ytScreen(t){ t=String(t||""); const hits=new Set((t.match(YT_UI)||[]).map(x=>x.toLowerCase())).size; if(hits<3) return null;
  const lines=t.split(/\n+/).map(x=>x.trim()).filter(Boolean); const isUI=x=>/^(조회수|구독|좋아요|싫어요|공유|리믹스|저장|오프라인 저장|클립|감사|댓글|홈|Shorts|구독함|나|Home|Subscriptions|You|Share|Remix|Save|Download|Clip|Thanks|Comments)\b/i.test(x) || /^[\d.,]+\s*[천만억KMB]?$/.test(x) || /^\d{1,2}:\d{2}/.test(x) || x.length<4;
  let title=""; const vi=lines.findIndex(x=>/조회수\s*[\d.,]+|[\d.,]+\s*[천만억KMB]?\s*(회|views)\b/i.test(x));
  if(vi>=0){ const pre=lines[vi].split(/조회수|[\d.,]+\s*[천만억KMB]?\s*(?:회|views)/i)[0].trim(); if(pre.length>=8) title=pre;
    else if(vi>0 && !isUI(lines[vi-1])){ title=lines[vi-1]; if(vi>1 && !isUI(lines[vi-2]) && lines[vi-1].length<25 && lines[vi-2].length>8) title=lines[vi-2]+" "+title; } }
  if(!title){ const c=lines.filter(x=>!isUI(x) && x.split(/\s+/).length>=3 && !/@|#|http/.test(x)); title=c.sort((a,b)=>b.length-a.length)[0]||""; }
  title=title.replace(/\s*(…|\.\.\.)?\s*(더보기|more)$/i,"").trim(); if(title.length<4) return null;
  const tm=t.match(/(\d{1,2}:\d{2}(?::\d{2})?)\s*\/\s*(\d{1,2}:\d{2}(?::\d{2})?)/); const start=tm? tm[1].split(":").map(Number).reduce((a,b)=>a*60+b,0) : 0;
  return {q:title, start}; }
async function ytSearchList(q){ const qq=encodeURIComponent(q);
  const EP=[[`https://pipedapi.kavin.rocks/search?q=${qq}&filter=videos`,"p"],[`https://api.piped.private.coffee/search?q=${qq}&filter=videos`,"p"],[`https://pipedapi.adminforge.de/search?q=${qq}&filter=videos`,"p"],[`https://inv.nadeko.net/api/v1/search?q=${qq}&type=video`,"i"],[`https://yewtu.be/api/v1/search?q=${qq}&type=video`,"i"],[`https://invidious.nerdvpn.de/api/v1/search?q=${qq}&type=video`,"i"]];
  for(const [u,k] of EP){ try{ const ac=new AbortController(); const tid=setTimeout(()=>ac.abort(),6000); const j=await fetch(u,{signal:ac.signal}).then(r=>r.ok? r.json():null); clearTimeout(tid); if(!j) continue;
      const out= k==="p"? (j.items||[]).filter(x=>/[?&]v=/.test(x.url||"")).map(x=>({id:ytId(x.url), title:x.title, by:x.uploaderName||"", d:x.duration||0}))
        : (Array.isArray(j)? j : []).filter(x=>x.videoId).map(x=>({id:x.videoId, title:x.title, by:x.author||"", d:x.lengthSeconds||0}));
      if(out.length) return out.slice(0,20); }catch(_){ } }
  return null; }
let ytFind={q:"",res:null,busy:false,err:""};
async function ytSearch(q){ const qq=encodeURIComponent(q);
  const EP=[[`https://pipedapi.kavin.rocks/search?q=${qq}&filter=videos`,"p"],[`https://api.piped.private.coffee/search?q=${qq}&filter=videos`,"p"],[`https://pipedapi.adminforge.de/search?q=${qq}&filter=videos`,"p"],[`https://inv.nadeko.net/api/v1/search?q=${qq}&type=video`,"i"],[`https://yewtu.be/api/v1/search?q=${qq}&type=video`,"i"],[`https://invidious.nerdvpn.de/api/v1/search?q=${qq}&type=video`,"i"]];
  for(const [u,k] of EP){ try{ const ac=new AbortController(); const tid=setTimeout(()=>ac.abort(),6000); const j=await fetch(u,{signal:ac.signal}).then(r=>r.ok? r.json():null); clearTimeout(tid); if(!j) continue;
      if(k==="p"){ const it=(j.items||[]).find(x=>/[?&]v=/.test(x.url||"")); if(it) return {id:ytId(it.url), title:it.title}; }
      else { const it=(Array.isArray(j)? j : []).find(x=>x.videoId); if(it) return {id:it.videoId, title:it.title}; } }catch(_){ } }
  return null; }
const CLK=()=>`bandup-clips-${slug}`;
function clips(){ return store.get(CLK(),[]); }
function clipAdd(o){ const t=o.t||0; const c={id:Date.now()*1000+Math.floor(Math.random()*1000), vid:o.vid, text:o.text||"", title:o.title||"유튜브 영상", s:Math.max(0,t-10), e:t? t+2 : 15, at:o.at||new Date().toISOString(), note:"", noTime:!t}; const L=clips(); L.push(c); store.set(CLK(),L); return c; }
function clipSave(c){ const L=clips(); const i=L.findIndex(x=>x.id===c.id); if(i>=0){ L[i]=c; store.set(CLK(),L); } }
function renderClip(app,c){
  const S=ytState; S.rate=S.rate||1;
  const back=el("button","back","‹ 내 클립"); back.type="button"; back.onclick=()=>{ ytStop(); ytState=null; render(); }; app.append(back);
  const fr=el("div","ytframe clframe"); const host=el("div"); host.id="ytplayer"; fr.append(host); app.append(fr);
  app.append(el("p","cltitle",c.title));
  const tm=el("p","cltime",""); const track=el("div","trtrack"); const sel=el("div","trsel"); const h1=el("div","trh"); const h2=el("div","trh"); const ph=el("div","trph"); track.append(sel,ph,h1,h2);
  app.append(tm,track);
  const ctl=el("div","clctl"); const bPlay=el("button","btn primary clplay","▶ 재생"); bPlay.type="button"; const bRate=el("button","ytb clrate",S.rate+"x"); bRate.type="button"; ctl.append(bPlay,bRate); app.append(ctl);
  const foot=el("div","clfoot"); const full=el("button","cllink","전체 영상 보기"); full.type="button"; full.onclick=()=>{ ytStop(); ytOpen(c.vid,c.s+2); };
  const del=el("button","cllink","지우기"); del.type="button"; del.onclick=()=>{ store.set(CLK(),clips().filter(x=>x.id!==c.id)); ytStop(); ytState=null; render(); }; foot.append(full,del); app.append(foot); if(c.text) app.append(sceneText(c.text));
  let dur=0, W={a:0,b:1}, drag=null, lastSeek=0, playing=false;
  const win=()=>{ const pad=Math.max(15,(c.e-c.s)); W.a=Math.max(0,c.s-pad); W.b=dur? Math.min(dur,c.e+pad) : c.e+pad; };
  const pct=t=>Math.max(0,Math.min(100,(t-W.a)/(W.b-W.a)*100));
  const paint=()=>{ sel.style.left=pct(c.s)+"%"; sel.style.width=(pct(c.e)-pct(c.s))+"%"; h1.style.left=pct(c.s)+"%"; h2.style.left=pct(c.e)+"%"; tm.textContent=`${ytFmt(c.s)} – ${ytFmt(c.e)}`; };
  const seek=(t,f)=>{ try{ ytP.seekTo(t,!!f); }catch(_){ } };
  const play=()=>{ seek(c.s,true); try{ ytP.playVideo(); }catch(_){ } };
  const tAt=ev=>{ const r=track.getBoundingClientRect(); return W.a+Math.max(0,Math.min(r.width,ev.clientX-r.left))/r.width*(W.b-W.a); };
  track.onpointerdown=ev=>{ ev.preventDefault(); const t=tAt(ev); drag= Math.abs(t-c.s)<=Math.abs(t-c.e)? "s" : "e"; try{ ytP.pauseVideo(); }catch(_){ } track.setPointerCapture(ev.pointerId); track.onpointermove(ev); };
  track.onpointermove=ev=>{ if(!drag) return; const t=tAt(ev); if(drag==="s") c.s=Math.max(0,Math.min(t,c.e-1)); else c.e=Math.max(t,c.s+1); paint(); ph.style.left=pct(drag==="s"?c.s:c.e)+"%"; const n=Date.now(); if(n-lastSeek>120){ lastSeek=n; seek(drag==="s"?c.s:c.e,false); } };
  const up=()=>{ if(!drag) return; const k=drag; drag=null; c.s=Math.round(c.s*10)/10; c.e=Math.round(c.e*10)/10; c.noTime=false; clipSave(c); win(); paint(); if(k==="s") play(); else { seek(Math.max(c.s,c.e-3),true); try{ ytP.playVideo(); }catch(_){ } } };
  track.onpointerup=up; track.onpointercancel=up;
  bPlay.onclick=()=>{ if(playing){ try{ ytP.pauseVideo(); }catch(_){ } } else play(); };
  bRate.onclick=()=>{ S.rate= S.rate===1? .75 : S.rate===.75? .5 : 1; bRate.textContent=S.rate+"x"; try{ ytP.setPlaybackRate(S.rate); }catch(_){ } };
  win(); paint();
  const startLoop=()=>{
    ytTimer=setInterval(()=>{ if(view.tab!=="yt" || !(ytState&&ytState.clip)){ ytStop(); return; } if(!ytP || !ytP.getCurrentTime || drag) return; const t=ytP.getCurrentTime();
      ph.style.left=pct(t)+"%"; if(playing && (t>=c.e || t<c.s-1)) seek(c.s,true); },100);
  };
  ytApi().then(()=>{ if(view.tab!=="yt" || !document.getElementById("ytplayer")) return;
    ytP=new YT.Player("ytplayer",{width:"100%",height:"100%",videoId:c.vid,playerVars:{start:Math.floor(c.s),controls:0,disablekb:1,fs:0,playsinline:1,rel:0,modestbranding:1,cc_load_policy:1,cc_lang_pref:"en",hl:"en",iv_load_policy:3},
      events:{ onReady:e=>{ try{ e.target.setPlaybackRate(S.rate); dur=e.target.getDuration()||0; win(); paint(); }catch(_){ } },
        onStateChange:e=>{ playing= e.data===1; bPlay.textContent= playing? "⏸ 멈춤" : "▶ 재생"; if(playing && !dur){ try{ dur=ytP.getDuration()||0; win(); paint(); }catch(_){ } } },
        onError:e=>{ fr.textContent=""; fr.append(el("p","yterr", e.data===101||e.data===150? "이 영상은 다른 곳에서 재생이 막혀 있어요." : "영상을 불러오지 못했어요.")); } }});
    startLoop(); });
}
function ytOpen(vid,start){ const old=ytVids().find(x=>x.vid===vid); const v={vid, title:(old&&old.title)||"유튜브 영상", at:Date.now(), lines: old? old.lines : []}; ytSave(v); ytState={vid, start:start||0}; go("yt");
  if(!old || old.title==="유튜브 영상") fetch("https://noembed.com/embed?url="+encodeURIComponent("https://www.youtube.com/watch?v="+vid)).then(r=>r.json()).then(j=>{ if(j && j.title){ const L=ytVids(); const y=L.find(x=>x.vid===vid); if(y){ y.title=j.title; store.set(YTK(),L); const h=document.querySelector(".yttitle"); if(h) h.textContent=j.title; } } }).catch(()=>{}); }
function ytSave(v){ const L=ytVids().filter(x=>x.vid!==v.vid); L.push(v); store.set(YTK(),L); }
const OCR_UI=/^(좋아요|싫어요|댓글|공유|리믹스|저장|오프라인 저장|클립|감사|구독|구독중|구독함|팔로우|팔로잉|메시지|원본 오디오|홈|쇼츠|Shorts|릴스|Reels|검색|탐색|프로필|나|Home|Subscribe|Subscribed|Follow|Following|Like|Dislike|Comments?|Share|Remix|Save|Download|Thanks|Original audio|Search|Explore|Profile|You|Send|더보기|more|LIVE|Sponsored|광고)$/i;
function ocrClean(t){ return String(t||"").split(/\n+/).map(x=>x.trim()).filter(x=>x.length>=2 && /[A-Za-z]{2}/.test(x) && !OCR_UI.test(x) && !/^[\d\s:.,%/·•|]+[천만억KMB]?(\s*(회|views?|likes?|comments?))?$/i.test(x) && !/^(\d{1,2}:\d{2})(\s|$)/.test(x) && !/^[\d.,]+\s*[천만억KMB]?$/.test(x) && !/(LTE|5G|Wi-?Fi)$/i.test(x)).map(x=>x.replace(/\s*(…|\.\.\.)\s*(더보기|more)\s*$/i,"").trim()).filter(Boolean).join("\n"); }
function ytSceneText(raw,drop){ const L=String(raw).split(/\n+/).map(x=>x.trim()); const vi=L.findIndex(x=>/조회수\s*[\d.,]+|[\d.,]+\s*[천만억KMB]?\s*(회|views)\b/i.test(x)); const skip=new Set((drop||[]).filter(Boolean).map(x=>x.toLowerCase()));
  const keep=L.filter((x,i)=>!(vi>=0 && (i===vi || i===vi+1)) && !skip.has(x.toLowerCase())); return ocrClean(keep.join("\n")); }
function igScreen(t){ t=String(t||""); if(/조회수|구독|subscribe|\bviews\b/i.test(t)) return null; const hits=new Set((t.match(/팔로우|follow|원본 오디오|original audio|릴스|reels|좋아요|댓글|공유|리믹스|instagram/gi)||[]).map(x=>x.toLowerCase())).size; if(hits<2) return null;
  const lines=t.split(/\n+/).map(x=>x.trim()); let acct=""; for(let i=0;i<lines.length;i++){ const m=lines[i].match(/^@?([a-z0-9._]{3,30})\s*[•·]?\s*(팔로우|Follow)?$/i); if(m && /[a-z]/.test(m[1]) && !OCR_UI.test(m[1]) && (m[2] || /팔로우|follow/i.test(lines[i+1]||"") || /[._\d]/.test(m[1]))){ acct=m[1]; break; } }
  return {acct}; }
function sceneAdd(o){ const d=new Date(); const c={id:Date.now()*1000+Math.floor(Math.random()*1000), kind:"scene", src:o.src||"화면", acct:o.acct||"", vid:"", title:"", text:o.text||"", s:0, e:0, at:o.at||d.toISOString()};
  const first=(c.text.split("\n").find(x=>x.split(/\s+/).length>=3)||c.text.split("\n")[0]||"").slice(0,80); c.title=first||`${c.src} 장면`; const L=clips(); L.push(c); store.set(CLK(),L); return c; }
function sceneText(text){ const box=el("div","panel sctext"); box.append(el("b","sch","화면 속 영어"), el("p","small muted","모르는 단어를 누르세요. 붙어 있는 단어를 이어서 누르면 표현으로 찾아 줘요."));
  const paras=scrParas(text); if(!paras.length){ box.append(el("p","muted small","읽힌 영어가 없어요.")); return box; }
  paras.forEach(line=>{ const wrap=el("div","scpara"); const row=el("p","scrline"); const toks=line.split(/\s+/); let sel=[]; const btns=[];
    const mbox=el("div","ytwbox"); const tr=el("p","scrtr","");
    const show=async()=>{ const words=sel.map(i=>btns[i].dataset.w); btns.forEach((b,i)=>{ if(b) b.classList.toggle("sel",sel.includes(i)); }); if(!words.length){ mbox.classList.remove("on"); return; } const w=words.join(" ");
      mbox.textContent=""; const hd=el("div","ytwh"); hd.append(el("b",null,w), speakBtn(w)); const mean=el("span","small muted","뜻 찾는 중…"); mbox.append(hd,mean); mbox.classList.add("on");
      const has=vocAll().some(x=>String(x.w).toLowerCase()===w.toLowerCase()); const ab=el("button","scradd"+(has?" done":""), has? "✓ 단어장에 있어요" : "+ 단어장"); ab.type="button"; ab.disabled=has; ab.onclick=()=>{ if(vocQuickAdd(w, w.split(" ").length>=5)){ ab.textContent="✓ 담았어요"; ab.disabled=true; ab.classList.add("done"); } }; hd.append(ab);
      const r=await vocLookup(w).catch(()=>({})); if(sel.map(i=>btns[i].dataset.w).join(" ")===w) mean.textContent=(r&&r.ko)||"뜻을 찾지 못했어요"; };
    toks.forEach(tok=>{ const m=tok.match(/^([^A-Za-z]*)([A-Za-z][A-Za-z'’-]*[A-Za-z]|[A-Za-z])([^A-Za-z]*)$/); if(!m){ row.append(el("span","scrw plain",tok)); btns.push(null); return; }
      const i=btns.length; const b=el("button","scrw",tok); b.type="button"; b.dataset.w=m[2].replace(/’/g,"'"); btns.push(b);
      b.onclick=()=>{ if(sel.includes(i)){ sel= (i===sel[0]||i===sel[sel.length-1])? sel.filter(x=>x!==i) : [i]; } else if(sel.length && (i===sel[0]-1 || i===sel[sel.length-1]+1)){ sel.push(i); sel.sort((a,b)=>a-b); } else sel=[i]; show(); };
      row.append(b); });
    wrap.append(row,tr,mbox); if(line.split(/\s+/).length>=2){ const TR=store.get("bandup-tr",{}); if(TR[line]) tr.textContent=TR[line]; else trOne(line).then(k=>{ tr.textContent=k||""; }); }
    box.append(wrap); });
  return box; }
function renderScene(app,c){
  const back=el("button","back","‹ 내 클립"); back.type="button"; back.onclick=()=>{ ytState=null; render(); }; app.append(back);
  const hd=el("div","schead"); hd.append(el("span","scsrc",`📸 ${c.src}${c.acct? " · @"+c.acct : ""}`), el("span","small muted",new Date(c.at).toLocaleString("ko-KR",{month:"numeric",day:"numeric",hour:"2-digit",minute:"2-digit"}))); app.append(hd);
  app.append(sceneText(c.text));
  const foot=el("div","clfoot"); const op=el("a","cllink", c.acct? "인스타에서 계정 열기" : ""); if(c.acct){ op.href=`https://www.instagram.com/${c.acct}/`; op.target="_blank"; op.rel="noopener"; }
  const del=el("button","cllink","지우기"); del.type="button"; del.onclick=()=>{ store.set(CLK(),clips().filter(x=>x.id!==c.id)); ytState=null; render(); }; foot.append(op,del); app.append(foot); }
function ytStop(){ clearInterval(ytTimer); ytTimer=null; try{ if(ytP) ytP.destroy(); }catch(_){ } ytP=null; }
function renderYt(app){
  ytStop();
  if(ytState && ytState.clip){ const c=clips().find(x=>x.id===ytState.clip); if(c) return c.kind==="scene"? renderScene(app,c) : renderClip(app,c); ytState=null; }
  if(ytState && ytState.vid){ const v=ytVids().find(x=>x.vid===ytState.vid); if(v) return renderYtPlayer(app,v); ytState=null; }
  const back=el("button","back","‹ 홈"); back.type="button"; back.onclick=()=>go("home"); app.append(back);
  pageHead(app,"영상으로 공부",null);
  { const f=el("form","ytsearch"); const i=el("input","txin"); i.type="search"; i.placeholder="🔎 유튜브 검색 (예: daily english vlog)"; i.value=ytFind.q; i.enterKeyHint="search"; const b=el("button","btn primary","검색"); b.type="submit"; f.append(i,b); app.append(f);
    f.onsubmit=async e=>{ e.preventDefault(); const q=i.value.trim(); if(!q) return; i.blur(); ytFind={q,res:null,busy:true,err:""}; render();
      const r=await ytSearchList(q); ytFind.busy=false; ytFind.res=r||[]; ytFind.err= r? "" : "검색이 잠시 안 돼요. 조금 뒤에 다시 해 주세요."; if(view.tab==="yt" && !(ytState&&(ytState.vid||ytState.clip))) render(); };
    if(ytFind.busy) app.append(el("p","muted small ytempty","검색 중…"));
    else if(ytFind.err) app.append(el("p","small txmsg",ytFind.err));
    else if(ytFind.res){ if(!ytFind.res.length) app.append(el("p","muted small ytempty","결과가 없어요."));
      else { const box=el("div","box ytlist ytres"); ytFind.res.forEach(v=>{ const r=el("div","ytrow"); const im=el("img","ytthumb"); im.src=`https://i.ytimg.com/vi/${v.id}/mqdefault.jpg`; im.alt=""; im.loading="lazy"; const t=el("div","mst"); t.append(el("b",null,v.title), el("span",null,[v.by, v.d? ytFmt(v.d) : ""].filter(Boolean).join(" · "))); r.append(im,t); r.onclick=()=>{ if(!ytVids().some(x=>x.vid===v.id)) ytSave({vid:v.id,title:v.title,at:Date.now(),lines:[]}); ytOpen(v.id); }; box.append(r); });
        const cl=el("button","cllink","검색 닫기"); cl.type="button"; cl.onclick=()=>{ ytFind={q:"",res:null,busy:false,err:""}; render(); }; app.append(box,cl); } } }
  const thumbRow=(vid,title,sub,on,thumb)=>{ const r=el("div","ytrow"); const im=el("img","ytthumb"); im.src= thumb!==undefined? (thumb||"icons/icon-192.png") : `https://i.ytimg.com/vi/${vid}/mqdefault.jpg`; im.alt=""; im.loading="lazy"; const t=el("div","mst"); t.append(el("b",null,title), el("span",null,sub)); r.append(im,t); r.onclick=on; return r; };
  const C=clips().slice().reverse();
  app.append(el("h2","sec-t",`✂️ 내 클립`));
  if(C.length){ const box=el("div","box ytlist"); C.forEach(c=>box.append(thumbRow(c.vid,c.title,c.kind==="scene"? `📸 ${c.src||"화면"}${c.acct? " · @"+c.acct : ""}` : `${ytFmt(c.s)} – ${ytFmt(c.e)}`,()=>{ ytState={clip:c.id}; render(); window.scrollTo(0,0); }, c.kind==="scene"? "" : undefined))); app.append(box); }
  else app.append(el("p","muted small ytempty", D.inbox? "유튜브나 릴스를 보다가 폰 뒷면을 톡톡 치면 그 장면이 여기 저장돼요." : "영상에서 ✂️를 누르면 그 장면이 여기 저장돼요."));
  const V=ytVids().slice().sort((a,b)=>b.at-a.at);
  if(V.length){ app.append(el("h2","sec-t","최근 본 영상")); const box=el("div","box ytlist"); V.slice(0,10).forEach(v=>box.append(thumbRow(v.vid,v.title,"",()=>{ ytState={vid:v.vid}; render(); window.scrollTo(0,0); }))); app.append(box); }
  if(D.inbox){ const sh=el("details","ytmore ytset"); sh.append(el("summary",null,"뒷면 톡톡 설정 방법"));
    const ol=el("ol","ibsteps"); for(const t of ["어제 만든 '화면 저장' 단축어를 그대로 써요. (없으면 단축어 앱 → ＋ → ① 스크린샷 찍기 ② 이미지에서 텍스트 추출 ③ URL 콘텐츠 가져오기: 아래 URL, 방법 POST, JSON 필드 p_txt = '이미지에서 추출한 텍스트')","설정 → 손쉬운 사용 → 터치 → 뒷면 탭 → 이중 탭이나 삼중 탭 → 그 단축어","치고 나서 밴드업이 바로 열리게 하려면: 단축어 맨 아래에 동작 'URL 열기' 추가 → 아래 '밴드업 주소' 붙여 넣기. (사파리로 열려요)","유튜브는 영상 아래 제목과 재생 바가 보일 때, 릴스는 자막이 화면에 떠 있을 때 치세요."]) ol.append(el("li",null,t));
    sh.append(ol, copyRow("URL", SB_URL+"/rest/v1/rpc/bu_save?apikey="+SB_KEY), copyRow("밴드업 주소", location.href.split("#")[0].split("?")[0])); app.append(sh); }
}
function renderYtPlayer(app,v){
  const S=ytState; S.i=S.i??-1; S.loop=null; S.ko=S.ko??true; S.rate=S.rate||1;
  const back=el("button","back","‹ 영상 목록"); back.type="button"; back.onclick=()=>{ ytStop(); ytState=null; render(); }; app.append(back);
  const stick=el("div","ytstick"); const fr=el("div","ytframe"); const host=el("div"); host.id="ytplayer"; fr.append(host); stick.append(fr);
  const cur=el("div","ytcur"); const cen=el("p","ytcen",""); const cko=el("p","ytcko",""); const wbox=el("div","ytwbox"); cur.append(cen,cko,wbox);
  const ctl=el("div","ytctl"); const B=(t,lab)=>{ const b=el("button","ytb",t); b.type="button"; b.setAttribute("aria-label",lab); return b; };
  const bPrev=B("⏮","이전 문장"), bLoop=B("🔁","이 문장 반복"), bNext=B("⏭","다음 문장"), bRate=B(S.rate===1?"1x":S.rate+"x","속도"), bKo=B("한글","한국어 자막 켜기/끄기")
  const bClip=B("✂️","여기서 클립 만들기"); bClip.onclick=()=>{ let t=0; try{ t=ytP.getCurrentTime()||0; }catch(_){ } const cl=clipAdd({vid:v.vid,title:v.title,t:Math.max(t,1)}); try{ ytP.pauseVideo(); }catch(_){ } ytStop(); ytState={clip:cl.id}; render(); window.scrollTo(0,0); };
  bKo.classList.toggle("on",S.ko); ctl.append(bPrev,bLoop,bNext,bRate,bKo,bClip); stick.append(cur,ctl); app.append(stick);
  app.append(el("p","yttitle",v.title));
  const L=v.lines; const rows=[];
  const trQ=[]; let trBusy=false; const trPump=async()=>{ if(trBusy) return; trBusy=true; while(trQ.length){ const i=trQ.shift(); if(L[i].ko) continue; const k=await trOne(L[i].text); if(k){ L[i].ko=k; const r=rows[i]; if(r) r.querySelector(".ytko").textContent=k; if(i===S.i) cko.textContent=S.ko? k : ""; } } trBusy=false; };
  const want=i=>{ if(i<0||!L[i]) return; const TR=store.get("bandup-tr",{}); if(TR[L[i].text]){ L[i].ko=TR[L[i].text]; return; } if(!trQ.includes(i)) trQ.push(i); trPump(); };
  const showWord=async w=>{ wbox.textContent=""; const hd=el("div","ytwh"); hd.append(el("b",null,w), speakBtn(w)); const mean=el("span","small muted","뜻 찾는 중…"); wbox.append(hd,mean); wbox.classList.add("on");
    const r=await vocLookup(w).catch(()=>({})); mean.textContent=(r&&r.ko)||"뜻을 찾지 못했어요";
    const has=vocAll().some(x=>String(x.w).toLowerCase()===w.toLowerCase()); const ab=el("button","scradd"+(has?" done":""), has? "✓ 단어장에 있어요" : "+ 단어장"); ab.type="button"; ab.disabled=has; ab.onclick=()=>{ if(vocQuickAdd(w,false)){ ab.textContent="✓ 담았어요"; ab.disabled=true; ab.classList.add("done"); } }; hd.append(ab); };
  const paintCur=()=>{ const ln=L[S.i]; cen.textContent=""; wbox.textContent=""; wbox.classList.remove("on");
    if(!L.length){ cen.append(el("span","small muted","영상 안에 영어 자막이 나와요. '한글'을 누르면 한국어 자막으로 바뀌어요. 스크립트를 넣으면 문장별 번역·반복·담기도 돼요.")); cko.textContent=""; return; }
    if(!ln){ cen.append(el("span","small muted","▶ 재생하면 자막이 여기 나와요")); cko.textContent=""; return; }
    for(const tok of ln.text.split(" ")){ const m=tok.match(/^([^A-Za-z]*)([A-Za-z][A-Za-z'’-]*[A-Za-z]|[A-Za-z])([^A-Za-z]*)$/); if(!m){ cen.append(document.createTextNode(tok+" ")); continue; }
      const b=el("button","ytw",tok); b.type="button"; b.onclick=()=>{ try{ ytP.pauseVideo(); }catch(_){ } showWord(m[2].replace(/’/g,"'")); }; cen.append(b, document.createTextNode(" ")); }
    cko.textContent= S.ko? (ln.ko||"") : ""; want(S.i); want(S.i+1); want(S.i+2); };
  const setI=(i,scroll)=>{ if(i===S.i) return; if(rows[S.i]) rows[S.i].classList.remove("on"); S.i=i; if(rows[i]){ rows[i].classList.add("on"); if(scroll && lst){ const r=rows[i]; const top=r.offsetTop-lst.offsetTop-lst.clientHeight/3; lst.scrollTo({top, behavior:"smooth"}); } } paintCur(); bLoop.classList.toggle("on", S.loop!=null && S.loop===i); };
  const idxAt=t=>{ let lo=0, hi=L.length-1, ans=-1; while(lo<=hi){ const m=(lo+hi)>>1; if(L[m].t<=t+.15){ ans=m; lo=m+1; } else hi=m-1; } return ans; };
  const seekI=i=>{ if(!L[i] || !ytP) return; try{ ytP.seekTo(Math.max(0,L[i].t-.15),true); ytP.playVideo(); }catch(_){ } setI(i,true); };
  bPrev.onclick=()=>{ if(!L.length) return; const t=ytP&&ytP.getCurrentTime? ytP.getCurrentTime() : 0; let i=S.i; if(i>=0 && t-L[i].t<1.2) i--; seekI(Math.max(0,i)); };
  bNext.onclick=()=>{ if(L.length) seekI(Math.min(L.length-1,S.i+1)); };
  bLoop.onclick=()=>{ if(S.i<0) return; S.loop= S.loop===S.i? null : S.i; bLoop.classList.toggle("on",S.loop!=null); if(S.loop!=null) seekI(S.loop); toast(S.loop!=null? "🔁 이 문장을 계속 반복해요" : "반복 끔",true); };
  bRate.onclick=()=>{ S.rate= S.rate===1? .75 : S.rate===.75? .5 : 1; bRate.textContent=S.rate+"x"; try{ ytP.setPlaybackRate(S.rate); }catch(_){ } };
  const ccSet=()=>{ if(L.length || !ytP || !ytP.setOption) return; try{ ytP.loadModule && ytP.loadModule("captions"); ytP.setOption("captions","track", S.ko? {languageCode:"en", translationLanguage:{languageCode:"ko"}} : {languageCode:"en"}); }catch(_){ } };
  if(!L.length){ S.ko=false; bKo.classList.remove("on"); [bPrev,bLoop,bNext].forEach(b=>b.style.display="none"); bClip.textContent="✂️ 여기서 클립"; }
  bKo.onclick=()=>{ S.ko=!S.ko; ccSet(); bKo.classList.toggle("on",S.ko); paintCur(); document.querySelectorAll(".ytko").forEach(x=>x.classList.toggle("off",!S.ko)); };
  let lst=null;
  if(L.length){ lst=el("div","ytlst"); const io=("IntersectionObserver" in window)? new IntersectionObserver(es=>es.forEach(e=>{ if(e.isIntersecting) want(+e.target.dataset.i); }),{root:lst}) : null;
    const TR=store.get("bandup-tr",{});
    L.forEach((ln,i)=>{ if(!ln.ko && TR[ln.text]) ln.ko=TR[ln.text]; const r=el("div","ytrowl"); r.dataset.i=i; const tm=el("span","yttm",ytFmt(ln.t)); const tx=el("div","yttx"); tx.append(el("span","yten",ln.text), el("span","ytko"+(S.ko?"":" off"),ln.ko||""));
      r.append(tm,tx); r.onclick=()=>seekI(i); rows.push(r); lst.append(r); if(io) io.observe(r); });
    app.append(lst); }
  const more=el("details","ytmore"); more.append(el("summary",null, L.length? "자막 다시 붙여 넣기" : "📋 자막(스크립트) 붙여 넣기")); const ta=el("textarea","msinp ytta"); ta.rows=5; ta.placeholder="0:00\nHey guys…"; const sb=el("button","btn","자막 넣기"); sb.type="button"; const sm=el("p","small txmsg","");
  sb.onclick=()=>{ const segs=ytParse(ta.value); if(!segs.length){ sm.textContent="시간(0:05 같은)이 있는 스크립트를 붙여 넣어 주세요."; return; } v.lines=ytMerge(segs); ytSave(v); S.i=-1; render(); };
  more.append(ta,sb,sm); app.append(more);
  paintCur();
  ytApi().then(()=>{ if(view.tab!=="yt" || !document.getElementById("ytplayer")) return;
    const st0=Math.max(0,Math.floor((S.start||0)-2)); S.start=0;
    ytP=new YT.Player("ytplayer",{width:"100%",height:"100%",videoId:v.vid,playerVars:{start:st0,playsinline:1,rel:0,modestbranding:1,cc_load_policy:L.length?0:1,cc_lang_pref:"en",hl:"en",iv_load_policy:3},
      events:{ onReady:e=>{ try{ e.target.setPlaybackRate(S.rate); }catch(_){ } },
        onStateChange:e=>{ if(e.data===1 && !L.length && !S.cc){ S.cc=1; ccSet(); } },
        onError:e=>{ const c=e.data; fr.textContent=""; fr.append(el("p","yterr", c===101||c===150? "이 영상은 올린 사람이 다른 곳에서 재생하지 못하게 막아 두었어요. 다른 영상을 골라 주세요." : "영상을 불러오지 못했어요. 링크를 확인해 주세요.")); } }});
    ytTimer=setInterval(()=>{ if(view.tab!=="yt" || !document.getElementById("ytplayer") && !document.querySelector(".ytframe iframe")){ ytStop(); return; }
      if(!ytP || !ytP.getCurrentTime || !L.length) return; const t=ytP.getCurrentTime();
      if(S.loop!=null && L[S.loop]){ const end=L[S.loop+1]? L[S.loop+1].t : L[S.loop].t+6; if(t>=end-.05 || t<L[S.loop].t-1){ try{ ytP.seekTo(Math.max(0,L[S.loop].t-.15),true); }catch(_){ } return; } }
      const i=idxAt(t); if(i!==S.i) setI(i,true); },200); });
}



