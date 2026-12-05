import {test} from 'node:test';
import assert from 'node:assert/strict';
import {selectOwnerInference} from '../workers/bubbles-tools/owner-inference.mjs';
const req=(auth='')=>new Request('https://example.com/v1/assist',{method:'POST',headers:{Origin:'https://quantaphi.org',Authorization:auth}});
const original={run:async()=>({response:'original'})};
const secret='test-provider-secret';
const make=(status=204)=>({AI:original,WATSON_OWNER_AI_TOKEN:secret,BRAIN:{fetch:async r=>{assert.equal(new URL(r.url).pathname,'/owner/inference-check');assert.equal(r.headers.get('Authorization'),'Bearer owner-test');return new Response(null,{status});}}});
test('guest and rejected owner never access Watson inference',async()=>{
 const e=make(); assert.equal(await selectOwnerInference(req(),e),e);
 const denied=make(404); await assert.rejects(
  (await selectOwnerInference(req('Bearer owner-test'),denied))
   .AI.run('@cf/openai/gpt-oss-20b',{}),
  /owner_inference_unavailable/
 );
});
test('verified owner uses Watson for GPT chat; owner bearer is never sent to provider',async()=>{
 const e=make();const selected=await selectOwnerInference(req('Bearer owner-test'),e,async(url,opts)=>{
  assert.match(url,/392a60022046dd9f6d11b1d4b511a2ad\/ai\/run\/@cf\/openai\/gpt-oss-20b$/);
  assert.equal(opts.headers.Authorization,'Bearer '+secret);assert.doesNotMatch(opts.body,/owner-test|test-provider-secret/);
  return Response.json({success:true,result:{response:'READY'}});
 });
 assert.equal((await selected.AI.run('@cf/openai/gpt-oss-20b',{messages:[{role:'user',content:'hello'}]})).response,'READY');
 assert.equal((await selected.AI.run('@cf/openai/whisper-large-v3-turbo',{})).response,'original');
 assert.equal(e.AI,original);
});
test('provider quota is not silently retried on the original account',async()=>{
 const selected=await selectOwnerInference(req('Bearer owner-test'),make(),async()=>Response.json({success:false,errors:[{code:4006}]},{status:429}));
 await assert.rejects(selected.AI.run('@cf/openai/gpt-oss-20b',{}),e=>e.code===4006);
});
test('unavailable owner verifier fails closed for Watson',async()=>{
 const e=make();e.BRAIN.fetch=async()=>{throw Error('offline')};
 await assert.rejects(
  (await selectOwnerInference(req('Bearer owner-test'),e))
   .AI.run('@cf/openai/gpt-oss-20b',{}),
  /owner_inference_unavailable/
 );
});

function legacyEnv(first,status,body){
 return {
  AI:original,
  WATSON_OWNER_AI_TOKEN:secret,
  BRAIN:{fetch:async r=>{
   assert.equal(r.headers.get('Authorization'),
    'Bearer owner-test');
   if(new URL(r.url).pathname==='/owner/inference-check')
    return new Response(null,{status:first});
   assert.equal(new URL(r.url).pathname,
    '/work/autopilot/status');
   assert.equal(r.method,'GET');
   return Response.json(body,{status});
  }}
 };
}

const legacyProof={
 ok:true,
 source:'cloudflare-durable-object',
 notAnApproval:true
};

test('legacy Brain accepts verified owner',async()=>{
 const e=legacyEnv(404,200,legacyProof);
 const selected=await selectOwnerInference(
  req('Bearer owner-test'),e,
  async()=>Response.json({
   success:true,result:{response:'READY'}
  })
 );
 assert.notEqual(selected,e);
 assert.equal((await selected.AI.run(
  '@cf/openai/gpt-oss-20b',{}
 )).response,'READY');
});

test('legacy Brain rejects invalid owner proof',async()=>{
 for(const e of [
  legacyEnv(404,404,legacyProof),
  legacyEnv(404,200,{ok:true}),
  legacyEnv(503,200,legacyProof)
 ]){
  await assert.rejects(
   (await selectOwnerInference(req('Bearer owner-test'),e))
    .AI.run('@cf/openai/gpt-oss-20b',{}),
   /owner_inference_unavailable/
  );
 }
});

test('owner intent uses isolated Watson inference',async()=>{
 const request=new Request(
  'https://example.com/v1/intent',
  {method:'POST',headers:{
   Origin:'https://quantaphi.org',
   Authorization:'Bearer owner-test'
  }}
 );
 const selected=await selectOwnerInference(
  request,make(),
  async()=>Response.json({
   success:true,result:{response:'READY'}
  })
 );
 assert.equal((await selected.AI.run(
  '@cf/openai/gpt-oss-120b',{}
 )).response,'READY');
});

test('owner verification outage never uses shared inference',async()=>{
 const e=make();
 e.BRAIN.fetch=async()=>{throw Error('offline')};
 const selected=await selectOwnerInference(
  req('Bearer owner-test'),e
 );
 await assert.rejects(
  selected.AI.run('@cf/openai/gpt-oss-20b',{}),
  /owner_inference_unavailable/
 );
});

test('missing Watson credential never uses shared inference',async()=>{
 const e=make();
 delete e.WATSON_OWNER_AI_TOKEN;
 const selected=await selectOwnerInference(
  req('Bearer owner-test'),e
 );
 await assert.rejects(
  selected.AI.run('@cf/openai/gpt-oss-20b',{}),
  /owner_inference_unavailable/
 );
});

test('owner provider HTTP 429 preserves backpressure even without JSON',async()=>{
 let calls=0;
 const selected=await selectOwnerInference(req('Bearer owner-test'),make(),async()=>{
  calls++;
  return new Response('upstream busy',{status:429,headers:{'Retry-After':'37'}});
 });
 await assert.rejects(selected.AI.run('@cf/openai/gpt-oss-20b',{}),error=>
  error.status===429&&error.code==='provider_rate_limited'&&error.retryAfter==='37');
 assert.equal(calls,1);
});

test('owner daily allocation remains distinct from temporary throttling',async()=>{
 const selected=await selectOwnerInference(req('Bearer owner-test'),make(),async()=>
  Response.json({success:false,errors:[{code:1000},{code:4006}]},{status:429}));
 await assert.rejects(selected.AI.run('@cf/openai/gpt-oss-120b',{}),error=>
  error.status===429&&error.code===4006);
});
