// Exercise the common grammar screen without calling Groq or using a student session.
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const app=readFileSync(new URL('../app.js',import.meta.url),'utf8');
const section=(from,to)=>app.slice(app.indexOf(from),app.indexOf(to,app.indexOf(from)));
const logic=section('let GMR=','function grDraw(')+section('let grCache;','let BR=null;');
function result(text){
  const chunks=text.replace(/[.!?]$/,'').split(' ').map((w,i)=>({
    text:w,role:i?'V':'S',phrase_ko:'한 단어',
    words:[{w,head:true,pos_ko:i?'동사':'대명사'}]
  }));
  return {ko:'테스트 문장이에요.',chunks};
}
function limit(seconds){
  return Object.assign(Error('parse_rate_limit'),{retryAfter:seconds});
}
function page(reply,whenWaiting=()=>{}){
  const nodes=[],calls=[],waits=[];
  let now=0, outstanding=0, max=0;
  function el(tag,cls,textContent){
    const e={tag,cls,textContent,style:{},children:[],isConnected:true,
      append(...xs){for(const x of xs){x.parent=this;this.children.push(x);}},
      replaceChildren(...xs){this.children=[];this.append(...xs);},
      replaceWith(x){x.parent=this.parent;this.parent.children[this.parent.children.indexOf(this)]=x;},
      setAttribute(){},remove(){this.parent.children.splice(this.parent.children.indexOf(this),1)},
      get lastElementChild(){return this.children.at(-1)}
    };
    nodes.push(e);return e;
  }
  const click=label=>nodes.findLast(n=>n.tag==='button'&&n.textContent===label).onclick();
  const delay=(f,ms)=>{now+=ms;waits.push(ms);whenWaiting(click,ms);queueMicrotask(f);};
  async function send(path,payload){
    assert.equal(path,'parse');
    const {text}=JSON.parse(payload);
    calls.push(text);max=Math.max(max,++outstanding);
    try {await Promise.resolve();return await reply(text,calls.length);}
    finally{outstanding--;}
  }
  const src="const D={gparse:true},window={BANDUP_START:true},slug='preview',store={get:()=>[]};"+
    "const aiMock=()=>false, aiBase=()=>'/test',secHead=()=>el('h2'),touchDay=()=>{},grDraw=()=>{},addEventListener=()=>{};"+
    logic+";renderParser(el('main'));return grBatch;";
  const state=new Function('el','aiPost','Date','setTimeout','localStorage',src)(el,send,{now:()=>now},delay,{setItem(){}});
  const enter=async s=>{
    const ta=nodes.find(n=>n.tag==='textarea');
    ta.value=s;ta.oninput();await click('분석하기');
  };
  return {enter,click,state,calls,waits,peak:()=>max};
}
test('공통 화면은 세 문장을 넘어도 끝까지 순서대로 분석하고 중복은 재사용',async()=>{
  const p=page(result);
  await p.enter('I run. You sing! We play? They read. I run.');
  assert.deepEqual(p.calls,['I run.','You sing!','We play?','They read.']);
  assert.equal(p.peak(),1);
  assert.equal(p.state.rows.length,5);
  assert.ok(p.state.rows.every(r=>r.A));
});
test('두 번째 문장이 한도에 걸리면 그 문장만 기다렸다 재시도',async()=>{
  const p=page((s,n)=>{if(n===2)throw limit(2);return result(s);});
  await p.enter('I run. We read. They swim.');
  assert.deepEqual(p.calls,['I run.','We read.','We read.','They swim.']);
  assert.deepEqual(p.waits,[700,1000,1000,700]);
  assert.ok(p.state.rows.every(r=>r.A));
});
test('반복된 한도 오류는 중단하고 뒤 문장을 보류',async()=>{
  const p=page(()=>{throw limit(1);});
  await p.enter('I run. We read.');
  assert.deepEqual(p.calls,['I run.','I run.']);
  assert.equal(p.state.rows[0].error,'parse_rate_limit');
  assert.ok(!p.state.rows[1].started);
});
test('중지한 뒤에는 대기 중이던 요청을 보내지 않음',async()=>{
  const p=page(()=>{throw limit(5);},click=>click('중지'));
  await p.enter('I run. We read.');
  assert.deepEqual(p.calls,['I run.']);
  assert.equal(p.state.job,null);
  assert.ok(p.state.rows.every(r=>!r.started));
});
test('짧은 대기로 해결할 수 없는 한도와 일일 한도는 자동 재시도하지 않음',async()=>{
  for(const err of [limit(90),Error('daily_limit'),Error('parse_daily_limit')]){
    const p=page(()=>{throw err;});
    await p.enter('I run. We read.');
    assert.deepEqual(p.calls,['I run.']);
    assert.deepEqual(p.waits,[]);
  }
});
test('약어와 소수점은 보존하고 줄 단위 문장을 구분',()=>{
  const split=new Function(section('const grTokens =','function grValid(')+section('function grSentences(','function grClausePair(')+';return grSentences;')();
  assert.deepEqual(split('Dr. Kim got 7.5 points. Can I try?\nWe swim\nThey read'),['Dr. Kim got 7.5 points.','Can I try?','We swim','They read']);
});
