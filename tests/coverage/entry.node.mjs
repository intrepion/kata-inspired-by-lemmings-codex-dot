import test from 'node:test';
import assert from 'node:assert/strict';
import {gardens} from '../../src/levels.ts';
import {SAVE_KEY} from '../../src/progress.ts';

test('the garden UI restores the next garden, operates its controls and clears the journal only on confirmation', async () => {
 const nodes = new Map(), events = new Map(), labels = new Set();
 const initial = JSON.stringify({version:1,best:[gardens[0].quota,0,0,0,0,0]});
 const storage = new Map([[SAVE_KEY,initial]]);
 const ctx = new Proxy({fillText(t){labels.add(t);}}, {get(o,k){return o[k] ?? (()=>({addColorStop(){}}));}});
 const docEl = {style:{setProperty(){}}};
 class Element {
   constructor(tagName='DIV'){ this.tagName=tagName;this.style={}; this.classList={toggle(){}}; this.attrs={}; }
   set innerHTML(value){ for(const [,tag,id] of value.matchAll(/<(\w+)[^>]* id="([^"]+)"/g)){const el=new Element(tag.toUpperCase());el.id=id;nodes.set(id,el);} this.html=value;}
   replaceChildren(...children){this.children=children;for(const child of children)if(child.id)nodes.set(child.id,child);}
   setAttribute(k,v){this.attrs[k]=v;}
   click(ev={}){if(!this.disabled)this.onclick?.(ev);}
   showModal(){this.open=true;}
   close(){this.open=false;}
   getContext(){return ctx;}
   focus(){this.focused=true;}
   getBoundingClientRect(){return {left:0,top:0,width:960,height:480};}
 }
 nodes.set('app',new Element());
 const $=(id)=> {const el=nodes.get(id);assert.ok(el,id);return el;};
 globalThis.document={getElementById:id=>nodes.get(id),createElement:tag=>new Element(tag.toUpperCase()),documentElement:docEl,addEventListener:(k,v)=>events.set(k,v)};
 globalThis.localStorage={getItem:k=>storage.get(k)??null,setItem:(k,v)=>storage.set(k,v)};
 let frame;
 globalThis.requestAnimationFrame=(fn)=>{frame=fn;};
 await import('../../src/main.ts');
 assert.equal($('garden-name').textContent,gardens[1].name);
 assert.equal($('gardens').children[1].attrs['aria-current'],'step');
 assert.equal($('gardens').children[2].disabled,true);
 assert.ok(labels.has('SHELTER')&&labels.has('CREW'));
 $('speed').value='2';$('speed').onchange();
 const key=(key,code='',target=$('garden'))=>{let blocked=false;events.get('keydown')({key,code,target,preventDefault(){blocked=true;}});return blocked;};
 assert.ok(key(' ','Space')); assert.match($('mode').textContent,/WALKING · 2/);
 frame(100);assert.notEqual($('crew-summary').textContent,'0 active · 0.0s');
 $('help').click();assert.ok($('help-dialog').open); assert.match($('mode').textContent,/PAUSED/);
 assert.equal(key(' ','Space'),false);
 $('ready').click();assert.equal($('help-dialog').open,false);
 $('step-size').value='60';assert.ok(key('.'));
 assert.match($('crew-1').textContent,/column| · /);
 $('crew-1').click();assert.match($('selection').textContent,/Glowling 1/);
 assert.equal(key(' ','Space',$('step-size')),false);
 key('2'); assert.match($('skill-desc').textContent,/Place 12 rising steps/);
 const charges=Number($('charge-builder').textContent);
 assert.ok(charges>0);
 assert.equal(key('Enter','',$('mode')),false);
 assert.ok(key('Enter'));
 assert.match($('message').textContent,/Builder assigned.*Resume when ready/);
 assert.equal(Number($('charge-builder').textContent),charges-1);
 key('r');assert.equal(Number($('charge-builder').textContent),charges);
 assert.match($('crew-summary').textContent,/0 active/);
 $('garden').click({clientX:0,clientY:0});
 assert.match($('message').textContent,/No traveler.*No charge used/);
 key(' ','Space');document.hidden=true;events.get('visibilitychange')();assert.match($('mode').textContent,/PAUSED/);
 const paused=$('crew-summary').textContent;
 frame(300);assert.equal($('crew-summary').textContent,paused);
 document.hidden=false;events.get('visibilitychange')();assert.match($('mode').textContent,/PAUSED/);
 $('reset').click();$('cancel-reset').click();assert.equal(storage.get(SAVE_KEY),initial);
 $('reset').click();$('confirm-reset').click();
 assert.equal($('garden-name').textContent,gardens[0].name);
 assert.equal($('gardens').children[1].disabled,true);
 assert.deepEqual(JSON.parse(storage.get(SAVE_KEY)).best,[0,0,0,0,0,0]);
 // An unaffordable skill and a pre-release Apply can't change the toolkit.
 assert.equal($('skill-builder').disabled,true);
 $('apply').onclick();
 $('crew-1').onclick();
 assert.match($('selection').textContent,/Choose a skill/);
 assert.equal(Number($('charge-basher').textContent),1);
 $('step-size').value='1';
 for(let i=0;i<250 && !$('crew-1').textContent.endsWith('47');i++)$('step').click();
 assert.ok($('crew-1').textContent.endsWith('47'),'first crew member reaches the wall');
 $('skill-basher').click();
 $('garden').click({clientX:380,clientY:390});
 assert.equal($('garden').focused,true);
 assert.match($('message').textContent,/Basher assigned/);
 assert.equal(Number($('charge-basher').textContent),0);
 const write=globalThis.localStorage.setItem;
 globalThis.localStorage.setItem=()=>{throw new Error('quota unavailable');};
 $('step-size').value='60';
 for(let i=0;i<12 && $('result').hidden;i++)$('step').click();
 assert.equal($('rescued').textContent,'5');
 assert.match($('mode').textContent,/GARDEN COMPLETE/);
 assert.match($('result').html,/Your crew found home/);
 assert.match($('save-state').textContent,/Storage unavailable/);
 assert.equal($('gardens').children[1].disabled,false,'journal unlock is still available in memory');
 assert.equal(JSON.parse(storage.get(SAVE_KEY)).best[0],0,'failed save cannot overwrite persisted progress');
 globalThis.localStorage.setItem=write;
 $('result-action').click();
 assert.equal($('garden-name').textContent,gardens[1].name);
 // Walking into the gap without building a bridge should fail and offer a clean retry.
 for(let i=0;i<12 && $('result').hidden;i++)$('step').click();
 assert.match($('result').html,/The route needs another try/);
 assert.match($('result').html,/The rescue quota is no longer possible/);
 assert.equal($('step').disabled,true);
 $('result-action').click();
 assert.equal($('result').hidden,true);
 assert.equal($('lost').textContent,'0');
 assert.equal(Number($('charge-builder').textContent),1);

 // A denied skill must leave the active traveler and charge unchanged.
 $('step-size').value='1';$('step').click();$('crew-1').click();
 $('skill-release').click();$('apply').onclick();
 assert.match($('message').textContent,/cannot use Release.*No charge used/);
 assert.match($('selection').textContent,/walk/);

 // Follow the campaign through its existing roster and skill controls.
 const assign=(id,skill)=>{
  $('skill-'+skill).click();$('crew-'+id).click();
  if(!$('apply').disabled)$('apply').click();
 };
 for(let garden=1;garden<gardens.length;garden++){
  assert.equal($('garden-name').textContent,gardens[garden].name);
  $('step-size').value='1';
  for(let t=0;t<6000&&$('result').hidden;t++){
   for(let id=1;id<=gardens[garden].crew;id++){
    const card=$('crew-'+id);
    if(card.disabled)continue;
    const column=Number(card.textContent.split(' · ').at(-1));
    if((garden===1||garden===5)&&column===42&&!$('skill-builder').disabled)assign(id,'builder');
    if(garden===2&&!card.textContent.includes('☂')){
     assign(id,'umbrella');
     assert.match(card.textContent,/☂/);
     assert.match($('selection').textContent,/umbrella/);
    }
    if(garden===3&&column===38&&!$('skill-digger').disabled)assign(id,'digger');
    if(garden===4&&id===1&&column===20&&!$('skill-blocker').disabled)assign(id,'blocker');
    if(((garden===4&&column===64)||(garden===5&&column===79))&&!$('skill-basher').disabled)assign(id,'basher');
   }
   $('step').click();
  }
  assert.match($('mode').textContent,/GARDEN COMPLETE/,gardens[garden].name);
  const terminal=$('crew-summary').textContent;
  $('pause').onclick();assert.equal($('crew-summary').textContent,terminal);
  if(garden===5)assert.match($('result').html,/The observatory is alight.*Replay campaign/s);
  $('result-action').click();
 }
 assert.equal($('garden-name').textContent,gardens[0].name);
 assert.match($('progress-label').textContent,/6 \/ 6/);
});
