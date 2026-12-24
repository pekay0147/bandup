// Small DOM fixture for the real app startup and form handlers. All requests stay in memory.
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
import assert from 'node:assert/strict';
import {test} from 'node:test';

const source=readFileSync("app.js","utf8");
const tick=()=>new Promise(r=>setImmediate(r));
const event={preventDefault(){}};
class Element{
  constructor(name){
    this.tagName=name.toUpperCase(); this.children=[]; this.style={setProperty(){}}; this.dataset={};
    this.classList={add(){},remove(){},toggle(){},contains(){return false}};
    this.listeners={}; this.attrs={}; this.value=""; this.t="";
  }
  append(...nodes){for(const n of nodes){this.children.push(n); if(typeof n==="object") n.parentNode=this}}
  prepend(...nodes){this.children.unshift(...nodes)}
  replaceChildren(...nodes){this.textContent="";this.append(...nodes)}
  replaceWith(n){this.parentNode.children[this.parentNode.children.indexOf(this)]=n;n.parentNode=this.parentNode}
  setAttribute(k,v){this.attrs[k]=v}
  getAttribute(k){return this.attrs[k]}
  removeAttribute(k){delete this.attrs[k]}
  addEventListener(k,fn){this.listeners[k]=fn}
  focus(){}
  querySelector(){return null}
  querySelectorAll(){return []}
  get all(){return [this,...this.children.flatMap(c=>typeof c==="object"?c.all:[])]}
  get elements(){return this.all.filter(x=>["SELECT","INPUT","BUTTON"].includes(x.tagName))}
  set textContent(t){this.t=t;this.children=[]}
  get textContent(){return this.t+this.children.map(c=>c.textContent??c).join("")}
}
function run({saved={},request,link="",shared=!link,hash="",search=""}){
  const app=new Element("div"), nav=new Element("nav"), body=new Element("body"),els={"#app":app,"#who":new Element("span"),".brand":new Element("div"),"#tabs nav":nav};
  const errors=[],resources=[];
  const make=(t,v="")=>Object.assign(new Element(t),{textContent:v});
  const document={createElement:make,createTextNode:x=>make("text",x),body,documentElement:new Element("html"),querySelector:k=>els[k]||null,
      querySelectorAll:()=>[],addEventListener(){},getElementById(){return null}};
  const ctx={document,location:{pathname:"/bandup/",hostname:"test.invalid",hash,search,protocol:"https:",replace:path=>ctx.nextPath=path,reload:()=>ctx.reloaded=true},
    console:{log(){},error:e=>errors.push(e),warn(){}},navigator:{userAgent:""},URLSearchParams,URL,TextEncoder,
    localStorage:{getItem:k=>saved[k]??null,setItem:(k,v)=>saved[k]=v,removeItem:k=>delete saved[k]},
    sessionStorage:{getItem:()=>null,removeItem(){}}, AbortController,addEventListener(){},setTimeout(){},setInterval(){},clearTimeout(){},clearInterval(){},
    scrollTo(){},matchMedia:()=>({matches:false}),BANDUP_SLUG:link,BANDUP_START:shared,
    fetch:async (url,opt)=>{
      if(url.endsWith("/access")) return request(JSON.parse(opt.body),opt.headers);
      resources.push(url);
      if(url==="data/students/test-link.json") return Response.json({...JSON.parse(readFileSync("data/students/release-r8k5.json")),slug:"test-link",name:"테스트"});
      if(url.startsWith("data/") && !url.includes('..')){try{return Response.json(JSON.parse(readFileSync(url)))}catch{}}
      return Response.json({},{status:404});
    }};
  ctx.window=ctx;
  vm.runInNewContext(source,ctx,{filename:"app.js"});
  function find(predicate){const x=app.all.find(predicate);assert.ok(x,"missing "+predicate+" in "+app.textContent.slice(0,100));return x}
  const button=t=>find(x=>x.tagName==="BUTTON" && x.textContent===t);
  const input=id=>find(x=>x.id===id);
  async function login(name,code){
    input("student-text").value=name; input("student-password").value=code;
    await find(n=>n.tagName==="FORM").onsubmit(event); await tick();
  }
  const change=(k,v)=>{const ctrl=input("g-"+k);ctrl.value=v;ctrl.onchange();ctrl.listeners.change()};
  async function submit(){find(n=>n.tagName==="FORM").onsubmit(event); await tick();}
  return {saved,app,nav,login,button,find,input,submit,change,resources,ctx,errors};
}
const token="A".repeat(52), fixture={slug:"bu-"+"a".repeat(32),name:"테스트",token,goal:null};
const savedKey="bu.student.session.v1";
const expired=()=>Response.json({error:"expired"},{status:401});
test("Instagram link ignores personal slugs and cached profiles, wrong input cannot load cards",async()=>{
  const s=run({hash:"#test-link",search:"?s=test-link",saved:{"bandup-slug":JSON.stringify("test-link"),"bandup-profile-test-link":JSON.stringify({goal:{skip:1}})},request:()=>Response.json({error:"invalid"},{status:401})});
  await s.login("테스트","wrong");
  assert.match(s.app.textContent,/이름과 코드를 확인/);
  assert.equal(s.button("다음").disabled,false);
  assert.equal(s.resources.some(u=>u.includes("students")),false);
  assert.equal(s.nav.children.length,0);
});
test("sign in, all screenshot fields, retry after failure, server receipt, second visit, edit",async()=>{
  let serverGoal=null, fail=true;
  function request(p,h){
    if(p.action==="login")return Response.json(fixture);
    assert.equal(h["x-student-session"],token);
    if(p.action==="goal"){
      if(fail) return Response.json({error:"network"},{status:503});
      assert.equal(p.first,!serverGoal);
      serverGoal=p.goal;
    }
    return Response.json({...fixture,goal:serverGoal});
  }
  const s=run({request});
  await s.login("테스트","temporary-code");
  assert.ok(!JSON.stringify(s.saved).includes("temporary-code"));
  assert.match(s.app.textContent,/목표가 뭐예요/);
  assert.equal(s.resources.some(u=>u.includes("students")),false);
  s.button("둘 다").onclick();s.change("o","7.0");s.change("e","6.5");
  s.button("이민·비자").onclick();s.change("x","2027-01-23");s.change("ns","6.0");
  await s.submit();assert.match(s.app.textContent,/저장하지 못했어요/);
  assert.equal(s.input("g-o").value,"7.0");assert.equal(s.button("시작하기").disabled,false);
  fail=false;await s.submit();
  assert.deepEqual(serverGoal,{k:"b",o:"7.0",e:"6.5",w:"이민·비자",x:"2027-01-23",ns:"6.0"});
  assert.deepEqual(s.errors,[]);
  assert.match(s.app.textContent,/테스트님/);
  assert.ok(s.resources.includes("data/starter.json")); assert.equal(s.saved["bandup-slug"],undefined);
  const again=run({saved:s.saved,request});await tick();
  assert.match(again.app.textContent,/목표 오버롤 7.0, 이치 6.5/);
  assert.doesNotMatch(again.app.textContent,/목표가 뭐예요/);
  again.find(x=>x.tagName==="BUTTON"&&x.textContent.includes("내 목표")).onclick();
  again.button("과목별").onclick();again.change("S","7.5"); assert.equal(again.button("저장하기").disabled,true);
  for(const k of ["L","R","W"]) again.change(k,"7.0");
  await again.submit();
  assert.equal(serverGoal.S,"7.5");assert.equal(serverGoal.o,undefined);
  await again.button("로그아웃").onclick();
  assert.equal(s.saved[savedKey],undefined); assert.ok(again.ctx.reloaded);
});
test("same shared page and starter material, separate goals and local study records",async()=>{
  const saved={"bandup-slug":JSON.stringify("test-link")};
  let goal=null;
  function request(p){
    if(p.action==="goal") goal=p.goal;
    return Response.json({...fixture,goal});
  }
  const s=run({request,saved});await s.login("테스트","code");assert.doesNotMatch(s.app.textContent,/건너뛰기|미정/);
  assert.equal(s.button("시작하기").disabled,true);await s.submit();assert.equal(goal,null);
  s.button("오버롤").onclick();s.change("o","7.0");await s.submit();assert.equal(goal,null);
  s.button("유학").onclick();assert.equal(s.button("시작하기").disabled,false);await s.submit();
  assert.deepEqual(goal,{k:"o",o:"7.0",w:"유학"});assert.match(s.app.textContent,/테스트님/);
  assert.equal(s.ctx.nextPath,undefined);assert.equal(saved["bandup-slug"],JSON.stringify("test-link"));
  const next=run({request});await next.login("테스트","code");
  assert.doesNotMatch(next.app.textContent,/목표가 뭐예요/);
  await s.button("로그아웃").onclick();
  const other=run({saved,request:()=>Response.json({...fixture,slug:"bu-"+"b".repeat(32),name:"두번째",goal:null})});
  await other.login("두번째","new-code");assert.match(other.app.textContent,/목표가 뭐예요/);
  assert.doesNotMatch(other.app.textContent,/테스트님/);
  const another=run({request:()=>Response.json({...fixture,slug:"bu-"+"b".repeat(32),name:"두번째",goal:{k:"e",e:"6.0",w:"기타"}})});
  await another.login("두번째","new-code");
  for(const app of [s,next,another]){
    assert.ok(app.resources.includes("data/starter.json"));
    assert.equal(app.resources.some(url=>url.includes("/students/")),false);
    assert.equal(app.ctx.nextPath,undefined);
  }
  assert.equal(next.nav.textContent,another.nav.textContent);
});
test("expired or missing server, and unchanged legacy links even when a shared session exists",async()=>{
  const expiredRoot=run({request:expired,saved:{[savedKey]:JSON.stringify(token)}});await tick();
  assert.ok(expiredRoot.button("다음"));assert.equal(expiredRoot.saved[savedKey],undefined);
  const saved={[savedKey]:JSON.stringify(token),"bandup-slug":JSON.stringify("test-link")};
  const legacy=run({saved,link:"test-link",request:()=>assert.fail()});await tick();
  assert.match(legacy.app.textContent,/테스트님/);assert.doesNotMatch(legacy.app.textContent,/본인인증/);
  const bookmark=run({shared:false,saved,request:()=>assert.fail()});await tick();
  assert.equal(bookmark.ctx.nextPath,"u/test-link/");
  const offline=run({saved,request:()=>{throw new Error("offline")}});await tick();
  assert.ok(offline.button("다시 시도"));assert.ok(!offline.resources.includes("data/starter.json"));
  const demo=run({link:"demo",request:()=>assert.fail()});await tick();
  assert.ok(demo.resources.includes("data/students/demo.json"));
});
test("teacher console issues a code, displays goals without recordings, and clears on key change",async()=>{
  const elements={};
  for(const id of ["who","key","clearKey","f","out","members","issue","issued","studentName","showMembers","status","students"])
    elements["#"+id]=new Element("div");
  const requests=[];
  const ctx={document:{createElement:t=>new Element(t),querySelector:k=>elements[k],querySelectorAll:()=>[]},
    URLSearchParams,URL,AbortSignal,location:{search:"",href:"https://test.invalid/bandup/rec.html"},
    localStorage:{removeItem(){}},setTimeout(){},fetch:async(url,opt)=>{
      assert.equal(opt.headers["x-rec-key"],"test-only");
      const p=JSON.parse(opt.body);requests.push(p);
      if(p.action==="issue") return Response.json({ok:true,code:"example-only"});
      return Response.json({students:[{slug:"test-link",active:true,name:"테스트",goal:{k:"b",o:"7.0",e:"6.5",x:"2027-01-23",w:"이민·비자",ns:"6.0"}},
        {slug:"bu-second",active:true,name:"학생",goal:null}]});
    }};
  elements["#issue"].reset=()=>{};
  vm.runInNewContext(readFileSync("rec.html","utf8").split("<script>")[1].split("</script>")[0],ctx);
  elements["#key"].value="test-only";
  elements["#studentName"].value="테스트";
  elements["#issue"].onsubmit(event);await tick();
  assert.deepEqual(requests,[{action:"issue",name:"테스트"},{action:"list"}]);
  assert.match(elements["#issued"].textContent,/example-only/);assert.match(elements["#issued"].textContent,/bandup\/start\.html/);
  for(const v of ["오버롤 7.0","이치 6.5","이민·비자","2027-01-23","현재 스피킹 · 6.0","입력 전"])
    assert.ok(elements["#students"].textContent.includes(v));
  elements["#key"].oninput();
  assert.equal(elements["#students"].textContent,""); assert.equal(elements["#issued"].textContent,"");
});

test("incomplete, skipped and undecided goals cannot unlock the app even on reload",async()=>{
  for(const goal of [null,{skip:1},{k:"x",w:"유학"},{k:"s",w:"유학",S:"7.0"},{k:"o",o:"6.5"}]){
    const app=run({saved:{[savedKey]:JSON.stringify(token)},request:()=>Response.json({...fixture,goal})});
    await tick();
    assert.match(app.app.textContent,/목표가 뭐예요/); assert.doesNotMatch(app.app.textContent,/건너뛰기|미정/);
    assert.ok(!app.resources.includes("data/starter.json")); assert.equal(app.nav.children.length,0);
  }
});
