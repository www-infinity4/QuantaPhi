import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {chooseEntertainmentProgram, ENTERTAINMENT_CHANNELS} from '../infinity-entertainment-data.mjs';
import {mountEntertainmentCard} from '../infinity-entertainment-card.mjs';
const catalog = {now: channel => ({title: channel === 'starquest' ? 'Movie' : 'Episode', videoId: 'MqaN40sbap4', year: 1961}), valid: id => id === 'MqaN40sbap4'};
const read = file => readFileSync(new URL('../'+file,import.meta.url),'utf8');
test('only existing movie and scripted TV sources are permitted',()=>assert.deepEqual(ENTERTAINMENT_CHANNELS,['starquest','chiller']));
test('valid existing movie resolves without fetching or copying media',()=>assert.deepEqual(chooseEntertainmentProgram(catalog,'starquest'),{channel:'starquest',title:'Movie',year:1961,videoId:'MqaN40sbap4',poster:'https://i.ytimg.com/vi/MqaN40sbap4/hqdefault.jpg'}));
test('shopping and unknown channels fail closed',()=>{assert.equal(chooseEntertainmentProgram(catalog,'shoplc'),null);assert.equal(chooseEntertainmentProgram(catalog,'netflix'),null)});
test('missing or unverified catalog fails closed',()=>{assert.equal(chooseEntertainmentProgram(null,'starquest'),null);assert.equal(chooseEntertainmentProgram({now:()=>null},'starquest'),null)});
test('malformed or unsafe video ids are rejected',()=>{assert.equal(chooseEntertainmentProgram({now:()=>({title:'Bad',videoId:'../unsafe.mp4'})},'starquest'),null);assert.equal(chooseEntertainmentProgram({now:()=>({title:'Bad',videoId:'MqaN40sbap4'}),valid:()=>false},'starquest'),null)});
test('movie title must be present',()=>assert.equal(chooseEntertainmentProgram({now:()=>({title:'',videoId:'MqaN40sbap4'})},'starquest'),null));
test('card playback is user-initiated and iframe is removed on stage change',()=>{const source=read('infinity-entertainment-card.mjs');assert.match(source,/watch\.addEventListener\('click'/);assert.match(source,/new MutationObserver/);assert.match(source,/activeFrame\.remove\(\)/);assert.doesNotMatch(source,/autoplay=1/)});
test('card retains real Share Collect Build actions and accurate rights disclosure',()=>{const source=read('infinity-entertainment-card.mjs');assert.match(source,/mountCardActions\(/);assert.match(source,/does not import Netflix accounts/);assert.match(source,/Infinity TV program references/)});
test('homepage and Oracle deck register both entertainment and existing essentials banks',()=>{const html=read('index.html');const deck=read('oracle-card-deck.js');assert.match(html,/id="infinityEntertainmentCards"/);assert.match(html,/infinity-entertainment-card\.mjs/);for(const id of ['infinityEntertainmentCards','essentialsQuickCards'])assert.ok(deck.includes(`#${id} .iqc-card[data-source-id]`))});
test('only deactivating the entertainment card stops its player immediately',()=>{
 class Element extends EventTarget {
  constructor(tag){super();this.tagName=tag;this.children=[];this.dataset={};this.attributes={};}
  append(...nodes){for(const node of nodes){node.parent=this;this.children.push(node)}}
  replaceChildren(...nodes){this.children=[];this.append(...nodes)}
  setAttribute(key,value){this.attributes[key]=value}
  removeAttribute(key){delete this.attributes[key];delete this[key]}
  remove(){if(this.parent)this.parent.children=this.parent.children.filter(node=>node!==this)}
  click(){this.dispatchEvent(new Event('click'))}
 }
 const originals={document:globalThis.document,window:globalThis.window,location:globalThis.location};
 const document=new EventTarget();
 document.createElement=tag=>new Element(tag);
 document.getElementById=()=>null;
 const window=new EventTarget();
 globalThis.document=document;globalThis.window=window;globalThis.location=new URL('https://example.test/');
 try{
  const host=new Element('section');
  assert.equal(mountEntertainmentCard(host,catalog),true);
  const all=node=>[node,...node.children.flatMap(all)];
  const play=all(host).find(node=>node.className==='iec-play');
  play.click();
  assert.equal(all(host).filter(node=>node.tagName==='iframe').length,1);
  const deactivate=id=>{const event=new Event('oracle:card-deactivated');event.detail={id};document.dispatchEvent(event)};
  deactivate('source-other');
  assert.equal(all(host).filter(node=>node.tagName==='iframe').length,1);
  deactivate('source-infinity-entertainment');
  assert.equal(all(host).filter(node=>node.tagName==='iframe').length,0);
  assert.equal(play.hidden,false);
 } finally {
  for(const [key,value] of Object.entries(originals)){if(value===undefined)delete globalThis[key];else globalThis[key]=value}
 }
});
