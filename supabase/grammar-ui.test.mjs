// Exercise the real view handlers without requiring a live student or database.
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {bank,parser,app} from './grammar-fixtures.mjs';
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
const tick=()=>new Promise(r=>setImmediate(r));
test('tap each course example, expand every component and open original SVG without more network calls',async()=>{
  const {host,calls}=start();
  const labels=host.withClass('gr-examples')[0].children.slice(1);
  assert.equal(labels.length,6);
  for(const [i,label] of labels.entries()){
    const {analysis,sentence}=Object.values(bank)[i];
    label.click();await tick();assert.deepEqual(calls[i],['parse',sentence]);
    const units=host.withClass('gr-unit');
    assert.equal(units.length,analysis.chunks.length);
    for(const [j,u] of units.entries()){
      const c=analysis.chunks[j];u.click();
      const panel=host.withClass('gr-detail')[0];
      assert.equal(panel.hidden,false);assert.equal(u.getAttribute('aria-expanded'),'true');
      assert.equal(panel.withClass('gr-word').length,c.words.length);
      for(const word of c.words)assert.ok(panel.textContent.includes(word.note));
      assert.equal(panel.withClass('gr-phrase').length,c.parts.length);
      panel.button('접기').click();assert.equal(panel.hidden,true);
    }
    host.button('전체 구조').click();
    const svgGroups=host.withClass('gzph');assert.equal(svgGroups.length,analysis.chunks.length);
    svgGroups[0].click();assert.ok(svgGroups[0].classList.contains('on'));
    host.button('주성분').click();assert.equal(host.withClass('gr-unit').length,analysis.chunks.length);
    assert.equal(calls.length,i+1);
  }
});
test('switching examples during typing discards a stale result and malformed output clears the previous view',async()=>{
  const {host}=start(),input=host.withClass('gpzin')[0];
  host.button('관계절').click();input.value='Other sentence.';input.oninput();await tick();
  assert.equal(host.withClass('gr-unit').length,0);
  host.button('분석하기').click();await tick();
  assert.match(host.textContent,/문장 구조를 확인하지 못했어요/);
});
