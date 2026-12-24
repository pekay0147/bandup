// Exercise the real view handlers without requiring a live student or database.
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {bank,parser,app,grammarSource} from './grammar-fixtures.mjs';
class Element {
  constructor(tag){
    this.tag=tag;this.attrs={};this.children=[];this.value='';this.t='';this.clientWidth=300;
    this.style={setProperty(k,v){this[k]=v}};
    this.className='';
    this.classList={
      contains:k=>this.className.split(' ').includes(k),
      add:k=>this.className+=' '+k,
      remove:k=>this.className=this.className.split(' ').filter(x=>x!==k).join(' '),
      toggle:(k,on)=>on?this.classList.add(k):this.classList.remove(k),
    };
  }
  get all(){return [this,...this.children.flatMap(n=>n.all)]}
  get textContent(){return this.t+this.children.map(x=>x.textContent).join('')}
  set textContent(t){this.t=t;this.children=[]}
  append(...els){this.children.push(...els)}
  appendChild(e){this.append(e);return e}
  replaceChildren(...els){this.textContent='';this.append(...els)}
  setAttribute(k,v){this.attrs[k]=String(v);if(k==='class')this.className=v}
  getAttribute(k){return this.attrs[k]}
  getContext(){return {measureText:t=>({width:t.length*9})}}
  focus(){}
  click(){this.onclick?.({stopPropagation(){}})}
  withClass(c){return this.all.filter(e=>e.classList.contains(c))}
  button(s){const found=this.all.find(e=>e.tag==='button'&&e.textContent===s);assert.ok(found,s);return found}
}
function start(){
  const host=new Element('main'), document={body:host,createElement:t=>new Element(t),createElementNS:(_,t)=>new Element(t)};
  const calls=[],read=parser().cleanParse;
  const post=async(route,body)=>{
    const {text}=JSON.parse(body);calls.push([route,text]);
    const item=Object.values(bank).find(row=>row.sentence===text);
    if(!item)throw Error('invalid_analysis');
    return {...read(item.analysis,text),source:'course'};
  };
  const src=app.slice(app.indexOf('let GMR='),app.indexOf('let BR=null;',app.indexOf('let GMR=')));
  const run=new Function('document','aiPost',`
    const el=(t,c,x)=>{const e=document.createElement(t);if(c)e.className=c;if(x!=null)e.textContent=x;return e};
    const D={gparse:true},store={get:()=>[]},aiErrMsg=e=>String(e),slug="test",aiMock=()=>false,aiBase=()=>"offline",getComputedStyle=()=>({}),addEventListener=()=>{},touchDay=()=>{},secHead=()=>el("h2");
    ${src}
    renderParser(document.body)`);
  run(document,post);return {host,calls};
}
function enter(host,sentence){
  const input=host.withClass('gpzin')[0];
  input.value=sentence;input.oninput();
  return host.button('분석하기').onclick();
}
test('the initial diagram uses the same answer as the seeded teacher example',()=>{
  const sample=new Function(grammarSource(app)+';return GR_SAMPLE')();
  assert.deepEqual(sample,bank.double.analysis);
});
test('original one-button form and expandable diagram work with every course answer',async()=>{
  const {host,calls}=start();
  const form=host.withClass('gpz')[0];
  assert.deepEqual(form.children.map(e=>e.tag),['h2','textarea','div','p','div','p','div','p']);
  assert.deepEqual(host.all.filter(e=>e.tag==='button').map(e=>e.textContent),['분석하기']);
  assert.equal(host.withClass('gzph').length,5);
  assert.equal(calls.length,0);
  for(const [i,{sentence,analysis}] of Object.values(bank).entries()){
    await enter(host,sentence);
    assert.deepEqual(calls[i],['parse',sentence]);
    const groups=host.withClass('gzph'),branches=host.withClass('gzbr');
    assert.equal(groups.length,analysis.chunks.length);
    assert.equal(branches.length,groups.length);
    const rows=host.withClass('gpzscroll')[0].children;
    assert.ok(rows.length && rows.every(e=>e.tag==='svg'));
    for(const [j,group] of groups.entries()){
      group.click();
      assert.ok(group.classList.contains('on'));
      assert.ok(branches[j].classList.contains('open'));
      group.onkeydown({key:'Enter',preventDefault(){}});
      assert.ok(!branches[j].classList.contains('open'));
    }
    assert.equal(calls.length,i+1);
  }
});
test('subject → relative clause → word keeps the original two-level interaction',async()=>{
  const {host,calls}=start();
  await enter(host,bank.relative.sentence);
  const subject=host.withClass('gzph')[0];
  assert.ok(subject.textContent.includes('주어'));
  subject.click();
  const branch=host.withClass('gzbr')[0];
  const clause=branch.withClass('gzpart').find(e=>e.textContent.includes('관계절'));
  clause.click();
  const open=branch.withClass('gzbr2').find(e=>e.classList.contains('open'));
  const words=open.withClass('gzleaf2');
  assert.deepEqual(words.map(w=>w.withClass('gzlw')[0].textContent),['that','I','bought','yesterday']);
  words[0].click();
  assert.match(host.withClass('gpznote')[0].textContent,/관계대명사/);
  subject.click();assert.ok(!open.classList.contains('open'));
  assert.equal(calls.length,1);
});
test('object expands into the embedded subject and verb without a second request',async()=>{
  const {host,calls}=start();
  await enter(host,bank.content.sentence);
  assert.deepEqual(host.withClass('gzrk').map(x=>x.textContent),['주어','동사','목적어']);
  host.withClass('gzph')[2].click();
  const object=host.withClass('gzbr')[2];
  object.withClass('gzpart')[1].click();
  const words=object.withClass('gzleaf2');
  words[0].click();assert.match(host.withClass('gpznote')[0].textContent,/명사절 안에서 주어/);
  words[1].click();assert.match(host.withClass('gpznote')[0].textContent,/명사절의 동사/);
  assert.equal(calls.length,1);
});
test('editing a pending sentence discards stale results and invalid answers leave the diagram empty',async()=>{
  const {host}=start(),input=host.withClass('gpzin')[0];
  const pending=enter(host,bank.relative.sentence);
  input.value='Other sentence.';input.oninput();await pending;
  assert.equal(host.withClass('gzph').length,0);
  await host.button('분석하기').onclick();
  assert.match(host.textContent,/문장 구조를 확인하지 못했어요/);
  assert.equal(host.withClass('gzph').length,0);
});
