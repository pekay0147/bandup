/* ---------- 공부 기록 옮기기 (계정 없이 새 폰으로) ---------- */
const TX_MERGE={myvoc:"voc", days:"set", cbm:"set", qbm:"qbm", vochide:"set", poddone:"set", mycards:"arr", clips:"byid", screens:"byid", yt:"byvid"};
function txKeys(){ const out=[]; try{ for(let i=0;i<localStorage.length;i++){ const k=localStorage.key(i); if(k && k.startsWith("bandup-") && k.endsWith("-"+slug) && !k.startsWith("bandup-stat-") && !k.startsWith("bandup-mtsave-")) out.push(k); } }catch(_){ } return out; }
async function txPack(){ const data={}; for(const k of txKeys()) data[k.slice(7,-(slug.length+1))]=store.get(k,null);
  const json=JSON.stringify({v:1,slug,at:Date.now(),data}); let bytes=new TextEncoder().encode(json), z="0";
  try{ if(window.CompressionStream){ bytes=new Uint8Array(await new Response(new Blob([bytes]).stream().pipeThrough(new CompressionStream("gzip"))).arrayBuffer()); z="1"; } }catch(_){ }
  let bin=""; for(let i=0;i<bytes.length;i+=8192) bin+=String.fromCharCode.apply(null,bytes.subarray(i,i+8192)); return "BANDUP"+z+":"+btoa(bin); }
async function txUnpack(code){ const m=String(code||"").replace(/\s+/g,"").match(/BANDUP([01]):([A-Za-z0-9+/=]+)/); if(!m) throw new Error("코드 형식이 달라요");
  const bin=atob(m[2]); let bytes=new Uint8Array(bin.length); for(let i=0;i<bin.length;i++) bytes[i]=bin.charCodeAt(i);
  if(m[1]==="1") bytes=new Uint8Array(await new Response(new Blob([bytes]).stream().pipeThrough(new DecompressionStream("gzip"))).arrayBuffer());
  return JSON.parse(new TextDecoder().decode(bytes)); }
function txMerge(pack){ let n=0; for(const [name,val] of Object.entries(pack.data||{})){ if(val==null) continue; const k=`bandup-${name}-${slug}`; const cur=store.get(k,null); const mode=TX_MERGE[name]; let out;
    if(cur==null) out=val;
    else if(mode==="voc"){ const seen=new Set(cur.map(x=>String(x.w).toLowerCase())); out=[...cur]; for(const x of val) if(!seen.has(String(x.w).toLowerCase())){ out.push(x); seen.add(String(x.w).toLowerCase()); } }
    else if(mode==="set"||mode==="arr"){ const key=x=>typeof x==="object"? JSON.stringify(x) : String(x); const seen=new Set(cur.map(key)); out=[...cur]; for(const x of val) if(!seen.has(key(x))){ out.push(x); seen.add(key(x)); } if(name==="days") out.sort(); }
    else if(mode==="sent"){ const seen=new Set(cur.map(x=>String(x.en).toLowerCase())); out=[...cur, ...val.filter(x=>!seen.has(String(x.en).toLowerCase()))]; }
    else if(mode==="byid"||mode==="byvid"){ const k= mode==="byid"? (x=>String(x&&x.id)) : (x=>String(x&&x.vid)); const m=new Map(cur.map(x=>[k(x),x])); for(const x of (Array.isArray(val)?val:[])) m.set(k(x),x); out=[...m.values()]; if(mode==="byid") out.sort((a,b)=>(a.id>b.id)-(a.id<b.id)); }
    else if(mode==="qbm"){ const seen=new Set(cur.map(x=>x.q)); out=[...cur, ...val.filter(x=>!seen.has(x.q))]; }
    else if(cur && val && typeof cur==="object" && typeof val==="object" && !Array.isArray(cur)){ out={...cur}; for(const [kk,vv] of Object.entries(val)){ const c=out[kk]; const t=x=>x&&typeof x==="object"? String(x.last||x.at||x.t||x.d||"")+"|"+String(1e6+(x.reviews||0)) : ""; if(c==null || t(vv)>t(c)) out[kk]=vv; } }
    else out=val;
    store.set(k,out); n++; } return n; }
/* ---------- 계정 · 클라우드 저장 (Supabase) ---------- */
const CAP_LINK="https://www.icloud.com/shortcuts/a034d02d908b4729b7f1854081444002";
const SB_URL="https://qbqttaqipapmeutdrvdc.supabase.co", SB_KEY="eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InFicXR0YXFpcGFwbWV1dGRydmRjIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTQyNjEyNTEsImV4cCI6MjEwOTgzNzI1MX0.5Cd_ytAu7Vz4PNCEoXxkXkEL_aOmvrBYcLm5uYxgRwU";
const SB_AUTH="bandup-auth";
function cloudSess(){ return store.get(SB_AUTH,null); }
function cloudSave(r){ const se={at:r.access_token, rt:r.refresh_token, exp:Date.now()+((r.expires_in||3600)-60)*1000, uid:r.user&&r.user.id, email:r.user&&r.user.email}; try{ localStorage.setItem(SB_AUTH,JSON.stringify(se)); }catch(_){ } return se; }
async function sbAuth(path,body){ const r=await fetch(SB_URL+"/auth/v1/"+path,{method:"POST",headers:{apikey:SB_KEY,"Content-Type":"application/json"},body:JSON.stringify(body)}); const j=await r.json().catch(()=>({})); if(!r.ok) throw new Error(j.msg||j.error_description||j.message||("오류 "+r.status)); return j; }
async function cloudToken(){ let se=cloudSess(); if(!se) return null; if(Date.now()>se.exp){ try{ se=cloudSave(await sbAuth("token?grant_type=refresh_token",{refresh_token:se.rt})); }catch(e){ return null; } } return se; }
async function sbRest(path,opt){ const se=await cloudToken(); if(!se) throw new Error("로그인이 필요해요"); const r=await fetch(SB_URL+"/rest/v1/"+path,{...opt,headers:{apikey:SB_KEY,Authorization:"Bearer "+se.at,"Content-Type":"application/json",...((opt||{}).headers||{})}}); if(!r.ok){ const t=await r.text(); throw new Error(t||("오류 "+r.status)); } const t=await r.text(); return t? JSON.parse(t) : null; }
const cloudDirty=new Set(); let cloudTimer=null, cloudBusy=false, cloudPulling=false, cloudLast=0, cloudErr="";
function cloudKeyOk(k){ return D && D.cloud && k && k.startsWith("bandup-") && k.endsWith("-"+slug) && !k.startsWith("bandup-stat-") && !k.startsWith("bandup-mtsave-"); }
window.__bsSet=k=>{ if(cloudPulling || !cloudKeyOk(k) || !cloudSess()) return; cloudDirty.add(k); clearTimeout(cloudTimer); cloudTimer=setTimeout(cloudPush,2500); };
async function cloudPush(){ if(cloudBusy || !cloudDirty.size) return; const se=cloudSess(); if(!se) return; cloudBusy=true; const ks=[...cloudDirty]; cloudDirty.clear();
  try{ const now=new Date().toISOString(); await sbRest("progress?on_conflict=user_id,k",{method:"POST",headers:{Prefer:"resolution=merge-duplicates,return=minimal"},body:JSON.stringify(ks.map(k=>({user_id:se.uid,k,v:store.get(k,null),updated_at:now})))}); cloudLast=Date.now(); cloudErr=""; }
  catch(e){ ks.forEach(k=>cloudDirty.add(k)); cloudErr="저장하지 못했어요. 인터넷 연결을 확인해 주세요."; }
  cloudBusy=false; if(cloudDirty.size){ clearTimeout(cloudTimer); cloudTimer=setTimeout(cloudPush,5000); } }
async function cloudSync(full){ if(!D || !D.cloud || !cloudSess()) return false; let changed=false;
  try{ const rows=await sbRest("progress?select=k,v&k=like.*-"+encodeURIComponent(slug),{method:"GET"}); const data={};
    for(const r of rows||[]) if(cloudKeyOk(r.k)) data[r.k.slice(7,-(slug.length+1))]=r.v;
    const before=txKeys().map(k=>localStorage.getItem(k)).join("|");
    cloudPulling=true; try{ txMerge({data}); } finally{ cloudPulling=false; }
    changed=before!==txKeys().map(k=>localStorage.getItem(k)).join("|");
    const have=new Set(Object.keys(data).map(n=>`bandup-${n}-${slug}`)); for(const k of txKeys()){ if(full || changed || !have.has(k)) cloudDirty.add(k); }
    await cloudPush(); cloudLast=Date.now(); cloudErr=""; }
  catch(e){ cloudErr="동기화하지 못했어요. 잠시 후 다시 시도해 주세요."; }
  return changed; }
function cloudBoot(){ if(!D || !D.cloud || !cloudSess()) return; cloudSync(false).then(ch=>{ if(ch){ try{ srs=store.get(`bandup-srs-${slug}`,srs); }catch(_){ } location.reload(); } });
  let lastPull=Date.now(); document.addEventListener("visibilitychange",()=>{ if(document.visibilityState==="hidden"){ cloudPush(); return; } if(Date.now()-lastPull<60000) return; lastPull=Date.now(); cloudSync(false).then(ch=>{ if(ch && !MT && !REC) location.reload(); }); }); }
function renderCloud(app){
  const se=cloudSess(); const p=el("div","panel txbox");
  if(!se && D.pub){ pubButtons(p); app.append(p); return; }
  if(!se){
    p.append(el("b",null,"이메일로 로그인"), el("p","small muted","로그인하면 단어장, 복습 일정, 북마크, 공부한 날이 자동으로 저장돼요. 폰을 바꿔도 같은 이메일로 로그인하면 그대로 이어져요."));
    const ie=el("input","txin"); ie.type="email"; ie.placeholder="이메일"; ie.autocomplete="email"; ie.autocapitalize="off";
    const ip=el("input","txin"); ip.type="password"; ip.placeholder="비밀번호 (6자 이상)"; ip.autocomplete="current-password";
    const msg=el("p","small txmsg",""); const row=el("div","acts arrows");
    const bIn=el("button","btn primary","로그인"); bIn.type="button"; const bUp=el("button","nav","처음이에요 · 가입"); bUp.type="button";
    const act=async up=>{ const em=ie.value.trim(), pw=ip.value; if(!/^\S+@\S+\.\S+$/.test(em)){ msg.textContent="이메일을 확인해 주세요."; return; } if(pw.length<6){ msg.textContent="비밀번호는 6자 이상이에요."; return; }
      bIn.disabled=bUp.disabled=true; msg.textContent= up? "가입하는 중…" : "로그인하는 중…";
      try{ const r= up? await sbAuth("signup",{email:em,password:pw}) : await sbAuth("token?grant_type=password",{email:em,password:pw});
        if(!r.access_token){ msg.textContent="가입 확인 메일을 확인해 주세요."; bIn.disabled=bUp.disabled=false; return; }
        cloudSave(r); msg.textContent="기록을 맞추는 중…"; await cloudSync(true); location.reload(); }
      catch(e){ const t=String(e.message||""); msg.textContent= /Invalid login/i.test(t)? "이메일이나 비밀번호가 맞지 않아요." : /already registered/i.test(t)? "이미 가입된 이메일이에요. 로그인을 눌러 주세요." : ("문제가 생겼어요: "+t); bIn.disabled=bUp.disabled=false; } };
    bIn.onclick=()=>act(false); bUp.onclick=()=>act(true); ip.onkeydown=e=>{ if(e.key==="Enter") act(false); };
    row.append(bUp,bIn); p.append(ie,ip,row,msg); app.append(p); return;
  }
  p.append(el("b",null,"☁️ 자동 저장 중"), el("p","small muted",`${se.email||"로그인한"} 계정에 공부 기록이 자동으로 저장돼요. 다른 폰에서도 같은 ${D.pub?"계정으":"이메일"}로 로그인하면 이어서 공부할 수 있어요.`));
  const st=el("p","small txmsg", cloudErr || (cloudLast? `마지막 저장: ${new Date(cloudLast).toLocaleTimeString("ko-KR",{hour:"2-digit",minute:"2-digit"})}` : ""));
  const row=el("div","acts arrows"); const bS=el("button","btn primary","지금 동기화"); bS.type="button";
  bS.onclick=async()=>{ bS.disabled=true; st.textContent="동기화하는 중…"; const ch=await cloudSync(true); if(ch){ location.reload(); return; } st.textContent= cloudErr || "최신 상태예요."; bS.disabled=false; };
  const bO=el("button","nav","로그아웃"); bO.type="button"; bO.onclick=async()=>{ await cloudPush(); try{ await fetch(SB_URL+"/auth/v1/logout",{method:"POST",headers:{apikey:SB_KEY,Authorization:"Bearer "+se.at}}); }catch(_){ } try{ localStorage.removeItem(SB_AUTH); }catch(_){ } render(); };
  row.append(bO,bS); p.append(row,st);
  const del=el("button","linkbtn txdel","계정 삭제"); del.type="button";
  del.onclick=async()=>{ if(!del.classList.contains("sure")){ del.classList.add("sure"); del.textContent="정말 삭제할까요? 서버에 저장된 기록이 모두 지워져요. 한 번 더 누르면 삭제돼요."; return; }
    del.disabled=true; try{ await sbRest("rpc/delete_my_account",{method:"POST",body:"{}"}); try{ localStorage.removeItem(SB_AUTH); }catch(_){ } st.textContent="계정을 삭제했어요. 이 폰의 기록은 그대로 남아 있어요."; setTimeout(render,1500); }
    catch(e){ st.textContent="삭제하지 못했어요. 잠시 후 다시 시도해 주세요."; del.disabled=false; } };
  p.append(del); app.append(p);
}
function renderGate(app){
  const w=el("div","gate");
    w.append(el("h1","gate-t","로그인하고 시작해요"), el("p","gate-s","단어장, 복습, 모의고사 기록이 계정에 저장돼서 폰을 바꿔도 그대로 이어져요."));
  app.append(w); renderCloud(app);
  const bx=app.querySelector(".txbox"); if(bx){ bx.querySelector("b")?.remove(); bx.querySelector("p.small.muted")?.remove(); }
}
/* ---------- 어디서든 저장 (inbox) ---------- */
let inboxBusy=false, inboxLast=0;
const IS_MOBILE=/iPhone|iPad|iPod|Android/i.test(navigator.userAgent||"") || (navigator.maxTouchPoints>1 && /Macintosh/.test(navigator.userAgent||""));
function capGo(kind,id){ if(kind==="screen"){ scrSel=[]; go("screens"); } else { if(!clips().some(x=>x.id===id)) return; ytStop(); ytState={clip:id}; go("yt"); } window.scrollTo(0,0); }
function capPending(){ try{ const j=JSON.parse(sessionStorage.getItem("bandup-jump")||"null"); sessionStorage.removeItem("bandup-jump"); if(j && Date.now()-j.t<20000) capGo(j.kind,j.id); }catch(_){ } }
function capJump(kind,id){ if(["cards","review","mock","words","profile"].includes(view.tab)) return; try{ sessionStorage.setItem("bandup-jump",JSON.stringify({kind,id,t:Date.now()})); }catch(_){ } setTimeout(()=>{ if(kind==="screen"){ scrSel=[]; go("screens"); } else { ytStop(); ytState={clip:id}; go("yt"); } window.scrollTo(0,0); },250); }
async function inboxPull(force){ if(!D || !D.inbox || inboxBusy || (!IS_MOBILE && !force)) return; inboxBusy=true; inboxLast=Date.now(); let rows=null;
  try{ const r=await fetch(SB_URL+"/rest/v1/rpc/bu_take",{method:"POST",headers:{apikey:SB_KEY,Authorization:"Bearer "+SB_KEY,"Content-Type":"application/json"},body:JSON.stringify({p_token:D.inbox})}); if(r.ok) rows=await r.json(); }catch(_){ }
  if(!rows || !rows.length){ inboxBusy=false; return; }
  const key=`bandup-myvoc-${slug}`; const mine=store.get(key,[]); const have=new Set(vocAll().map(x=>String(x.w).toLowerCase())); const added=[];
  { const yv=[]; rows=rows.filter(r=>{ const t=String(r.txt||"").trim(); const id=D.yt && /youtu\.?be/i.test(t) && t.split(/\s+/).length<=12? ytId(t) : null; if(id){ yv.push(id); return false; } return true; });
    if(yv.length){ const last=yv[yv.length-1]; yv.forEach(id=>{ if(!ytVids().some(x=>x.vid===id)) ytSave({vid:id,title:"유튜브 영상",at:Date.now(),lines:[]}); }); toast("🎬 공유한 영상을 열어요",true); setTimeout(()=>ytOpen(last),300); } }
  const scr=store.get(`bandup-screens-${slug}`,[]); let nscr=0, nsent=0;
  let lastScene=null; { let ni=0; rows=rows.filter(r=>{ const t=String(r.txt||""); const g=D.yt && /\n/.test(t.trim())? igScreen(t) : null; if(g){ lastScene=sceneAdd({src:"인스타 릴스",acct:g.acct,text:ocrClean(t).split("\n").filter(x=>!g.acct || x.replace(/^@/,"").toLowerCase()!==g.acct.toLowerCase()).join("\n"),at:r.created_at}); ni++; return false; } return true; });
    if(ni){ toast(`📸 릴스 장면 ${ni}개를 내 클립에 저장했어요`,true); if(lastScene) capJump("clip",lastScene.id); } }
  const yts=[]; rows=rows.filter(r=>{ const t=String(r.txt||""); const ys=D.yt && /\n/.test(t.trim())? ytScreen(t) : null; if(ys){ yts.push({...ys, r}); return false; } return true; });
  if(yts.length){ toast(`✂️ 유튜브 클립 ${yts.length}개 저장하는 중…`,true);
    (async()=>{ const cache={}; let ok=0, miss=0, noTime=0, lastC=null;
      for(const y of yts){ const f= cache[y.q]!==undefined? cache[y.q] : (cache[y.q]=await ytSearch(y.q));
        if(f && f.id){ if(!ytVids().some(x=>x.vid===f.id)) ytSave({vid:f.id,title:f.title||y.q,at:Date.now(),lines:[]}); lastC=clipAdd({vid:f.id,title:f.title||y.q,t:y.start,at:y.r.created_at,text:ytSceneText(String(y.r.txt||""),[f.title,y.q])}); ok++; if(!y.start) noTime++; }
        else { lastC=sceneAdd({src:"유튜브",text:ocrClean(String(y.r.txt||"")),at:y.r.created_at}); miss++; } }
      if(ok) toast(`✂️ 클립 ${ok}개 저장했어요`+(noTime? ` (${noTime}개는 시간을 못 읽어서 처음부터)` : "")+" · 🎬 영상으로 공부",true); if(miss) toast(`영상은 못 찾아서 화면 글만 ${miss}개 저장했어요`,false);
      if(lastC) capJump("clip",lastC.id); })(); }
  rows=rows.filter(r=>{ const t=String(r.txt||""); if(/\n/.test(t.trim()) || t.trim().split(/\s+/).length>25){ scr.push({id:Date.now()+Math.random(),at:r.created_at,text:t}); nscr++; return false; } return true; });
  if(nscr){ store.set(`bandup-screens-${slug}`,scr); toast(`📸 화면 ${nscr}개를 가져왔어요. 모르는 단어를 골라 보세요`,true); capJump("screen"); }
  rows.sort((a,b)=>String(a.created_at)<String(b.created_at)?-1:1).forEach((r,i)=>{ let w=String(r.txt||"").replace(/\s+/g," ").trim().replace(/^["“‘']+|["”’']+$/g,""); if(w.split(" ").length<5){ w=w.replace(/^[^A-Za-z]+|[^A-Za-z]+$/g,""); if(!/\s/.test(w) && /^[A-Z][a-z'’-]+$/.test(w)) w=w.toLowerCase(); } if(!w || !/[A-Za-z]/.test(w) || have.has(w.toLowerCase())) return;
    const it={w,ko:"",ex: w.split(" ").length>=5? w : "",t:Date.now()+i,inbox:1}; mine.push(it); added.push(it); have.add(w.toLowerCase()); });
  store.set(key,mine);
  if(added.length){ toast(`📥 밖에서 저장한 ${added.length}개를 단어장에 담았어요`,true); if(view.tab==="vocab"||view.tab==="home") render(); }
  for(const it of added){ const r=await vocLookup(it.w); const m=store.get(key,[]); const y=m.find(z=>z.t===it.t); if(!y) continue; y.ko=r.ko||y.ko; if(!y.ex) y.ex=r.ex||""; if(r.base){ y.base=r.base; y.form=r.form; } if(r.src==="d") y.src="d"; y.tried=today(); store.set(key,m); }
  inboxBusy=false; if(added.length && view.tab==="vocab") render(); }
function inboxBookmarklet(){ return "javascript:(function(){var s=String(window.getSelection()).trim();if(!s){s=prompt('밴드업에 저장할 영어 단어나 문장');}if(!s)return;window.open('https://pekay0147.github.io/bandup/save.html#t="+D.inbox+"&x='+encodeURIComponent(s),'bandup','width=380,height=220');})();"; }
async function inboxSend(txt){ const r=await fetch(SB_URL+"/rest/v1/rpc/bu_add",{method:"POST",headers:{apikey:SB_KEY,Authorization:"Bearer "+SB_KEY,"Content-Type":"application/json"},body:JSON.stringify({p_token:D.inbox,p_txt:txt})}); if(!r.ok) throw new Error(r.status); }
async function openMini(){
  let w=null; try{ if(window.documentPictureInPicture) w=await documentPictureInPicture.requestWindow({width:300,height:380}); }catch(_){ w=null; }
  if(!w) w=window.open("","bandupmini","width=320,height=420"); if(!w){ toast("팝업이 막혔어요. 주소창 오른쪽에서 팝업을 허용해 주세요.",false); return; }
  const doc=w.document; doc.title="밴드업";
  doc.head.innerHTML='<meta charset="utf-8"><title>밴드업</title><style>body{margin:0;font:14px/1.45 -apple-system,BlinkMacSystemFont,"Apple SD Gothic Neo",sans-serif;background:#f5f4fa;color:#1d1d24;padding:12px;display:grid;gap:10px}.dz{border:2px dashed #4457e8;border-radius:14px;background:#fff;padding:18px 10px;text-align:center;display:grid;gap:4px}.dz.on{background:#eef0ff}.dz b{font-size:15px}.dz span{color:#777;font-size:12px}button{font:inherit;font-weight:700;border:0;border-radius:12px;padding:11px;background:#4457e8;color:#fff;cursor:pointer}input{font:inherit;padding:10px;border:1px solid #ddd;border-radius:10px}ul{margin:0;padding:0;list-style:none;display:grid;gap:4px;max-height:140px;overflow:auto}li{background:#fff;border-radius:8px;padding:6px 10px;font-size:13px}li.no{color:#d33}.h{font-weight:800;color:#4457e8}</style>';
  doc.body.innerHTML='<div class="h">Band<sup>up</sup> 단어 저장</div><div class="dz" id="dz"><b>📥 여기로 끌어다 놓기</b><span>영어 단어나 문장을 드래그해서 놓으면 저장돼요</span></div><button id="pb">📋 복사한 단어 저장</button><input id="ti" placeholder="직접 입력 후 Enter"><ul id="ls"></ul>';
  const ls=doc.getElementById("ls"), dz=doc.getElementById("dz");
  const save=async t=>{ t=String(t||"").replace(/\s+/g," ").trim(); if(!t || !/[A-Za-z]/.test(t)) return; const li=doc.createElement("li"); li.textContent="… "+t; ls.prepend(li); try{ await inboxSend(t); li.textContent="✓ "+t; }catch(_){ li.textContent="✕ "+t+" (다시 시도)"; li.className="no"; } };
  dz.addEventListener("dragover",e=>{ e.preventDefault(); dz.classList.add("on"); }); dz.addEventListener("dragleave",()=>dz.classList.remove("on"));
  dz.addEventListener("drop",e=>{ e.preventDefault(); dz.classList.remove("on"); save(e.dataTransfer.getData("text/plain")||e.dataTransfer.getData("text")); });
  doc.getElementById("pb").onclick=async()=>{ try{ const t=await w.navigator.clipboard.readText(); if(!t.trim()){ save(""); return; } save(t); }catch(_){ const li=doc.createElement("li"); li.className="no"; li.textContent="복사한 내용을 읽지 못했어요. 끌어다 놓거나 직접 입력해 주세요."; ls.prepend(li); } };
  const ti=doc.getElementById("ti"); ti.onkeydown=e=>{ if(e.key==="Enter"){ save(ti.value); ti.value=""; } };
}
function slowBtn(text){ const b=el("button","spk slow","🐢"); b.type="button"; b.setAttribute("aria-label","천천히 듣기"); b.onclick=e=>{ e.stopPropagation(); speak(text,true); }; return b; }

