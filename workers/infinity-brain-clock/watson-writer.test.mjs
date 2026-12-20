import test from 'node:test';
import assert from 'node:assert/strict';
import {runWriterInference} from './watson-writer.mjs';

const model='@cf/openai/gpt-oss-20b';

test('configured Watson inference',async()=>{
 const env={
  WATSON_WRITER_PROVIDER:'watson',
  WATSON_OWNER_AI_TOKEN:'test-only',
  WRITER_AI:{
   run(){throw Error('unexpected shared AI')}
  }
 };

 const result=await runWriterInference(
  env,model,{messages:[]},
  async(url,request)=>{
   assert.match(url,/392a60022046dd9f6d11b1d4b511a2ad/);
   assert.equal(request.redirect,'error');
   return Response.json({
    success:true,
    result:{response:'READY'}
   });
  }
 );

 assert.equal(result.response,'READY');
});

test('missing token fails closed',async()=>{
 await assert.rejects(
  runWriterInference({
   WATSON_WRITER_PROVIDER:'watson',
   WRITER_AI:{
    run(){throw Error('unexpected fallback')}
   }
  },model,{}),
  /watson_writer_unavailable/
 );
});

test('429 does not fall back',async()=>{
 let calls=0;

 await assert.rejects(
  runWriterInference({
   WATSON_WRITER_PROVIDER:'watson',
   WATSON_OWNER_AI_TOKEN:'test-only',
   WRITER_AI:{
    run(){throw Error('unexpected fallback')}
   }
  },model,{},async()=>{
   calls++;
   return Response.json(
    {success:false},
    {status:429}
   );
  }),
  /watson_writer_rate_limited/
 );

 assert.equal(calls,1);
});

test('existing provider preserved by default',async()=>{
 const result=await runWriterInference({
  WRITER_AI:{
   async run(){return 'original'}
  }
 },model,{});

 assert.equal(result,'original');
});

test('unsupported Watson model rejected',async()=>{
 await assert.rejects(
  runWriterInference({
   WATSON_WRITER_PROVIDER:'watson',
   WATSON_OWNER_AI_TOKEN:'test-only'
  },'unsupported',{}),
  /watson_writer_model_unsupported/
 );
});

test('Watson permits longer inference',async(t)=>{
 let timeout=0;

 t.mock.method(AbortSignal,'timeout',ms=>{
  timeout=ms;
  return new AbortController().signal;
 });

 await runWriterInference({
  WATSON_WRITER_PROVIDER:'watson',
  WATSON_OWNER_AI_TOKEN:'test-only'
 },model,{},async()=>{
  return Response.json({
   success:true,
   result:{response:'READY'}
  });
 });

 assert.equal(timeout,90000);
});

test('daily allocation enters existing recovery',async()=>{
 await assert.rejects(
  runWriterInference({
   WATSON_WRITER_PROVIDER:'watson',
   WATSON_OWNER_AI_TOKEN:'test-only'
  },model,{},async()=>{
   return Response.json({
    success:false,
    errors:[{
     code:4006,
     message:'Daily free allocation of neurons exceeded'
    }]
   },{status:429});
  }),
  /provider_quota_exhausted/
 );
});
