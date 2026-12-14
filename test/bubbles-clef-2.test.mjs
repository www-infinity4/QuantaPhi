import test from 'node:test';
import assert from 'node:assert/strict';
import worker from '../workers/bubbles-tools/worker.mjs';

const prompt='Clef 2: Did every test pass? | All 12 tests passed.';
async function run(request,answer=0.9927,auth='Bearer synthetic',verified=true){
 const calls=[];
 const original=globalThis.fetch;
 globalThis.fetch=async(url,init)=>{
  calls.push({url,auth:init.headers.Authorization,body:JSON.parse(init.body)});
  if(answer===429)return new Response('busy',{status:429,headers:{'Retry-After':'12'}});
  return Response.json({success:true,result:{answers:{decision:{type:'noul',noul:answer}}}});
 };
 try{
  const res=await worker.fetch(new Request('https://example.com/v1/assist',{method:'POST',
   headers:{Origin:'https://quantaphi.org',Authorization:auth},
   body:JSON.stringify({request,input:'private history',walletToken:'private wallet'})}),
   {BRAIN:{fetch:async()=>new Response(null,{status:verified?204:403})},WATSON_OWNER_AI_TOKEN:'provider',
   AI:{run(){calls.push('shared')}}});
  return {status:res.status,data:await res.json(),calls};
 }finally{globalThis.fetch=original}
}

test('Clef 2 sends only evidence and question through verified owner inference',async()=>{
 const {status,data,calls}=await run(prompt);
 assert.equal(status,200);
 assert.equal(calls.length,1);
 assert.match(calls[0].url,/\/ai\/run\/@cf\/cloudflare\/clef-2$/);
 assert.equal(calls[0].auth,'Bearer provider');
 assert.deepEqual(calls[0].body,{model:'clef-2',state:'All 12 tests passed.',questions:{decision:{type:'noul',instructions:'Did every test pass?'}}});
 assert.equal(data.receipt.probability,0.9927);
 assert.match(data.output,/99.3%/);
});
test('Clef rejects invalid input and unverified access without inference',async()=>{
 for(const [args,expected] of [[[prompt,0,''],401],[[prompt,0,'Bearer bad',false],503],[['/clef missing evidence'],400],[[prompt+'x'.repeat(8000)],400]]){
  const {status,calls}=await run(...args);
  assert.equal(status,expected);
  assert.deepEqual(calls,[]);
 }
});
test('Clef preserves zero, rejects malformed scores and never retries throttles',async()=>{
 assert.match((await run('/clef Is the light on? | off',0)).data.output,/Likely no/);
 for(const score of [null,'1',1.2,429]){
  const {status,calls}=await run(prompt,score);
  assert.equal(status,score===429?429:502);
  assert.equal(calls.length,1);
 }
});
