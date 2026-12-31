// unified 앱의 기능을 수업 앱에서 돌리는 데 필요한 연결 부분이에요. (beta/eunsu_build.py 가 붙여요)
let hearNow=null;
// 듣기 단추: 한 번 더 누르면 멈춰요.
function hearToggle(button,label,make){
  const was=hearNow;
  if(was){ hearNow=null; try{ was.audio.pause(); }catch(_){} was.button.textContent=was.label; if(was.button===button) return; }
  const audio=make(); if(!audio) return;
  button.textContent="■ 멈추기";
  const mine={audio,button,label}; hearNow=mine;
  const end=()=>{ if(hearNow!==mine){ off(); return; } if(!audio.paused && !audio.ended) return; off(); hearNow=null; button.textContent=label; };
  const off=()=>{ audio.removeEventListener("ended",end); audio.removeEventListener("pause",end); };
  audio.addEventListener("ended",end); audio.addEventListener("pause",end);
}
// 수업 앱에는 이용 횟수 제한과 회원 등급이 없어요.
const entitlements=null, mockCap=()=>1, fullTestUnavailable=()=>false, readingTool=()=>null;
function voiceWave(){
  const wave=el("div","bu-wave"); wave.setAttribute("aria-hidden","true");
  for(const h of [10,24,38,25,48,70,37,57,89,64,38,21,41,57,33,18,9]){ const bar=el("i"); bar.style.height=h+"%"; wave.append(bar); }
  return wave;
}
// 홈의 학습 목록에 넣는 줄: 리스닝, 오답 노트 (문법 공부는 아래 문법 탭에 있어요)
function uniRows(list){
  if(!LISTEN) loadListening();
  studyRow(list,"listening","리스닝 연습","Part 1 · Part 2", LISTEN? listenDone().length+" / "+LISTEN_COUNT : "");
  const n=wrongList("l").length+wrongList("g").length;
  studyRow(list,"notes","오답 노트","틀린 문제 다시 풀기",n? n+"문제" : "",()=>go("notes"));
}
Object.assign(homePaths,{
  listening:"M4 14v-2a8 8 0 0 1 16 0v2 M3 14h5v7H3z M16 14h5v7h-5z",
  notes:"M6 3h12v18H6z M9 8h6 M9 12h6 M9 16h4"
});
