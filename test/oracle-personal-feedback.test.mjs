import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {cleanFeedState,feedCandidates,muteCard,unmuteCard,nextFeedDirection,commitFeedPreference,saveNavigationProgress} from '../quanta-feed-rank.mjs';

const read=path=>readFileSync(new URL('../'+path,import.meta.url),'utf8');
const cards=[
 {id:'gmc-denali-2026',name:'GMC Denali',category:'Vehicles',feature:'Sierra vehicle',study:'Trucks'},
 {id:'radio-vintage',name:'Vintage Radio',category:'Music',feature:'Listen to radio',study:'Music'},
 {id:'museum-history',name:'History Museum',category:'Museums',feature:'Visit museum',study:'History'}
];

test('a Not for me choice suppresses a card for this visitor, never deletes it from the shared catalog',()=>{
 const original=cleanFeedState({following:['gmc-denali-2026'],counts:{'gmc-denali-2026':5000},
  viewed:{'gmc-denali-2026':12},transitions:{'radio-vintage':{'gmc-denali-2026':4},'gmc-denali-2026':{'museum-history':5}}});
 const muted=muteCard(original,'gmc-denali-2026');
 assert.ok(cards.some(c=>c.id==='gmc-denali-2026'));
 assert.deepEqual(muted.hidden,['gmc-denali-2026']);
 assert.ok(!muted.counts['gmc-denali-2026'],'old engagement cannot keep suggesting unwanted cards');
 assert.equal(muted.transitions['radio-vintage']?.['gmc-denali-2026'],undefined);
 assert.equal(muted.transitions['gmc-denali-2026'],undefined);
 for(const tab of ['public','for-you','following']){
  assert.ok(!feedCandidates(cards,tab,{...muted,quantScores:{'gmc-denali-2026':70}}).some(c=>c.id==='gmc-denali-2026'),tab);
  assert.notEqual(nextFeedDirection(cards,tab,muted,'radio-vintage').card?.id,'gmc-denali-2026');
 }
 assert.equal(original.hidden.length,0,'previous state stays unchanged');
 const restored=unmuteCard(muted,'gmc-denali-2026');
 assert.ok(feedCandidates(cards,'public',restored).some(c=>c.id==='gmc-denali-2026'));
 assert.equal(restored.hidden.length,0);
});
test('hidden preferences are sanitized, idempotent and persistable without personal narrative or secrets',()=>{
 const state=cleanFeedState({muted:['gmc-denali-2026','gmc-denali-2026','../bad','BAD'],
  counts:{'gmc-denali-2026':1}});
 assert.deepEqual(state.hidden,['gmc-denali-2026']);
 assert.deepEqual(muteCard(state,'../bad'),state);
 assert.deepEqual(muteCard(muteCard(state,'gmc-denali-2026'),'gmc-denali-2026').hidden,['gmc-denali-2026']);
 assert.deepEqual(cleanFeedState(JSON.parse(JSON.stringify(state))).hidden,['gmc-denali-2026']);
});
test('confirmed rejection survives stale navigation and restores one card without changing other preferences',()=>{
 let raw=JSON.stringify({following:['gmc-denali-2026'],hidden:['museum-history'],
  counts:{'gmc-denali-2026':12},viewed:{'gmc-denali-2026':3},
  transitions:{'radio-vintage':{'gmc-denali-2026':2}},lastUsed:'gmc-denali-2026'});
 const storage={getItem:()=>raw,setItem:(_,value)=>{raw=value}};
 const stale=cleanFeedState(JSON.parse(raw));
 assert.equal(commitFeedPreference(storage,'hide','gmc-denali-2026').ok,true);
 const saved=saveNavigationProgress(storage,stale);
 assert.equal(saved.ok,true);
 assert.deepEqual(saved.state.hidden,['museum-history','gmc-denali-2026']);
 assert.equal(saved.state.counts['gmc-denali-2026'],undefined);
 assert.equal(saved.state.viewed['gmc-denali-2026'],undefined);
 assert.equal(saved.state.transitions['radio-vintage'],undefined);
 assert.equal(saved.state.lastUsed,'');
 const restored=commitFeedPreference(storage,'restore-one','gmc-denali-2026');
 assert.equal(restored.ok,true);
 assert.deepEqual(restored.state.hidden,['museum-history']);
 assert.deepEqual(restored.state.following,['gmc-denali-2026']);
});
test('movie IDs remain distinct and can be saved as hidden preferences',()=>{
 const deck=read('oracle-card-deck.js');
 const source=deck.match(/function movieFeedId\(videoId\)\{[\s\S]*?\n\}/)[0];
 const movieFeedId=Function(source+';return movieFeedId')();
 const ids=['Qwerty12345','qwerty12345','Qwerty_1234'].map(movieFeedId);
 assert.equal(new Set(ids).size,ids.length);
 for(const id of ids)assert.deepEqual(muteCard(cleanFeedState({}),id).hidden,[id]);
});
test('automatic spotlights honor persisted hidden choices before and after initialization',()=>{
 const deck=read('oracle-card-deck.js');
 const source=deck.match(/function isHidden\(entry\)\{[\s\S]*?\n\}/)[0];
 const isHidden=Function('feedState','localStorage',source+';return isHidden')(
  null,{getItem:()=>JSON.stringify({hidden:['card-a']})});
 assert.equal(isHidden({feedId:'card-a'}),true);
 assert.equal(isHidden({feedId:'card-b'}),false);
 assert.match(deck,/const request=isHidden\(requested\)\?null:requested/);
 assert.match(deck,/!isHidden\(requested\)&&available\(requested\)/);
 assert.match(deck,/available\(requested\)&&!isHidden\(requested\)/);
});
test('original Oracle viewer hides inactive registered widgets, keeps an accessible feedback and restore control',()=>{
 const deck=read('oracle-card-deck.js'),css=read('oracle-card-deck.css'),html=read('index.html');
 assert.match(html,/id="oracleCardHide"/);
 assert.match(html,/id="oracleCardHiddenList"/);
 assert.match(deck,/commitOraclePreference\('hide',hiddenId\)/);
 assert.match(deck,/commitOraclePreference\('restore-one',id\)/);
 assert.match(deck,/oracleDeckManaged/);
 assert.match(css,/data-oracle-deck-managed/);
 assert.match(css,/#oracleCardStage/);
 assert.match(deck,/stage\.append\(entry\.node\)/,'use real source nodes, not duplicate previews');
 assert.doesNotMatch(deck,/cloneNode/);
});
