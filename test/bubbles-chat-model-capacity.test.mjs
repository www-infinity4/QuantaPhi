import test from 'node:test';
import assert from 'node:assert/strict';
import worker from '../workers/bubbles-tools/worker.mjs';

const request = text => new Request('https://tools/v1/assist', {
  method: 'POST',
  headers: {'Origin':'https://quantaphi.org','Content-Type':'application/json'},
  body: JSON.stringify({request:text})
});

test('ordinary Bubbles chat chooses the lighter free Workers AI model', async () => {
  const calls=[];
  const res=await worker.fetch(request('Hello Bubbles'),{
    AI:{run:async (model,options)=>{calls.push(model);return {response:'Hello, what would you like to discuss?'};}}
  });
  const body=await res.json();
  assert.equal(res.status,200);
  assert.deepEqual(calls,['@cf/openai/gpt-oss-20b']);
  assert.equal(body.model,'@cf/openai/gpt-oss-20b');
  assert.equal(body.receipt.status,'complete');
});

test('complex Owner Brain work retains stronger reasoning model', async () => {
  const calls=[];
  const res=await worker.fetch(request('Explain the architecture of my robot brain repository deployment'),{
    AI:{run:async model=>{calls.push(model);return {response:'The deployment requires an authenticated runner, exact-head tests and independently verified production release.'};}}
  });
  const body=await res.json();
  assert.equal(res.status,200);
  assert.deepEqual(calls,['@cf/openai/gpt-oss-120b']);
  assert.equal(body.model,'@cf/openai/gpt-oss-120b');
});

test('a small-model transient failure does not silently spend a third retry on that same model', async () => {
  const calls=[];
  const res=await worker.fetch(request('How are you, Bubbles?'),{
    AI:{run:async model=>{calls.push(model);throw Error('temporary_inference_error');}}
  });
  assert.equal(res.status,502);
  assert.deepEqual(calls,['@cf/openai/gpt-oss-20b','@cf/openai/gpt-oss-20b']);
});

test('model HTTP 429 stops after one attempt and returns a bounded retry delay',async()=>{
 const calls=[];
 const res=await worker.fetch(request('Hello Bubbles'),{
  AI:{run:async model=>{
   calls.push(model);
   throw Object.assign(Error('provider busy'),{status:429,retryAfter:'37'});
  }}
 });
 const body=await res.json();
 assert.equal(res.status,429);
 assert.equal(body.error,'ai_rate_limited');
 assert.equal(body.retryAfterSeconds,37);
 assert.equal(res.headers.get('Retry-After'),'37');
 assert.equal(body.receipt.status,'failed');
 assert.equal(calls.length,1);
});

test('verified owner HTTP 429 never retries or falls back to the shared account',async t=>{
 let providerCalls=0,sharedCalls=0;
 t.mock.method(globalThis,'fetch',async (url,options)=>{
  providerCalls++;
  assert.match(String(url),/392a60022046dd9f6d11b1d4b511a2ad\/ai\/run\/@cf\/openai\/gpt-oss-20b$/);
  assert.equal(options.headers.Authorization,'Bearer synthetic-provider-secret');
  return new Response('busy',{status:429,headers:{'Retry-After':'19'}});
 });
 const r=request('Hello Bubbles');
 r.headers.set('Authorization','Bearer synthetic-owner-session');
 const res=await worker.fetch(r,{
  WATSON_OWNER_AI_TOKEN:'synthetic-provider-secret',
  BRAIN:{fetch:async r=>{
   assert.equal(new URL(r.url).pathname,'/owner/inference-check');
   assert.equal(r.headers.get('Authorization'),'Bearer synthetic-owner-session');
   return new Response(null,{status:204});
  }},
  AI:{run:async()=>{sharedCalls++;return {response:'shared'};}}
 });
 const body=await res.json();
 assert.equal(res.status,429);
 assert.equal(body.error,'ai_rate_limited');
 assert.equal(body.retryAfterSeconds,19);
 assert.equal(providerCalls,1);
 assert.equal(sharedCalls,0);
 assert.doesNotMatch(JSON.stringify(body),/synthetic-owner-session|synthetic-provider-secret/);
});

test('provider daily quota never retries and keeps the existing daily-limit response',async()=>{
 let calls=0;
 const res=await worker.fetch(request('Hello Bubbles'),{
  AI:{run:async()=>{calls++;throw Object.assign(Error('quota'),{code:4006,status:429});}}
 });
 assert.equal(res.status,429);
 assert.equal((await res.json()).error,'ai_daily_limit');
 assert.equal(calls,1);
});

test('invalid provider retry hints are omitted from the public response',async()=>{
 const res=await worker.fetch(request('Hello Bubbles'),{
  AI:{run:async()=>{throw Object.assign(Error('busy'),{status:429,retryAfter:'synthetic-secret'});}}
 });
 const body=await res.json();
 assert.equal(res.status,429);
 assert.equal(res.headers.get('Retry-After'),null);
 assert.equal(body.retryAfterSeconds,undefined);
 assert.doesNotMatch(JSON.stringify(body),/synthetic-secret/);
});

test('complex model throttle cannot start the lighter-model fallback',async()=>{
 const calls=[];
 const res=await worker.fetch(request('Explain the architecture of my robot brain repository deployment'),{
  AI:{run:async model=>{calls.push(model);throw Object.assign(Error('rate limited'),{status:429});}}
 });
 assert.equal(res.status,429);
 assert.deepEqual(calls,['@cf/openai/gpt-oss-120b']);
});

test('provider HTTP-date retry hint is converted to seconds without exposing raw text',async t=>{
 const now=Date.parse('2026-12-05T12:00:00Z');
 t.mock.method(Date,'now',()=>now);
 const res=await worker.fetch(request('Hello Bubbles'),{
  AI:{run:async()=>{throw Object.assign(Error('busy'),{
   status:429,retryAfter:new Date(now+45000).toUTCString()
  });}}
 });
 assert.equal(res.status,429);
 assert.equal(res.headers.get('Retry-After'),'45');
 assert.equal((await res.json()).retryAfterSeconds,45);
});
