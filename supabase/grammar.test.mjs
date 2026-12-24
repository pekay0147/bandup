import {test} from 'node:test';
import assert from 'node:assert/strict';
import {parser,bank,fixture,asAI,app,grammarSource,defects,accepts} from './grammar-fixtures.mjs';
const baseline=parser();
function client(){
 const storage=new Map();
 const localStorage={setItem:(k,v)=>storage.set(k,v)};
 const store={get:(k,f)=>storage.has(k)?JSON.parse(storage.get(k)):f};
 const load=new Function('store','localStorage',grammarSource(app)+';return {grLookup,grValid,GR_EXAMPLES};');
 return {...load(store,localStorage),storage};
}
const ui=client();
const expected={
 relative:'S V C',content:'S V O',double:'S V IO DO M',object:'S V O OC',gerund:'S V O',inversion:'V S V O'
};
for(const [id,ex] of Object.entries(bank)){
 test('approved structure • '+id,()=>{
   const a=baseline.cleanParse(ex.analysis,ex.sentence);
   assert.equal(a.chunks.map(c=>c.role).join(' '),expected[id]);
   assert.ok(ui.grValid(a,ex.sentence));
   assert.ok(ui.grValid(baseline.cleanParse(asAI(ex.analysis),ex.sentence),ex.sentence));
   assert.ok(Object.values(ui.GR_EXAMPLES).includes(ex.sentence));
 });
}
for(const bad of defects())test('reject • '+bad.title,()=>{
 assert.equal(accepts(baseline.cleanParse,bad),false);
 assert.equal(ui.grValid(bad.analysis,bad.sentence),false);
});
test('schema closes every object, uses required fields and complete enums',()=>{
 const fmt=baseline.format;
 assert.equal(fmt.type,'json_schema');assert.equal(fmt.json_schema.strict,true);
 const walk=(s,v)=>{
   if(s.type==='object'){
     assert.equal(s.additionalProperties,false);
     assert.deepEqual(s.required,Object.keys(s.properties));
     assert.deepEqual(Object.keys(v).sort(),[...s.required].sort());
     for(const k of s.required) walk(s.properties[k],v[k]);
   }else if(s.type==='array'){assert.ok(Array.isArray(v));v.forEach(x=>walk(s.items,x))}
   else if(s.type==='integer')assert.ok(Number.isInteger(v));
   else assert.equal(typeof v,s.type);
   if(s.enum)assert.ok(s.enum.includes(v));
 };
 for(const {analysis} of Object.values(bank))walk(fmt.json_schema.schema,asAI(analysis));
});
function route({ready=true,groqKey='offline',change=()=>{},reject=false}={}){
 const calls={examples:[],ai:[],quota:[],auth:[]};
 const {handler}=parser(undefined,async(url,options)=>{
   if(url.endsWith('/rpc/bu_access')){
     const b=JSON.parse(options.body);calls.auth.push(b.p_slug);
     return Response.json({slug:b.p_slug,goal:ready?{k:'o',o:'7.0',w:'유학'}:null});
   }
   if(url.includes('bu_grammar_examples?')){
     assert.equal(options.method||'GET','GET');
     assert.equal(options.headers.apikey,'test-only');
     const params=new URL(url).searchParams;
     assert.equal(params.get('published'),'eq.true');
     const id=params.get('id').slice(3);calls.examples.push(id);
     const row=fixture(id);change(row);
     return Response.json(reject?[]:[row]);
   }
   if(url.endsWith('/rpc/ai_bump')){calls.quota.push(JSON.parse(options.body).p_k);return Response.json(true)}
   assert.ok(url.endsWith('/chat/completions'));
   const data=JSON.parse(options.body);calls.ai.push(data.model);
   assert.equal(data.response_format.json_schema.strict,true);
   const a=asAI(bank.content.analysis);
   a.chunks[0].words[0].w=a.chunks[0].text='We';
   a.chunks[0].ko=a.chunks[0].words[0].ko='우리는';
   return Response.json({choices:[{finish_reason:'stop',message:{content:JSON.stringify(a)}}]});
 },groqKey);
 const post=async(text,letter='a')=>handler(new Request('https://test.invalid/parse',{
   method:'POST',headers:{'content-type':'application/json','x-student-session':'B'.repeat(52)},
   body:JSON.stringify({s:'bu-'+letter.repeat(32),text,exampleId:'content',source:'course'})
 }));
 return {post,calls};
}
test('all course examples resolve without Groq or quota, after authentication',async()=>{
 const {post,calls}=route({groqKey:''});
 for(const [id,row] of Object.entries(bank)){
   const r=await post('  '+row.sentence.replaceAll(' ','  ')+'  ');
   assert.equal(r.status,200);const a=await r.json();
   assert.equal(a.source,'course');assert.equal(a.exampleId,id);
   assert.ok(ui.grValid(a,row.sentence));
 }
 assert.deepEqual(calls.examples,Object.keys(bank));
 assert.equal(calls.auth.length,6);assert.deepEqual(calls.ai,[]);assert.deepEqual(calls.quota,[]);
});
test('two students share a course key, and see teacher corrections on the next lookup',async()=>{
 const device=client();
 let meaning=bank.relative.analysis.ko;
 const {post,calls}=route({change:x=>x.analysis.ko=meaning});
 const text=bank.relative.sentence;
 const run=who=>device.grLookup(text,who,async()=>await (await post(text,who)).json());
 assert.deepEqual(await run('a'),await run('b'));
 meaning='어제 내가 산 그 책은 무척 재미있었어요.';
 assert.equal((await run('a')).ko,meaning);
 assert.deepEqual(calls.examples,['relative','relative','relative']);assert.equal(calls.ai.length,0);
 assert.equal(device.storage.size,0);
});
test('missing goals cannot read examples or use AI',async()=>{
 const {post,calls}=route({ready:false});
 for(const text of [bank.content.sentence,'We know that she left.']) assert.equal((await post(text)).status,403);
 assert.equal(calls.examples.length+calls.ai.length+calls.quota.length,0);
});
test('missing, altered or invalid shared analyses never fall back to unreviewed AI',async()=>{
 for(const opts of [{reject:true},{change:r=>r.sentence='Other.'},{change:r=>r.analysis.chunks.pop()}]){
   const {post,calls}=route(opts);const r=await post(bank.content.sentence);
   assert.equal(r.status,503);assert.equal((await r.json()).error,'example_unavailable');
   assert.equal(calls.ai.length+calls.quota.length,0);
 }
});
test('student text never becomes shared, course flags cannot be spoofed, per-student device cache works',async()=>{
 const device=client(),{post,calls}=route();
 const t='We know that she left.';
 const run=who=>device.grLookup(t,who,async()=>await (await post(t,who)).json());
 assert.equal((await run('a')).source,'ai');await run('a');await run('b');
 assert.equal(calls.ai.length,2);assert.equal(calls.quota.length,4);assert.equal(calls.examples.length,0);
 assert.equal(device.storage.size,2);
});
test('strict format on all three models, malformed analysis and truncated output are retried',async()=>{
 const models=[];
 const {parseSentence}=parser(undefined,async(url,options)=>{
   const b=JSON.parse(options.body);models.push(b.model);
   assert.deepEqual(b.response_format,baseline.format);
   const raw=asAI(bank.relative.analysis);
   if(models.length===1)raw.chunks[0].parts[1].n=2;
   return Response.json({choices:[{finish_reason:models.length===2?'length':'stop',message:{content:JSON.stringify(raw)}}]});
 });
 const parsed=await parseSentence(bank.relative.sentence);
 assert.deepEqual(models,['openai/gpt-oss-120b','qwen/qwen3.8-27b','openai/gpt-oss-20b']);
 assert.equal(parsed.llm,models[2]);assert.equal(parsed.fix,null);
});
test('invalid output from all models is not cached or shown',async()=>{
 const {parseSentence}=parser(undefined,async()=>Response.json({choices:[{finish_reason:'stop',message:{content:'{}'}}]}));
 await assert.rejects(parseSentence('We read.'));
 const device=client();
 await assert.rejects(device.grLookup('We read.','a',async()=>({chunks:[],source:'ai'})));
 assert.equal(device.storage.size,0);
});
test('corrections keep the exact original coverage and carry a Korean reason',()=>{
 const {analysis:o}=fixture('content');
 o.chunks[0].text=o.chunks[0].words[0].w='She';o.chunks[0].ko=o.chunks[0].words[0].ko='그녀는';
 o.fix={corrected:'She knows that she left.',why:'3인칭 단수 주어에는 knows를 써요.'};
 const parsed=baseline.cleanParse(o,'She know that she left.');
 assert.deepEqual(parsed.fix,o.fix);assert.equal(parsed.chunks[1].text,'know');
 o.fix.why='';assert.throws(()=>baseline.cleanParse(o,'She know that she left.'));
});
test('a transport failure retries another grammar model without changing the speech pipeline',async()=>{
 let tries=0;
 const {parseSentence}=parser(undefined,async()=>{
   if(++tries===1)throw new Error('simulated disconnect');
   return Response.json({choices:[{finish_reason:'stop',message:{content:JSON.stringify(asAI(bank.gerund.analysis))}}]});
 });
 assert.equal((await parseSentence(bank.gerund.sentence)).llm,'qwen/qwen3.8-27b');
 assert.equal(tries,2);
});
test('independent input supports shared subjects, fronted clauses, imperatives and contractions',()=>{
 const word=(role,w,pos)=>({role,text:w,phrase_ko:'한 단어',ko:'의미',parts:[],words:[{w,ko:'뜻',pos_ko:pos,note:'단어 설명',head:true}]});
 const cases=[
   ['I sing and dance.',[['S','I','대명사'],['V','sing','동사'],['CONJ','and','접속사'],['V','dance','동사']]],
   ['When she left, I cried.',[['CONJ','When','접속사'],['S','she','대명사'],['V','left','동사'],['S','I','대명사'],['V','cried','동사']]],
   ['Wait!', [['V','Wait','동사']]],
   ["I'm happy.",[['S','I','대명사'],['V',"'m",'동사'],['C','happy','형용사']]]
 ];
 for(const [text,items] of cases){
   const o={ko:'문장 해석',fix:null,chunks:items.map(a=>word(...a))};
   assert.ok(ui.grValid(baseline.cleanParse(o,text),text));
 }
});
