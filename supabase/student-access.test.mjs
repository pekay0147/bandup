// node --test supabase/student-access.test.mjs (Node 24+). No network or real student data.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { stripTypeScriptTypes } from "node:module";
import { randomUUID } from "node:crypto";

const source=stripTypeScriptTypes(readFileSync(new URL("./functions/speak-fix/index.ts",import.meta.url),"utf8"));
const admin=randomUUID(), service=randomUUID(), shared="bu-"+"a".repeat(32);
const env={SUPABASE_URL:"https://test.invalid",SUPABASE_SERVICE_ROLE_KEY:service,REC_ADMIN_KEY:admin,GROQ_API_KEY:"unused"};
function server(rpc){
  let handler;
  const Deno={env:{get:key=>env[key]},serve:fn=>handler=fn};
  const fetch=async(url,opt)=>{
    if(url.endsWith("/test-link.json")) return Response.json({slug:"test-link",name:"테스트"});
    assert.equal(url,env.SUPABASE_URL+"/rest/v1/rpc/bu_access");
    assert.equal(opt.headers.apikey,service);
    return Response.json(await rpc(JSON.parse(opt.body)));
  };
  new Function("Deno","fetch",source)(Deno,fetch);
  const send=(body,headers={})=>handler(new Request("https://test.invalid/access",{
    method:"POST",headers:{"Content-Type":"application/json",...headers},body:JSON.stringify(body)
  }));
  return {send,handler};
}
const teacher={"x-rec-key":admin};
test("admin actions require the teacher key, never a student's login",async()=>{
  const {send}=server(()=>assert.fail("no DB query"));
  for(const action of ["issue","list","rotate","disable"]){
    assert.equal((await send({action},{"x-student-session":"A".repeat(52)})).status,401);
  }
  assert.equal((await send({action:"issue",name:"다른 이름",slug:"test-link"},teacher)).status,400);
  assert.equal((await send({action:"issue",name:"테스트",slug:"common"},teacher)).status,400);
  assert.equal((await send({action:"issue",name:"테스트",slug:"../demo"},teacher)).status,400);
});
test("new shared membership, code formatting, account identity and session digest",async()=>{
  const calls=[];
  const {send}=server(p=>{
    calls.push(p);
    if(p.p_action==="issue") return {ok:true};
    if(p.p_action==="login" && p.p_name==="테스트" && p.p_code_hash===calls[0].p_code_hash)
      return {slug:calls[0].p_slug,name:p.p_name,goal:null};
    if(p.p_action==="session" && p.p_session_hash===calls[1].p_session_hash) return {slug:calls[0].p_slug,name:"테스트",goal:null};
    return {error:"invalid"};
  });
  const issue=await send({action:"issue",name:"테스트"},teacher);
  const {code}=await issue.json();
  assert.match(code,/^([A-Z2-9]{4}-){3}[A-Z2-9]{4}$/);
  assert.match(calls[0].p_code_hash,/^[a-f0-9]{64}$/);
  const login=await send({action:"login",name:"  테스트  ",code:code.toLowerCase().replaceAll("-"," ")});
  const result=await login.json();
  assert.equal(result.name,"테스트"); assert.match(result.slug,/^bu-[0-9a-f]{32}$/);
  assert.equal(result.goal,null);
  assert.equal(result.token.length,52);
  assert.equal(login.headers.get("Cache-Control"),"no-store");
  assert.equal((await send({action:"session"},{"x-student-session":result.token})).status,200);
  assert.equal((await send({action:"login",name:"다른 이름",code})).status,401);
  assert.equal((await send({action:"login",name:"테스트",code:"wrong"})).status,401);
  assert.equal((await send({action:"issue",name:"신규"},teacher)).status,200);
  assert.match(calls.at(-1).p_slug,/^bu-[0-9a-f]{32}$/);
  assert.ok(!JSON.stringify(calls).includes(code.replaceAll("-","")));
  assert.ok(!JSON.stringify(calls).includes(result.token));
});
test("validates all required goal modes, real dates, score increments and allowlisted fields",async()=>{
  let last;
  const {send}=server(p=>{last=p;return {goal:p.p_goal,slug:p.p_slug};});
  const save=goal=>send({action:"goal",slug:shared,first:true,goal},{"x-student-session":"Z".repeat(52)});
  for(const goal of [{k:"o",o:"6.0",w:"유학"},{k:"e",e:"6.5",w:"취업"},
    {k:"b",o:"7.0",e:"6.5",w:"이민·비자",x:"2027-01-23",ns:"6.0"},
    {k:"s",w:"교환학생",L:"8.0",R:"9.0",W:"7.0",S:"6.5",no:"6.0",ns:"5.5"}]){
    const r=await save({...goal,name:"ignored",slug:"ignored",code:"ignored"});
    assert.deepEqual((await r.json()).goal,goal);
    assert.equal(last.p_first,true);
    assert.equal(last.p_slug,shared);
  }
  for(const goal of [{skip:1},{},{k:"x",w:"유학"},{k:"o",o:"7.0"},{k:"b",w:"유학",o:"6.0"},
     {k:"o",w:"기타",o:"9.5"},{k:"s",R:"3.0",w:"취업"},{k:"__proto__"},{w:"unknown"},
     {k:"e",e:"6.0",w:"유학",x:"2027-02-29"},{k:"e",e:"6.0",w:"취업",no:"6.1"},null])
    assert.equal((await save(goal)).status,400);
});
test("expired, rate-limited and unavailable DB never yield access or a new token",async()=>{
  for(const [error,status] of [["rate_limit",429],["expired",401],["offline",503]]){
    const {send}=server(()=>{if(error==="offline") throw Error("network");return {error};});
    const r=await send({action:"login",name:"테스트",code:"A".repeat(16)});
    assert.equal(r.status,status);
    assert.ok(!(await r.json()).token);
  }
});
test("protected recordings, grammar, transcription and feedback all check the session and slug",async()=>{
  const checked=[];
  const {handler}=server(p=>{checked.push(p);return {error:"expired"};});
  const headers={"x-student-session":"A".repeat(52)};
  const multipart=new FormData(); multipart.set("s",shared);
  for(const [path,body] of [["mine?s="+shared,null],["send",multipart],["stt?s="+shared,"audio"],
    ["parse",JSON.stringify({s:shared,text:"Hello"})],["fix",JSON.stringify({s:shared,items:[{text:"Hi"}]})]]){
    const r=await handler(new Request("https://test.invalid/"+path,{method:body?"POST":"GET",body,headers}));
    assert.equal(r.status,403,path);
  }
  assert.equal(checked.length,5);
  assert.ok(checked.every(p=>p.p_slug===shared && p.p_action==="session" && p.p_session_hash.length===64));
});

test("existing student AI access does not depend on the new enrolment RPC",async()=>{
  let queries=0;
  const {handler}=server(()=>{queries++;return {error:"expired"};});
  const r=await handler(new Request("https://test.invalid/mine?s=test-link"));
  assert.equal(r.status,403); // Fixture has no sendRec access.
  assert.equal(queries,0);
});

test("new accounts cannot use protected services before completing goals",async()=>{
  const {handler}=server(()=>({slug:shared,goal:null}));
  const r=await handler(new Request("https://test.invalid/parse",{method:"POST",
    headers:{"x-student-session":"A".repeat(52)},body:JSON.stringify({s:shared,text:"Hello"})}));
  assert.equal(r.status,403);
});
