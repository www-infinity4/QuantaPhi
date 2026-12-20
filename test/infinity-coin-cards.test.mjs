import {test} from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {findCard} from '../bubbles-card-catalog.mjs';
import {lookupQuickCard,searchQuickCards} from '../quick-card-search-core.mjs';

const page=fs.readFileSync(new URL('../infinity-coin-cards.html',import.meta.url),'utf8');
const client=fs.readFileSync(new URL('../infinity-coin-cards.mjs',import.meta.url),'utf8');

test('both Infinity braided coins have distinct but consistent research cards',()=>{
 for(const id of ['cardone-notes','alien-coin']){
  assert.match(page,new RegExp('id="'+id+'"'));
  assert.match(page,new RegExp('data-coin="'+id+'"'));
 }
 assert.match(page,/INFINITY BRAID/);
 assert.match(page,/CARDONE/);
 assert.match(page,/ALIEN/);
 assert.match(page,/Not verified/);
 assert.match(page,/Not established/);
 assert.match(page,/has not approved or issued/);
 assert.doesNotMatch(page,/href="\/cardone-capital\.html/);
 assert.doesNotMatch(page,/\b(?:guaranteed returns|fixed \$1 value|SEC approved)\b/i);
});

test('QuantaPhi/Bubbles and typed search resolve to the real internal coin cards',()=>{
 for(const [id,term,fragment] of [
  ['infinity-cardone-notes','cardone capital notes','#cardone-notes'],
  ['infinity-alien-coin','alien coin','#alien-coin']
 ]){
  const card=findCard(id),result=lookupQuickCard(id);
  assert.equal(card.id,id);
  assert.equal(card.repository,'www-infinity4/QuantaPhi');
  assert.ok(card.url.endsWith(fragment));
  assert.equal(result.id,id);
  assert.equal(result.internal,true);
  assert.ok(result.route.endsWith(fragment));
  assert.ok(searchQuickCards(term).some(c=>c.id===id));
 }
});

test('refresh never mints or reads wallet secrets and remains honest about model readiness',()=>{
 assert.match(client,/cache:'no-store'/);
 assert.match(client,/No tokens minted by this check/);
 assert.match(client,/model, account and wallet operations not yet verified/);
 assert.match(client,/mountCardActions/);
 for(const forbidden of ['localStorage','walletAddress','POST','api/tokens'])assert.ok(!client.includes(forbidden));
 assert.equal(client.includes('/api/tokens'),false);
});

test('Alien Coin wallet reader uses protected first-party API and avoids false empty balances',()=>{
 const wallet=fs.readFileSync(new URL('../wallet-runtime.js',import.meta.url),'utf8');
 assert.match(wallet,/fetch\('\/alien-coin\/api\/tokens'/);
 assert.match(wallet,/location\.origin!=='https:\/\/quantaphi\.org'/);
 assert.match(wallet,/credentials:'omit'/);
 assert.match(wallet,/stillSelected!==session/);
 assert.match(wallet,/count:null,status:'Alien Coin ledger unavailable or not authorized/);
 assert.doesNotMatch(wallet,/fetch\('https:\/\/alien-coin\.marvaseater\.workers\.dev\/api\/tokens'/);
 assert.match(wallet,/Cardone is not an owned security, balance or mint/);
 assert.match(wallet,/StarCoin · Quants · Music Quants · Infinity · Alien Coin · GITs · Bubble Bits · Cardone Notes reference/);
 assert.match(wallet,/data-control-phi-wallet-alien-coins>—/);
});
