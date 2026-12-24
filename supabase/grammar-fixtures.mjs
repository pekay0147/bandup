// Fixed course material from the migration, never production data.
import {readFileSync} from 'node:fs';
import {stripTypeScriptTypes} from 'node:module';
export const read=path=>readFileSync(path,'utf8');
export const bank=JSON.parse(read('supabase/grammar_examples.sql').split('$examples$')[1]);
export const app=read('app.js');
export const server=read('supabase/functions/speak-fix/index.ts');
export function parser(source=server,fetch=()=>{throw Error('network disabled')},key='offline'){
  let handler;
  const env={SUPABASE_URL:'https://db.invalid',SUPABASE_SERVICE_ROLE_KEY:'test-only',GROQ_API_KEY:key};
  const Deno={env:{get:k=>env[k]},serve:f=>handler=f};
  const fn=new Function('Deno','fetch','console',stripTypeScriptTypes(source)+
    '\nreturn {cleanParse,parseSentence,format:typeof GRAMMAR_FORMAT==="undefined"?null:GRAMMAR_FORMAT};');
  return {...fn(Deno,fetch,{error(){}}),handler};
}
export function grammarSource(src){
  return src.slice(src.indexOf('const GR_ROLES ='),src.indexOf('function renderParser('));
}
export const fixture=(id)=>structuredClone(bank[id]);
export const asAI=a=>({...structuredClone(a),fix:a.fix||{corrected:'',why:''}});
export function defects(){
 const errors=[];
 function add(id,title,change){
   const {sentence,analysis}=fixture(id);
   change(analysis.chunks,analysis);errors.push({title,sentence,analysis});
 }
 add('relative','관계절의 단어 수가 맞지 않음',c=>c[0].parts[1].n=3);
 add('relative','관사 The를 주어의 중심어로 지정',c=>{c[0].words[0].head=true;c[0].words[1].head=false});
 add('relative','서술 동사를 수식어로 잘못 표시',c=>c[1].role='M');
 add('relative','주어에서 단어 하나가 누락됨',c=>c[0].words.pop());
 add('double','간접목적어 없이 직접목적어만 표시',c=>c[2].role='M');
 add('object','목적어 없이 목적격 보어만 표시',c=>c[2].role='M');
 add('content','목적어인 명사절을 주절과 나란히 분리',c=>{
    const words=c.pop().words;
    words.forEach((w,i)=>c.push({role:['CONJ','S','V'][i],words:[{...w,head:true}],parts:[],phrase_ko:'한 단어',text:w.w,ko:w.ko}));
 });
 add('gerund','동명사구에 중심어 두 개 지정',c=>c[0].words[1].head=true);
 add('inversion','조동사를 일반 동사로 잘못 지정',c=>c[0].words[0].pos_ko='동사');
 add('relative','단어의 한국어 설명 누락',c=>c[0].words[4].note='');
 return errors;
}
export function accepts(parse,example){
 try{return !!parse(example.analysis,example.sentence)}catch{return false}
}
