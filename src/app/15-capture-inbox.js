/* ---------- 단어 바로 담기 · 캡처한 글 · 기록 옮기기 ---------- */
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

