// 문법 분석: AI 답의 사소한 형식 실수를 고쳐 쓰는지 확인해요. node --test supabase/parse-repair.test.mjs
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {stripTypeScriptTypes} from 'node:module';
const src=stripTypeScriptTypes(readFileSync(new URL('./functions/speak-fix/index.ts',import.meta.url),'utf8'));
function load(replies){ const sent=[]; const Deno={env:{get:k=>({GROQ_API_KEY:'x',SUPABASE_URL:'https://db.invalid',SUPABASE_SERVICE_ROLE_KEY:'x'}[k])},serve(){}};
  const fetch=async(u,o)=>{ sent.push(JSON.parse(o.body)); const r=replies.shift(); if(!r) return new Response('{}',{status:500}); if(r.status) return new Response('rate',{status:r.status,headers:r.wait?{'retry-after':String(r.wait)}:{}}); return new Response(JSON.stringify({choices:[{message:{content:JSON.stringify(r)}}]})); };
  return {...new Function('Deno','fetch','console',src+'\nreturn {parseSentence};')(Deno,fetch,{error(){}}),sent}; }
const W=(w,pos_ko,head)=>({w,ko:'뜻',pos_ko,head:!!head,note:'설명이에요'});
const C=(role,phrase_ko,...words)=>({text:words.map(w=>w.w).join(' '),ko:'뜻',role,phrase_ko,words});
const T='She also feels confident to cancel whenever she needs.';
const good=()=>({ko:'그녀는 필요할 때마다 자신 있게 취소해요.',fix:null,chunks:[C('S','한 단어',W('She','대명사',1)),C('M','한 단어',W('also','부사',1)),C('V','한 단어',W('feels','동사',1)),C('C','형용사구',W('confident','형용사',1),W('to','부정사 표지'),W('cancel','동사')),C('CONJ','한 단어',W('whenever','접속사',1)),C('S','한 단어',W('she','대명사',1)),C('V','한 단어',W('needs','동사',1))]});
const roles=a=>a.chunks.map(c=>c.role).join(' '), full=a=>a.chunks.map(c=>c.text).join(' ');
async function one(change,text=T){ const g=good(); change(g.chunks,g); const s=load([g]); const a=await s.parseSentence(text); assert.equal(s.sent.length,1); assert.equal(full(a)+'.',text); return a; }
test('맞는 답은 그대로',async()=>{ assert.equal(roles(await one(()=>{})),'S M V C CONJ S V'); });
test('중심어 0개, 2개',async()=>{ const a=await one(c=>{ c[3].words[0].head=false; }); assert.equal(a.chunks[3].words.find(w=>w.head).w,'confident'); await one(c=>{ c[3].words[2].head=true; }); });
test('묶음 이름이 틀림',async()=>{ assert.equal((await one(c=>{ c[3].phrase_ko='한 단어'; })).chunks[3].phrase_ko,'형용사구'); await one(c=>{ c[3].phrase_ko='보어구'; }); });
test('동사 중심어가 틀림',async()=>{ const g=good(); g.chunks.splice(1,2,C('V','부사구',W('also','부사',1),W('feels','동사'))); const s=load([g]); const a=await s.parseSentence(T); assert.equal(a.chunks[1].phrase_ko,'동사구'); assert.equal(a.v,7); assert.equal(a.chunks[1].words.find(w=>w.head).w,'feels'); });
test('접속사 품사가 틀림',async()=>{ await one(c=>{ c[4].words[0].pos_ko='관계부사'; }); });
test('단어를 바꿔 쓰거나 덧붙임',async()=>{ await one(c=>{ c[6].words[0].w='needed'; c[6].text='needed'; }); await one(c=>{ c[6].words.push(W('to','부정사 표지')); c[6].text='needs to'; c[6].phrase_ko='동사구'; }); });
test('text 와 words 가 다름',async()=>{ await one(c=>{ c[3].text='confident to'; }); });
test('단어가 빠지면 다음 모델에 이유를 알려 다시 물어봐요',async()=>{ const bad=good(); bad.chunks.splice(1,1); const s=load([bad,good()]); await s.parseSentence(T); assert.equal(s.sent.length,2); assert.match(s.sent[1].messages[1].content,/rejected \(missing words\)/); });
test('절만 잘못 나눈 답은 loose 로 보여 줘요',async()=>{ const b=()=>{ const g=good(); g.chunks[4].role='M'; return g; }; const s=load([b(),b(),b()]); const a=await s.parseSentence(T); assert.equal(a.loose,true); });
test('한도에 걸리면 기다렸다가 한 번 더',async()=>{ const s=load([{status:429,wait:1},{status:429,wait:2},{status:429},good()]); const a=await s.parseSentence(T); assert.equal(s.sent.length,4); assert.ok(a.chunks.length); });
test('긴 대기는 바로 실패',async()=>{ const s=load(Array.from({length:6},()=>({status:429,wait:600}))); await assert.rejects(s.parseSentence(T)); });
test('축약형',async()=>{ const x={ko:'나는 안 가요.',fix:null,chunks:[C('S','한 단어',W('I','대명사',1)),{...C('V','동사구',W('do','조동사'),W("n't",'부사'),W('go','동사',1)),text:"don't"}]}; const a=await load([x]).parseSentence("I don't go."); assert.equal(a.chunks[1].text,"don't go"); });
test('짧은 배열 형식',async()=>{ const g=good(); for(const c of g.chunks){ c.h=c.words.findIndex(w=>w.head); c.words=c.words.map(w=>[w.w,w.ko,w.pos_ko,w.note]); } const a=await load([g]).parseSentence(T); assert.equal(roles(a),'S M V C CONJ S V'); assert.equal(a.chunks[3].words[0].head,true); });
test('형용사 + to부정사는 한 보어',async()=>{ const g=good(); g.chunks.splice(3,1,C('C','한 단어',W('confident','형용사',1)),C('M','to부정사구',W('to','부정사 표지'),W('cancel','동사',1))); const a=await load([g]).parseSentence(T); assert.equal(roles(a),'S M V C CONJ S V'); assert.equal(a.chunks[3].text,'confident to cancel'); assert.equal(a.chunks[3].parts.length,2); });
test('동사 묶음에 다른 말이 섞이면 다시',async()=>{ const x=()=>({ko:'나는 피곤했어요.',fix:null,chunks:[C('S','한 단어',W('I','대명사',1)),C('V','동사구',W('was','동사',1),W('tired','형용사'))]}); const ok={ko:'나는 피곤했어요.',fix:null,chunks:[C('S','한 단어',W('I','대명사',1)),C('V','한 단어',W('was','동사',1)),C('C','한 단어',W('tired','형용사',1))]}; const s=load([x(),ok]); const a=await s.parseSentence('I was tired.'); assert.equal(roles(a),'S V C'); assert.equal(s.sent.length,2); });
test('be 뒤의 O 는 C',async()=>{ const x={ko:'그건 문제예요.',fix:null,chunks:[C('S','한 단어',W('It','대명사',1)),C('V','한 단어',W('is','동사',1)),C('O','명사구',W('a','관사'),W('problem','명사',1))]}; assert.equal(roles(await load([x]).parseSentence('It is a problem.')),'S V C'); });
