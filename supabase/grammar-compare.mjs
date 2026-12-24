// node supabase/grammar-compare.mjs > Bandup-Grammar.html
// Uses the actual renderers and validators, with the same inputs in both versions.
import {execFileSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import {read,app,bank,parser,defects,grammarSource,accepts} from './grammar-fixtures.mjs';
const ref='6e4d8b390604e4cdf89b2b45512c476e31361a33';
function former(file,sha){
 const s=process.env.BANDUP_BASE?read(process.env.BANDUP_BASE+'/'+file):execFileSync('git',['show',ref+':'+file],{encoding:'utf8'});
 const id=createHash('sha1').update('blob '+Buffer.byteLength(s)+'\0').update(s).digest('hex');
 if(id!==sha)throw new Error('Baseline mismatch in '+file);
 return s;
}
const oldUI=former('app.js','fc0b5309a466b8747e440b8c46def833ca03d3e8');
const before=parser(former('supabase/functions/speak-fix/index.ts','bddfd4292cc5d0c0430e2acff69a16866768c039')).cleanParse;
const after=parser().cleanParse;
const samples=Object.entries(bank).map(([id,row],i)=>({
  id, name:['관계절','명사절','두 목적어','목적격 보어','동명사','의문문'][i],
  sentence:row.sentence,old:before(row.analysis,row.sentence),fresh:after(row.analysis,row.sentence),
  target:[0,2,2,3,0,2][i],
  clue:['주어를 열면 book을 꾸미는 관계절과 그 안의 주어 I, 동사 bought가 보여요.',
  'that she left 전체가 know의 목적어예요. 절 안의 she와 left는 목적어를 누르면 보여요.',
  'her students는 받는 사람이고 a difficult test는 받은 대상이에요.',
  'team captain은 목적어 me가 맡게 된 역할을 설명해요.',
  'Reading books every day 전체가 주어예요. books는 Reading에 딸린 목적어예요.',
  '조동사 Did가 앞으로 나왔지만 본동사 finish와 한 쌍이에요.'][i]
}));
const trials=defects().map(x=>({title:x.title,text:x.sentence,old:!accepts(before,x),fresh:!accepts(after,x)}));
const tally=k=>trials.filter(t=>t[k]).length;
const verdict=b=>b?'<b class="ok">거부</b>':'<span class="pass">통과</span>';
const css=read('style.css'),diagram=css.slice(css.indexOf('.gpz{--gS-b'),css.indexOf('/* 아이디어 진행 표시'));
const reader=css.slice(css.indexOf('/* Grammar reader.'));
const html=`<!doctype html>
<html lang="ko" data-theme="light"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; style-src 'unsafe-inline'; script-src 'unsafe-inline'; base-uri 'none'; form-action 'none'">
<title>Bandup · 문법 비교</title><style>
:root{--ink:#191c31;--muted:#61667e;--line:#e5e7f1;--sunk:#f4f5fa;--surface:#fff;--blue:#4054dc;--blue-soft:#ebedff}
*{box-sizing:border-box}body{margin:0;background:#f5f6fb;color:var(--ink);font:15px/1.55 -apple-system,BlinkMacSystemFont,"Apple SD Gothic Neo","Malgun Gothic",sans-serif;word-break:keep-all}
main{width:min(1120px,100%);margin:auto;padding:26px 26px 60px}header,.row{display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap}
header b{font-size:26px;letter-spacing:-1.2px}header b span,.next{color:var(--blue)}
.topnote,.pill{border-radius:24px;font-size:12px;padding:6px 11px;color:#4554b8;background:var(--blue-soft);font-weight:650}
h1,h2,p{margin:0}h1{font-size:clamp(25px,4vw,34px);letter-spacing:-1.3px;margin:26px 0 4px}h2{font-size:19px;letter-spacing:-.5px}p{color:var(--muted);line-height:1.6}
button{font:inherit;cursor:pointer}button:focus-visible{outline:3px solid #6d7aff;outline-offset:2px}
.examples{display:flex;gap:8px;flex-wrap:wrap;margin:21px 0 12px}
.examples button,.action{border:1px solid var(--line);border-radius:30px;padding:9px 15px;background:white;color:var(--ink);font-size:14px;font-weight:650}
.examples [aria-pressed=true]{background:#4054dc;color:white;border-color:#4054dc}.action{color:var(--blue);font-size:13px}
.case{padding:20px 24px;border-radius:18px;background:#202954;color:white}.case h2{font-size:clamp(19px,2.8vw,24px);line-height:1.4;letter-spacing:-.35px;word-break:normal}.case p{margin-top:5px;color:#d6ddfe}.pair{display:grid;grid-template-columns:1fr 1fr;gap:14px;align-items:start;margin:14px 0}
.card{background:white;border-radius:18px;border:1px solid var(--line);padding:20px;min-width:0}
.card.fresh{border-color:#c1c8fe}.card>p{font-size:14px;margin-top:7px}
#old{margin-top:20px}.bench{margin-top:21px}.old-hint{margin-top:16px;color:#5d6680;font-size:13px}
.tip{background:#e9edff;border-radius:13px;color:#35499c;font-weight:550;font-size:14px;padding:13px 17px;margin:12px 0}
.results{display:flex;gap:12px;flex-wrap:wrap;margin:15px 0}
.results>div{background:var(--sunk);border-radius:13px;padding:14px 18px;flex:1 1 145px;color:#4c526b;font-size:14px}
.results b{display:block;font-size:22px;color:var(--ink)}.results .newnum b{color:var(--blue)}
details{margin-top:16px}summary{font-weight:650;color:var(--blue);cursor:pointer}
table{width:100%;border-collapse:collapse;font-size:14px;line-height:1.5;margin:10px 0}
td,th{text-align:left;padding:9px 4px;border-bottom:1px solid var(--line)}
td:not(:first-child),th:not(:first-child){width:18%;text-align:center}
td small{display:block;color:var(--muted);word-break:normal}.ok{color:#147455}.pass{color:#9a4514}
.foot{font-size:13px;margin-top:16px}footer{margin:17px 2px 0;color:var(--muted);font-size:13px}
@media(max-width:800px){main{padding:15px 13px 39px}.pair{grid-template-columns:1fr}.card,.case{padding:16px}.examples{gap:6px}.examples button{font-size:13px;padding:9px 12px}.results{gap:8px}h1{margin-top:19px}}
${diagram}
${reader}
</style></head><body><main>
<header><b>Band<span>up</span></b><span class="topnote">문법 테스트 · 운영 반영 전</span></header>
<h1>주성분부터 읽는 문법 분석기</h1>
<p>같은 문장을 두 화면에서 비교해 보세요. 예문을 바꾸거나 색깔이 있는 부분을 눌러 세부 구조를 펼칠 수 있어요.</p>
<nav class="examples" aria-label="비교할 예문" id="examples"></nav>
<section class="case" aria-live="polite"><h2 id="sentence">${samples[0].sentence}</h2><p id="meaning">${samples[0].fresh.ko}</p></section>
<div class="pair">
<section class="card gpz"><div class="row"><h2>기존판</h2><span class="pill">전체 구조</span></div>
<p>성분을 누르고 묶음을 한 번 더 누르면 단어별 품사가 펼쳐져요.</p>
<div id="old"></div><p class="old-hint" id="oldnote">단어를 누르면 여기에서 설명을 볼 수 있어요.</p></section>
<section class="card gpz fresh"><div class="row"><h2 class="next">개선판</h2><button class="action" type="button" id="focus">세부 분석 열기</button></div>
<p>주성분부터 보고, 필요한 부분을 누르면 중심어와 설명이 한 번에 보여요.</p>
<div id="fresh"></div><p id="newnote"></p></section>
</div>
<div class="tip" id="clue">${samples[0].clue}</div>
<noscript>인터랙티브 비교는 파일을 다운로드한 뒤 브라우저에서 열어 주세요.</noscript>
<section class="card bench"><h2>잘못된 분석을 얼마나 걸러냈을까요?</h2>
<p>두 버전의 서버 검사 코드에 정상 응답 6개와 특정 오류를 심은 응답 10개를 각각 넣었습니다. 실제 AI 정답률을 측정한 실험은 아닙니다.</p>
<div class="results"><div>정상 예문 통과<b>양쪽 모두 ${samples.length} / ${samples.length}</b></div><div>기존판 오류 거부<b>${tally('old')} / ${trials.length}</b></div><div class="newnum">개선판 오류 거부<b>${tally('fresh')} / ${trials.length}</b></div></div>
<details open><summary>오류 10가지 비교</summary>
<table><thead><tr><th>인위적으로 넣은 오류</th><th>기존</th><th>개선</th></tr></thead><tbody>${trials.map(t=>'<tr><td>'+t.title+'<small>'+t.text+'</small></td><td>'+verdict(t.old)+'</td><td>'+verdict(t.fresh)+'</td></tr>').join('')}</tbody></table>
<p>‘통과’는 응답을 받아들였다는 뜻입니다. 기존판은 일부 잘못된 세부 묶음을 생략하고 나머지 분석을 보여 주기도 했습니다. 개선판은 검사에 실패한 AI 응답을 버리고 다음 모델로 다시 시도합니다.</p></details></section>
<section class="card bench"><h2>여러 학생이 같은 예문을 보면</h2>
<p>기존판은 각 학생의 브라우저에 저장된 분석이 없을 때마다 AI에 요청합니다. 개선판은 등록한 공통 예문 6개를 같은 자료에서 불러옵니다. 두 학생이 같은 공통 예문을 조회하는 모의 테스트에서 AI 호출은 0건이었습니다.</p>
<p>학생이 직접 쓴 다른 문장은 공통 자료에 추가되지 않아요. 같은 학생이 같은 브라우저로 다시 보면 최근 100개 안에서 결과를 재사용합니다.</p></section>
<footer>비교 기준 · 기존판 6e4d8b3 / 개선판 grammar-consistency-test<br>화면은 각 버전의 표시 코드를 사용합니다. 공통 예문과 검사 결과가 파일에 담겨 있으며 외부 서버로 연결하지 않습니다.</footer></main>
<script>
const el=(t,c,x)=>{const e=document.createElement(t); if(c)e.className=c; if(x!=null)e.textContent=x; return e;};
const find=id=>document.getElementById(id);
const previous=(()=>{${grammarSource(oldUI)}
return {draw:grDraw,punct:grPunct}})();
const next=(()=>{${grammarSource(app)}
return {draw:grExplore,punct:grPunct}})();
const examples=${JSON.stringify(samples).replaceAll('<','\\u003c')};
let active=0;
const selectors=examples.map((item,i)=>{const b=el('button',null,item.name);b.type='button';b.onclick=()=>render(i);find('examples').append(b);return b});
function render(index){
  active=index;const row=examples[index];
  selectors.forEach((b,j)=>b.setAttribute('aria-pressed',String(index===j)));
  find('sentence').textContent=row.sentence;find('meaning').textContent=row.fresh.ko;find('clue').textContent=row.clue;
  find('oldnote').textContent='단어를 누르면 여기에서 설명을 볼 수 있어요.';
  previous.punct(row.old,row.sentence);next.punct(row.fresh,row.sentence);
  previous.draw(find('old'),row.old,find('oldnote'));
  next.draw(find('fresh'),row.fresh,find('newnote'));
  find('focus').textContent=row.fresh.chunks[row.target].role_ko+' 자세히 보기';
}
find('focus').onclick=()=>{
  const h=find('fresh');
  if(!h.querySelector('.gr-unit'))h.querySelector('.gr-switch button').click();
  const b=h.querySelectorAll('.gr-unit')[examples[active].target];
  if(b.getAttribute('aria-expanded')!=='true')b.click();
  h.querySelector('.gr-detail').scrollIntoView({block:'nearest'});
};
render(0);
let width=window.innerWidth;
window.addEventListener('resize',()=>{if(width!==window.innerWidth){width=window.innerWidth;render(active)}});
</script></body></html>`;
process.stdout.write(html);
