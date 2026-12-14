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

test('anonymous chat reaches only the public reader, with bounded context and no bearer',async()=>{
 const input='First sentence. '+'a'.repeat(34000)+' Last question.';
 const messages=[{role:'system',content:'Answer briefly.'},{role:'user',content:input}];
 const env=make();
 let calls=0;
 env.PUBLIC_TEXT={async infer(model,options){
  calls++;
  assert.equal(model,'@cf/openai/gpt-oss-20b');
  assert.equal(options.messages[0].content,'Answer briefly.');
  assert.ok(options.messages[1].content.startsWith('First sentence.'));
  assert.ok(options.messages[1].content.endsWith('Last question.'));
  assert.ok(options.messages.reduce((n,m)=>n+m.content.length,0)<=32000);
  assert.doesNotMatch(JSON.stringify(options),/test-provider-secret/);
  return {status:200,result:{response:'Public answer'}};
 }};
 const guest=await selectOwnerInference(req(),env);
 const result=await guest.AI.run('@cf/openai/gpt-oss-20b',{messages,max_tokens:650});
 assert.equal(result.response,'Public answer');
 assert.equal(messages[1].content,input);
 assert.equal((await guest.AI.run('@cf/openai/whisper-large-v3-turbo',{})).response,'original');
 assert.equal((await guest.AI.run('@cf/openai/gpt-oss-20b',{tools:[]})).response,'original');
 const denied=await selectOwnerInference(req('bad authorization'),env);
 await assert.rejects(denied.AI.run('@cf/openai/gpt-oss-20b',{messages}),/owner_inference_unavailable/);
 assert.equal(calls,1);
});

test('a public reader throttle stops chat before a second model or owner request',async()=>{
 const worker=(await import('../workers/bubbles-tools/worker.mjs')).default;
 let calls=0;
 const env={AI:original,PUBLIC_TEXT:{async infer(){calls++;return {status:429}}}};
 const response=await worker.fetch(new Request('https://tools/v1/assist',{
  method:'POST',headers:{Origin:'https://quantaphi.org','Content-Type':'application/json'},
  body:JSON.stringify({request:'What is 37 plus 15?'})
 }),env);
 assert.equal(response.status,429);
 assert.equal((await response.json()).error,'ai_rate_limited');
 assert.equal(calls,1);
});

test('verified commit details survive a public model outage without spending an inference call',async t=>{
 const worker=(await import('../workers/bubbles-tools/worker.mjs')).default;
 const sha='a'.repeat(40);
 const repository='org/project';
 const endpoint='https://api.github.com/repos/'+repository+'/commits/'+sha;
 const read=t.mock.method(globalThis,'fetch',async url=>{
  assert.equal(String(url),endpoint);
  return Response.json({sha,commit:{message:'Repair the reader'},files:[{filename:'reader.js',status:'modified'}]});
 });
 let attempts=0;
 const env={AI:original,PUBLIC_TEXT:{async infer(){attempts++;return {status:429}}}};
 const reply=await worker.fetch(new Request('https://tools/v1/assist',{
  method:'POST',headers:{Origin:'https://quantaphi.org','Content-Type':'application/json'},
  body:JSON.stringify({request:'Show GitHub commit '+sha+' in org/project',repository,commitSha:sha})
 }),env);
 const data=await reply.json();
 assert.equal(reply.status,200);
 assert.equal(read.mock.callCount(),1);
 assert.equal(data.receipt.tool,'github.read_commit');
 assert.equal(data.receipt.sourceReadVerified,true);
 assert.equal(data.receipt.repositoryActionsVerified,false);
 assert.equal(data.receipt.walletCredited,false);
 assert.equal(data.commitSha,sha);
 assert.match(data.output,/Repair the reader/);
 assert.match(data.output,/reader\.js/);
 assert.equal(attempts,0);
});

test('public application budget is distinct from provider throttle; cooldown survives',async()=>{
 const worker=(await import('../workers/bubbles-tools/worker.mjs')).default;
 for(const scenario of [
  {reply:{status:429,reason:'application_budget_limited',retryAfter:'37'},reason:'application_budget_limited',retry:'37'},
  {reply:{status:429,retryAfter:'17'},reason:'provider_rate_limited',retry:'17'},
  {reply:{status:429,reason:'unrecognized',retryAfter:'invalid'},reason:'provider_rate_limited',retry:null}
 ]){
  let calls=0;
  const env={AI:{run:async()=>{throw Error('unexpected native fallback')}},PUBLIC_TEXT:{async infer(){calls++;return scenario.reply}}};
  const response=await worker.fetch(new Request('https://tools/v1/assist',{
   method:'POST',headers:{Origin:'https://quantaphi.org','Content-Type':'application/json'},
   body:JSON.stringify({request:'What is 37 plus 15?'})
  }),env);
  const body=await response.json();
  assert.equal(response.status,429);
  assert.equal(body.error,'ai_rate_limited');
  assert.equal(body.receipt.reason,scenario.reason);
  assert.equal(response.headers.get('Retry-After'),scenario.retry);
  assert.equal(body.retryAfterSeconds,scenario.retry===null?undefined:Number(scenario.retry));
  assert.equal(calls,1);
 }
});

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
