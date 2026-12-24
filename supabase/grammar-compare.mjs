// node supabase/grammar-compare.mjs > Bandup-Grammar.html
// Checks presentation parity before comparing answers and running the same validation trials.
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
const oldServer=former('supabase/functions/speak-fix/index.ts','bddfd4292cc5d0c0430e2acff69a16866768c039');
const before=parser(oldServer).cleanParse;
const css=former('style.css','37904392c898e3033d9635358c48f541a40d0cbc');
if(css!==read('style.css'))throw Error('App styles changed');
function display(src){
  const between=(a,b,include=false)=>{
    const start=src.indexOf(a), end=src.indexOf(b,start);
    if(start<0 || end<0)throw Error('Missing diagram code near '+a);
    return src.slice(start,end+(include?b.length:0));
  };
  return between('const GR_ROLES =','const GR_SAMPLE=')+
    between('function grClauses(','function grOneVerb(')+
    between('function grLabels(','  return sets;\n}',true);
}
const original=display(oldUI);
if(display(app)!==original)throw Error('Diagram changed');
const form=src=>{
  const start=src.indexOf('function renderParser(');
  return src.slice(start,src.indexOf('    try{',start))+
    src.slice(src.indexOf('      grPunct(A,t);',start),src.indexOf('    }catch(e)',start))+
    src.slice(src.indexOf('    finally{ GMR.busy=',start),src.indexOf('let BR=null;',start));
};
if(!form(app) || form(app)!==form(oldUI))throw Error('Input or layout changed');
const after=parser().cleanParse;
const samples=Object.entries(bank).map(([id,row],i)=>({
  id, name:['관계절','명사절','두 목적어','목적격 보어','동명사','의문문'][i],
  sentence:row.sentence,old:before(row.analysis,row.sentence),fresh:after(row.analysis,row.sentence),
  clue:['주어를 열면 book을 꾸미는 관계절과 그 안의 주어 I, 동사 bought가 보여요.',
  '무엇을 알고 있을까요? that she left 전체가 know의 목적어예요. 목적어를 누른 뒤 she left를 열면 절 안의 주어와 동사를 볼 수 있어요.',
  'gave를 시험을 내는 상황에 맞춰 ‘냈어요’라고 풀이했어요. 동사를 펼치고 그 안의 gave를 눌러 설명도 비교해 보세요.',
  'team captain은 목적어 me가 맡게 된 역할을 설명해요.',
  'Reading books every day 전체가 주어예요. books는 Reading에 딸린 목적어예요.',
  '조동사 Did가 앞으로 나왔지만 본동사 finish와 한 쌍이에요.'][i]
}));
// Only the comparison display uses different answers. All trials below use identical inputs.
if(!Object.values(bank).every(x=>accepts(before,x)&&accepts(after,x)))throw Error('Unexpected rejection of a reference answer');
if(!oldServer.includes('"I know that she left" => S V CONJ S V'))throw Error('Old instruction missing');
const content=samples.find(x=>x.id==='content');
const split=defects().find(x=>x.sentence===content.sentence);
content.old=before(split.analysis,content.sentence);
if(content.old.chunks.map(c=>c.role).join(' ')!=='S V CONJ S V')throw Error('Old structure mismatch');
const double=samples.find(x=>x.id==='double');
double.old=new Function(grammarSource(oldUI)+';return GR_SAMPLE')();
samples.splice(samples.indexOf(content),1);
samples.unshift(content);
const trials=defects().map(x=>({title:x.title,text:x.sentence,old:!accepts(before,x),fresh:!accepts(after,x)}));
const tally=k=>trials.filter(t=>t[k]).length;
const verdict=b=>b?'<b class="ok">거부</b>':'<span class="pass">통과</span>';
const diagram=css.slice(css.indexOf('.gpz{--gS-b'),css.indexOf('/* 아이디어 진행 표시'));
const theme=css.slice(css.indexOf(':root{'),css.indexOf('@media'));
const html=`<!doctype html>
<html lang="ko" data-theme="light"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; style-src 'unsafe-inline'; script-src 'unsafe-inline'; base-uri 'none'; form-action 'none'">
<title>Bandup · 문법 비교</title><style>
${theme}
*{box-sizing:border-box}body{margin:0;background:var(--bg);color:var(--ink);font:15px/1.6 var(--body);word-break:keep-all}
main{width:min(1120px,100%);margin:auto;padding:26px 26px 60px}header{display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap}
header b{font-size:26px;letter-spacing:-1.2px}header b span{color:var(--blue)}
.topnote{border-radius:24px;font-size:12px;padding:6px 11px;color:#4554b8;background:var(--blue-soft);font-weight:650}
h1,h2,p{margin:0}h1{font-size:clamp(25px,4vw,34px);letter-spacing:-1.3px;margin:26px 0 4px}h2{font-size:19px;letter-spacing:-.5px}p{color:var(--muted);line-height:1.6}
button{font:inherit;cursor:pointer}button:focus-visible{outline:3px solid #6d7aff;outline-offset:2px}
.examples{display:flex;gap:8px;flex-wrap:wrap;margin:21px 0 12px}
.examples button{border:1px solid var(--line);border-radius:30px;padding:9px 15px;background:white;color:var(--ink);font-size:14px;font-weight:650}
.examples [aria-pressed=true]{background:#4054dc;color:white;border-color:#4054dc}
.case{padding:20px 24px;border-radius:18px;background:#202954;color:white}.case h2{font-size:clamp(19px,2.8vw,24px);line-height:1.4;letter-spacing:-.35px;word-break:normal}.case p{margin-top:5px;color:#d6ddfe}.pair{display:grid;grid-template-columns:1fr 1fr;gap:14px;align-items:start;margin:14px 0}
.card{background:white;border-radius:18px;border:1px solid var(--line);padding:20px;min-width:0}
.card>p{font-size:14px;margin-top:7px}
#old,#fresh{margin-top:18px}.gpz .gpznote{min-height:45px;font-size:14px}.gpz{word-break:normal}.bench{margin-top:21px}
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
</style></head><body><main>
<header><b>Band<span>up</span></b><span class="topnote">문법 테스트 · 운영 반영 전</span></header>
<h1>같은 구조도에서 답변 비교하기</h1>
<p>색이 있는 성분을 눌러 보세요. 묶음을 펼친 뒤 단어를 누르면 뜻과 품사를 볼 수 있어요.</p>
<nav class="examples" aria-label="비교할 예문" id="examples"></nav>
<section class="case" aria-live="polite"><h2 id="sentence">${samples[0].sentence}</h2><p id="meaning">${samples[0].fresh.ko}</p></section>
<div class="pair">
<section class="card gpz"><h2>기존 답변</h2>
<div class="gpzscroll" id="old"></div><p class="gpznote" id="oldnote"></p></section>
<section class="card gpz"><h2>개선 답변</h2>
<div class="gpzscroll" id="fresh"></div><p class="gpznote" id="newnote"></p></section>
</div>
<div class="tip" id="clue">${samples[0].clue}</div>
<p class="foot" id="origin"></p>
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
<footer>비교 기준 · 기존판 6e4d8b3 / 개선판 grammar-consistency-test<br>두 버전의 구조도 코드와 앱 스타일이 같은지 확인한 뒤 만들었습니다. 예문 선택은 비교 파일에서만 가능합니다. 외부 서버에 연결하지 않습니다.</footer></main>
<script>
const el=(t,c,x)=>{const e=document.createElement(t); if(c)e.className=c; if(x!=null)e.textContent=x; return e;};
const find=id=>document.getElementById(id);
${original}
const examples=${JSON.stringify(samples).replaceAll('<','\\u003c')};
let active=0;
const selectors=examples.map((item,i)=>{const b=el('button',null,item.name);b.type='button';b.onclick=()=>render(i);find('examples').append(b);return b});
function render(index){
  active=index;const row=examples[index];
  selectors.forEach((b,j)=>b.setAttribute('aria-pressed',String(index===j)));
  find('sentence').textContent=row.sentence;find('meaning').textContent=row.fresh.ko;find('clue').textContent=row.clue;
  const source=row.id==='content'?'기존 분석 지침에 따라 명사절을 나눈 예시와 새 공통 해설을 비교합니다.':
    row.id==='double'?'기존 앱 첫 화면의 예문과 새 공통 해설을 비교합니다.':
    '두 버전에 같은 해설을 넣어 표시와 동작이 같은지 확인하는 예문입니다.';
  find('origin').textContent=source+' 실시간 AI 응답은 사용하지 않았습니다.';
  for(const [id,noteId] of [['old','oldnote'],['fresh','newnote']]){
    const note=find(noteId);note.textContent='';
    grPunct(row[id],row.sentence);
    grDraw(find(id),row[id],note);
  }
}
render(0);
let width=window.innerWidth;
window.addEventListener('resize',()=>{if(width!==window.innerWidth){width=window.innerWidth;render(active)}});
</script></body></html>`;
process.stdout.write(html);
