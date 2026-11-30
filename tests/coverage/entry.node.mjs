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
});
