import test from 'node:test';
import assert from 'node:assert/strict';
import {freeText} from '../workers/bubbles-tools/free-text.mjs';

const request=(data,headers={})=>new Request('https://example.org/v1/free-text',{
 method:'POST',headers:{'Content-Type':'application/json',...headers},body:JSON.stringify(data)
});
test('free route sends one question with no credentials and reports the actual model',async()=>{
 let calls=0;
 const result=await freeText(request({prompt:' Test '}),async(url,options)=>{
  calls++;
  assert.equal(url,'https://blockrun.ai/api/v1/chat/completions');
  assert.equal(options.redirect,'error');
  assert.equal(options.credentials,'omit');
  assert.deepEqual(options.headers,{'Content-Type':'application/json'});
  assert.deepEqual(JSON.parse(options.body),{model:'nvidia/nemotron-3.5-bolt',max_tokens:768,messages:[{role:'user',content:'Test'}]});
  return Response.json({model:'another-free-model',choices:[{finish_reason:'stop',message:{content:'ok'}}]});
 });
 assert.equal(calls,1);
 assert.deepEqual(result,{status:200,body:{ok:true,answer:'ok',model:'another-free-model'}});
});
test('rejects credentials, attachments and oversized prompts before sending',async()=>{
 let calls=0;
 for(const req of [request({prompt:'ok'},{Authorization:'Bearer test'}),request({prompt:'ok'},{Cookie:'session=test'}),
  request({prompt:'ok',image:'data'}),request({prompt:'ok',walletToken:'test'}),request({prompt:' '}),
  request({prompt:'a'.repeat(2501)}),request({prompt:'a'.repeat(17000)})]){
  const result=await freeText(req,async()=>{calls++});
  assert.equal(result.body.ok,false);
 }
 assert.equal(calls,0);
});
test('no paid retry, tool execution or partial response',async()=>{
 for(const [reply,status] of [[new Response('',{status:429}),429],[new Response('',{status:402}),503],
  [Response.json({choices:[{finish_reason:'length',message:{content:'partial'}}]}),502],
  [Response.json({choices:[{finish_reason:'stop',message:{content:'act',tool_calls:[{}]}}]}),502],
  [Response.json({}),502]]){
  let calls=0;
  const result=await freeText(request({prompt:'test'}),async()=>{calls++;return reply});
  assert.equal(calls,1);
  assert.equal(result.status,status);
  assert.equal(result.body.ok,false);
 }
});
