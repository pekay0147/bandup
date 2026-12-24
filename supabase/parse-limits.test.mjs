// node --test supabase/parse-*.test.mjs  (no network or student data)
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {stripTypeScriptTypes} from 'node:module';
const read = path => readFileSync(new URL(path, import.meta.url), 'utf8');
const src = stripTypeScriptTypes(read('./functions/speak-fix/index.ts'));
const app = read('../app.js');

const slug = 'bu-' + 'a'.repeat(32);
const sentence = 'I run.';
const ok = {ko:'나는 달려요.',fix:null,chunks:[
  {text:'I',ko:'나는',role:'S',phrase_ko:'한 단어',h:0,words:[['I','나','대명사','주어예요']]},
  {text:'run',ko:'달려요',role:'V',phrase_ko:'한 단어',h:0,words:[['run','달리다','동사','동사예요']]},
]};
const completion = (value,finish_reason='stop') => Response.json({choices:[
  {finish_reason,message:{content:typeof value==='string'?value:JSON.stringify(value)}},
]});
const rate = (wait=0,message='Rate limit reached') => Response.json({error:{message}},
  {status:429,headers:wait?{'retry-after':String(wait)}:{}});
const invalid = () => Response.json({error:{code:'json_validate_failed',message:'private provider output'}},{status:400});

function fixture(answer,blocked='') {
  const calls=[],usage=[],logs=[];
  const env={GROQ_API_KEY:'mock',SUPABASE_URL:'https://db.invalid',SUPABASE_SERVICE_ROLE_KEY:'mock'};
  let handler;
  const Deno={serve:fn=>{handler=fn;},env:{get:k=>env[k]}};
  const fetch=async(url,opts)=>{
    const body=JSON.parse(opts.body);
    if(url.endsWith('/bu_access')) return Response.json({slug,goal:{k:'o',o:'7.0',w:'유학'}});
    if(url.endsWith('/ai_bump')) {
      usage.push(body.p_k);
      return Response.json(body.p_k!==blocked);
    }
    if(!url.endsWith('/chat/completions')) throw Error('unexpected request');
    calls.push(body);
    return answer(calls.length,body);
  };
  new Function('Deno','fetch','console',src)(Deno,fetch,{error:(...s)=>logs.push(s.join(' '))});
  async function run(text=sentence) {
    const r=await handler(new Request('https://edge.invalid/speak-fix/parse',{
      method:'POST',headers:{'x-student-session':'A'.repeat(52)},body:JSON.stringify({s:slug,text})
    }));
    return {status:r.status,...await r.json()};
  }
  return {run,calls,usage,logs};
}

test('JSON 오류 → 원문 단어 누락 → 정상 응답, 일일 횟수는 한 번만 집계',async()=>{
  const f=fixture(i=>i===1?invalid():i===2?completion({...ok,chunks:ok.chunks.slice(0,1)}):completion(ok));
  const a=await f.run();
  assert.equal(a.status,200);
  assert.deepEqual(a.chunks.map(c=>c.role),['S','V']);
  assert.equal(f.calls.length,3);
  assert.match(f.calls[1].messages[1].content,/invalid JSON/);
  assert.match(f.calls[2].messages[1].content,/missing words/);
  assert.doesNotMatch(JSON.stringify([f.calls,f.logs]),/private provider output/);
  assert.deepEqual(f.usage,['parse:'+slug,'parse:total']);
});
test('모두 실패하면 추가 시도는 한 번, 형식 오류를 별도로 전달',async()=>{
  const f=fixture(i=>i===2?completion('{"broken":"private provider output'):invalid());
  assert.deepEqual(await f.run(),{status:502,error:'invalid_analysis'});
  assert.equal(f.calls.length,4);
  assert.doesNotMatch(JSON.stringify([f.calls,f.logs]),/private provider output/);
});
test('출력 길이 제한으로 잘린 결과는 사용하지 않음',async()=>{
  const f=fixture(i=>i===1?completion(ok,'length'):i===2?invalid():completion(ok));
  assert.equal((await f.run()).status,200);
  assert.equal(f.calls.length,3);
  assert.ok(f.calls[2].max_completion_tokens>f.calls[0].max_completion_tokens);
});
test('분당 한도와 Qwen 단일 요청 초과가 섞이면 가능한 대기 시간만 전달',async()=>{
  const f=fixture((i,b)=>b.model.startsWith('qwen/')?rate(1,'Request too large for model'):rate(i===1?60:20));
  const a=await f.run();
  assert.equal(a.status,429);
  assert.equal(a.error,'parse_rate_limit');
  assert.ok(a.retry_after>18&&a.retry_after<=20);
  assert.equal(f.calls.length,3);
  assert.ok(f.calls[1].max_completion_tokens<=1000);
});
test('명시된 대기 시간이 없으면 즉시 반복하지 않음',async()=>{
  const f=fixture(()=>rate());
  assert.deepEqual(await f.run(),{status:429,error:'parse_rate_limit'});
  assert.equal(f.calls.length,3);
});
test('긴 문장은 출력 한도가 작은 모델을 건너뜀',async()=>{
  const f=fixture(()=>rate(0,'Request too large for model'));
  assert.deepEqual(await f.run('I run to the park with my friends every single morning.'),{status:413,error:'parse_too_large'});
  assert.equal(f.calls.length,2);
  assert.ok(f.calls.every(c=>!c.model.startsWith('qwen/')));
});
test('통신 장애와 제공자 장애를 분석 실패로 오인하지 않음',async()=>{
  const f=fixture(i=>{if(i===1) throw Error('network');return new Response('unavailable',{status:503});});
  assert.deepEqual(await f.run(),{status:503,error:'parse_unavailable'});
  assert.equal(f.calls.length,3);
});
test('개인과 전체 일일 한도를 구분하고 AI를 부르지 않음',async()=>{
  for(const [key,error] of [['parse:'+slug,'daily_limit'],['parse:total','parse_daily_limit']]){
    const f=fixture(()=>completion(ok),key);
    assert.deepEqual(await f.run(),{status:429,error});
    assert.equal(f.calls.length,0);
  }
});
test('기존 busy 포함 안내 문구와 대기 시간',()=>{
  const message=new Function(app.slice(app.indexOf('function grErrorMessage'),app.indexOf('const grBatch='))+';return grErrorMessage;')();
  assert.match(message('parse_rate_limit',12),/12초/);
  assert.match(message('parse_rate_limit',120),/2분/);
  assert.match(message('invalid_analysis'),/원문/);
  assert.match(message('parse_daily_limit'),/전체/);
  assert.match(message('daily_limit'),/사용할 수 있는 문법/);
  assert.match(message('parse_unavailable'),/서버/);
  assert.doesNotMatch(message('busy'),/쓰는 사람이/);
});

test('공통 페이지와 여러 문장 화면에서 한도 안내 후 추가 호출 중단',async()=>{
  const excerpt=(a,b)=>app.slice(app.indexOf(a),app.indexOf(b,app.indexOf(a)));
  const ui=[excerpt('const grTokens =','function grValid('),
    excerpt('function grSentences(','function grDisplayChunks('),
    excerpt('function grErrorMessage','let BR=null;'),
    excerpt('const AI_ERR=','function stopRec('),excerpt('async function aiPost(','const mockFix=')].join('\n');
  const source="const D={gparse:true}, SB_URL='https://db.invalid', slug='demo-stub';"+
    "const store={get:()=>[]}, aiMock=()=>false, aiBase=()=>'https://edge.invalid/', addEventListener=()=>{};"+
    "const GMR={text:'',busy:false}, GR_SAMPLE={}, grPunct=()=>{}, grDraw=()=>{}, grDisplayChunks=()=>[], secHead=()=>el('h2');"+
    "let grCache=null;"+ui+";return renderParser;";
  for(const batch of [false,true]){
    const elements=[];
    function el(tag,cls,textContent) {
      const e={tag,cls,textContent,style:{},children:[],isConnected:true,
        append(...xs){for(const x of xs){x.parent=this;this.children.push(x);}},
        replaceChildren(...xs){this.children=[];this.append(...xs);},
        replaceWith(x){x.parent=this.parent;this.parent.children[this.parent.children.indexOf(this)]=x;},
        setAttribute(){}};
      elements.push(e);
      return e;
    }
    let calls=0;
    const fetch=async()=>{calls++;return Response.json({error:'parse_rate_limit',retry_after:18},{status:429});};
    new Function('window','el','fetch',source)({BANDUP_SENTENCES:batch},el,fetch)(el('main'));
    const input=elements.find(e=>e.tag==='textarea');
    input.value='I run because I like it.'+(batch?' She swims. They play.':'');
    input.oninput();
    const go=elements.find(e=>e.textContent==='분석하기');
    await go.onclick();
    assert.equal(calls,1);
    assert.equal(go.disabled,false);
    assert.ok(elements.some(e=>e.textContent?.includes('18초')));
  }
});
