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
 assert.ok(key('Enter'));
 assert.match($('message').textContent,/Builder assigned.*Resume when ready/);
 assert.equal(Number($('charge-builder').textContent),charges-1);
 key('r');assert.equal(Number($('charge-builder').textContent),charges);
 assert.match($('crew-summary').textContent,/0 active/);
 $('garden').click({clientX:0,clientY:0});
 assert.match($('message').textContent,/No traveler.*No charge used/);
 key(' ','Space');document.hidden=true;events.get('visibilitychange')();assert.match($('mode').textContent,/PAUSED/);
 $('reset').click();$('cancel-reset').click();assert.equal(storage.get(SAVE_KEY),initial);
 $('reset').click();$('confirm-reset').click();
 assert.equal($('garden-name').textContent,gardens[0].name);
 assert.equal($('gardens').children[1].disabled,true);
 assert.deepEqual(JSON.parse(storage.get(SAVE_KEY)).best,[0,0,0,0,0,0]);
 // An unaffordable skill and a pre-release Apply can't change the toolkit.
 assert.equal($('skill-builder').disabled,true);
 $('apply').onclick();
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
});
