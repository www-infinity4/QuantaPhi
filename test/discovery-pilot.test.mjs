import test from 'node:test';
import assert from 'node:assert/strict';
import {discovery} from '../pilots/discovery.mjs';
const candidates=['music','movies','entertainment','AI','unfamiliar'].map(id=>({
 id,source:'https://example.org/'+id,rights:'link only',verified:true
}));
const storage=()=>({getItem(){return this.value},setItem(_,v){this.value=v}});
test('cold start deduplicates reviewed links and holds uncertain rights',()=>{
 const {ready,held}=discovery(storage()).review([...candidates,...candidates,{id:'unknown'}, {...candidates[0],id:'new',verified:false}]);
 assert.equal(ready.length,5);
 assert.ok(ready.every(r=>r.linkOnly&&r.source&&r.why));
 assert.equal(held.length,2);
});
test('keep and explore persist, skip lasts one session and never show survives reopening',()=>{
 const store=storage(),pilot=discovery(store);
 ['Keep','Skip','Never show','Explore together'].forEach((choice,i)=>pilot.choose(candidates[i].id,choice));
 assert.deepEqual(pilot.review(candidates).ready.map(r=>r.id),['music','AI','unfamiliar']);
 const next=discovery(store).review(candidates);
 assert.deepEqual(next.ready.map(r=>r.why),['Keep','New suggestion for review','Explore together','New suggestion for review']);
 assert.ok(!next.ready.some(r=>r.id==='entertainment'));
});
