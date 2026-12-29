import {test} from 'node:test';
import assert from 'node:assert/strict';
import worker from '../workers/bubbles-tools/worker.mjs';
import {parseMcpFunctionCall} from '../workers/bubbles-tools/mcp.mjs';
import {compileSemanticReadPlan} from '../workers/bubbles-tools/semantic-read-plan.mjs';
import {forecastDate} from '../workers/bubbles-tools/search.mjs';

const call=(name,args)=>({choices:[{message:{tool_calls:[{type:'function',function:{
 name,arguments:JSON.stringify(args)
}}]}}]});

const assist=async(request,run,extra={})=>{
 const response=await worker.fetch(new Request('https://tools/v1/assist',{
  method:'POST',headers:{Origin:'https://quantaphi.org','Content-Type':'application/json'},
  body:JSON.stringify({request,...extra})
 }),{AI:{run}});
 assert.equal(response.status,200);
 return response.json();
};

test('same semantic goal across differently worded requests executes the same read-only tool and keeps its receipt',async()=>{
 const paraphrases=[
  'If I have 10 microhenries of inductance with 22 picofarads, what natural frequency should I expect?',
  'With a 10 uH coil and 22 pF capacitor, find the oscillation rate.',
  'My setup uses 10 microhenry and 22 picofarad; how fast does it oscillate?',
  'Could you work out the frequency for 22 picofarads coupled to 10 microhenries?'
 ];
 const outcomes=[];
 for(const request of paraphrases){
  let modelCalls=0;
  const result=await assist(request,async(model,options)=>{
   modelCalls++;
   assert.equal(model,'@cf/openai/gpt-oss-20b');
   assert.equal(options.tool_choice,'auto');
   assert.ok(options.tools.some(t=>t.function.name==='resonance_calculate'));
   assert.ok(options.tools.every(t=>!/(?:github|browser|write|deploy)/i.test(t.function.name)));
   return call('resonance_calculate',{l:10,lUnit:'uH',c:22,cUnit:'pF'});
  });
  assert.equal(modelCalls,1,'no second model is needed to explain the deterministic evidence');
  assert.equal(result.receipt.tool,'resonance.calculate');
  assert.equal(result.receipt.status,'complete');
  assert.equal(result.receipt.repositoryActionsVerified,false);
  assert.equal(result.receipt.minted,false);
  assert.equal(result.semantic.state,'finished');
  assert.equal(result.semantic.goal,'resonance_calculate');
  assert.match(result.output,/Ideal LC resonance:/);
  assert.match(result.output,/MHz/);
  assert.ok(result.receipt.id);
  assert.equal(result.result.model,'ideal-resonance-v1');
  outcomes.push(result);
 }
 const frequencies=outcomes.map(x=>x.result.engineering.frequencyHz);
 assert.ok(frequencies.every(x=>x===frequencies[0]));
 assert.equal(new Set(outcomes.map(x=>x.receipt.id)).size,paraphrases.length,
  'a real invocation produces its own receipt');
});

test('structured output function calls use the same grounded execution path',async()=>{
 const result=await assist('With 10 uH and 22 pF, calculate the frequency.',async()=>({
  output:[{type:'function_call',name:'resonance_calculate',arguments:JSON.stringify({l:10,lUnit:'uH',c:22,cUnit:'pF'})}]
 }));
 assert.equal(result.semantic.state,'finished');
 assert.equal(result.receipt.tool,'resonance.calculate');
});

test('MCP selector cannot invent LC values and non-keyword paraphrases still reach semantic chat',async()=>{
 const invalid=await assist('Could you work out the oscillation rate?',async()=>call('resonance_calculate',{l:10,lUnit:'uH',c:22,cUnit:'pF'}),{mcp:true});
 assert.equal(invalid.semantic.state,'waiting');
 assert.equal(invalid.semantic.reason,'resonance_values_not_grounded');
 assert.equal(invalid.receipt.status,'needs_input');
 const valid=await assist('With 10 uH and 22 pF, calculate the frequency.',async()=>call('resonance_calculate',{l:10,lUnit:'uH',c:22,cUnit:'pF'}),{mcp:true});
 assert.equal(valid.semantic.state,'finished');
 assert.equal(valid.receipt.tool,'resonance.calculate');
 const prefixed=await assist('Hey Bubbles, could you work out the frequency for 22 pF coupled to 10 uH?',async()=>call('resonance_calculate',{l:10,lUnit:'uH',c:22,cUnit:'pF'}),{mcp:true});
 assert.equal(prefixed.semantic.state,'finished');
});

test('source review and explicit search prohibitions never offer semantic tools',async()=>{
 for(const request of ['Review this source:\nconst privateWord = "confidential";','Review this source for issues.\nSource:\nconst privateWord = "confidential";','Please review the following source code for bugs:\nconst privateWord = "confidential";','Could you review this code for bugs?\n```js\nconst privateWord = "confidential";\n```','Do not search for confidential information.','Please do not look confidentialCode123 up online.']){
  let calls=0;
  const result=await assist(request,async(_model,options)=>{
   calls++;
   assert.equal(options.tools,undefined);
   return {response:'No search was performed.'};
  },{mcp:true});
  assert.ok(calls<=1);
  assert.notEqual(result.receipt.tool,'web.search');
 }
});

test('semantic search excerpts do not claim a requested explanation is finished',async()=>{
 const previous=globalThis.fetch;
 globalThis.fetch=async()=>Response.json({results:[{title:'Cats',url:'https://example.org/cats',content:'A source excerpt.',engine:'web'}]});
 try{
  const result=await assist('What causes rain?',async()=>call('web_search',{query:'rain'}));
  assert.equal(result.receipt.status,'complete');
  assert.equal(result.semantic.state,'partial');
  assert.equal(result.answerStatus,'partial');
  assert.match(result.output,/answer beyond the excerpts remains unverified/);
 }finally{globalThis.fetch=previous}
});

test('weather fallback cannot execute search or accept an invented state',async()=>{
 const previous=globalThis.fetch;let network=0;
 globalThis.fetch=async()=>{network++;throw Error('must not fetch')};
 try{
  const fallback=await assist('What is the weather? Do not search confidentialCode123',async()=>call('web_search',{query:'confidentialCode123'}),{mcp:true});
  assert.equal(fallback.receipt.status,'needs_input');
  const state=await assist('Is it chilly in Springfield?',async()=>call('weather_current',{location:'Springfield, Missouri'}),{mcp:true});
  assert.equal(state.receipt.status,'needs_input');
  const saved=await assist('Should I take a jacket in Springfield?',async()=>call('weather_current',{location:'Albia, Iowa'}),{mcp:true,location:'Albia, Iowa'});
  assert.equal(saved.receipt.status,'needs_input');
  assert.equal(network,0);
 }finally{globalThis.fetch=previous}
});

test('semantic weather preserves tomorrow rather than reporting current conditions',async()=>{
 const previous=globalThis.fetch;
 globalThis.fetch=async url=>Response.json(String(url).includes('geocoding-api')?
  {results:[{name:'Springfield',admin1:'Iowa',country:'United States',latitude:42,longitude:-93}]}:
  {current:{temperature_2m:40,time:'2026-01-01T10:00'},timezone:'America/Chicago',
   daily:{time:[forecastDate('today','America/Chicago'),forecastDate('tomorrow','America/Chicago')],
    temperature_2m_max:[50,70],temperature_2m_min:[30,60]}});
 try{
  for(const mcp of [false,true]){
   const result=await assist('For Springfield, do I need a coat tomorrow?',async()=>call('weather_current',{location:'Springfield'}),{mcp});
   assert.equal(result.receipt.status,'complete');
   assert.match(result.output,/tomorrow.*high of 70 and low of 60/i);
  }
 }finally{globalThis.fetch=previous}
});

test('ambiguous subjects and ungrounded model parameters never execute tools',async()=>{
 const ambiguous=[
  ['What frequency is it?',call('resonance_calculate',{l:10,lUnit:'uH',c:22,cUnit:'pF'}),'resonance_values_not_grounded'],
  ['Find the frequency with 10 microhenries.',call('resonance_calculate',{l:10,lUnit:'uH',c:22,cUnit:'pF'}),'resonance_values_not_grounded'],
  ['For 10 microhenries and 22 picofarads, calculate it.',call('resonance_calculate',{l:20,lUnit:'uH',c:22,cUnit:'pF'}),'resonance_parameters_mismatch'],
  ['Is it chilly over there?',call('weather_current',{location:'Omaha, Nebraska'}),'weather_location_not_grounded'],
  ['Find that thing for me.',call('web_search',{query:'Omaha restaurants'}),'search_subject_not_grounded'],
  ['Delete my repository.',call('github.delete_repository',{repo:'QuantaPhi'}),'unresolved_or_invalid_tool_request']
 ];
 for(const [question,decision,reason] of ambiguous){
  let invocations=0;
  const result=await assist(question,async()=>{
   invocations++;
   return decision;
  });
  assert.equal(invocations,1);
  assert.equal(result.semantic.state,'waiting',question);
  assert.equal(result.semantic.reason,reason,question);
  assert.equal(result.receipt.status,'needs_input');
  assert.equal(result.receipt.repositoryActionsVerified,false);
  assert.equal(result.result,undefined,'no calculator/search/weather action ran');
  assert.doesNotMatch(result.output,/Ideal LC resonance:|Current weather for|Live results from/);
 }
});

test('model tools remain an exact read-only allowlist; fake prose and write actions are inert',()=>{
 assert.equal(parseMcpFunctionCall({response:'{"name":"weather_current","arguments":{"location":"Ottumwa"}}'}),null);
 assert.equal(parseMcpFunctionCall(call('github.create_repository',{name:'anything'})),null);
 assert.equal(parseMcpFunctionCall(call('web_search',{query:'test',url:'https://example.com'})),null);
 assert.equal(parseMcpFunctionCall({choices:[{message:{tool_calls:[
  {function:{name:'news_headlines',arguments:'{}'}},
  {function:{name:'news_headlines',arguments:'{}'}}
 ]}}]}),null);
 assert.deepEqual(parseMcpFunctionCall(call('weather_current',{location:'Albia, Iowa'})),
  {name:'weather_current',location:'Albia, Iowa'});
});

test('semantic plans reject missing units, mismatched units and partially invented subjects',()=>{
 const cases=[
  ['Calculate 10 and 22 picofarads.',call('resonance_calculate',{l:10,lUnit:'uH',c:22,cUnit:'pF'}),'resonance_values_not_grounded'],
  ['Calculate 10 microhenries and 22 picofarads.',call('resonance_calculate',{l:10,lUnit:'mH',c:22,cUnit:'pF'}),'resonance_parameters_mismatch'],
  ['Calculate 0.0000000001 H and 22 pF.',call('resonance_calculate',{l:0.0000000002,lUnit:'H',c:22,cUnit:'pF'}),'resonance_parameters_mismatch'],
  ['Calculate 10 uH or 20 uH with 22 pF.',call('resonance_calculate',{l:10,lUnit:'uH',c:22,cUnit:'pF'}),'resonance_values_not_grounded'],
  ['Calculate -10 uH with 22 pF.',call('resonance_calculate',{l:10,lUnit:'uH',c:22,cUnit:'pF'}),'resonance_values_not_grounded'],
  ['Is it chilly in Albia?',call('weather_current',{location:'Albia, Iowa'}),'weather_location_not_grounded'],
  ['Find information about cats.',call('web_search',{query:'cats Omaha'}),'search_subject_not_grounded'],
  ['Find information about cats.',call('web_search',{query:'cats NY'}),'search_subject_not_grounded'],
  ["Don't search for cats.",call('web_search',{query:'cats'}),'search_not_requested'],
  ['Compare a digital memory benchmark.',call('organic_memory_benchmark',{trials:999}),'unresolved_or_invalid_tool_request'],
  ['Find cats.',call('web_search',{query:'cats',url:'https://example.com'}),'unresolved_or_invalid_tool_request']
 ];
 for(const [question,decision,reason] of cases){
  const plan=compileSemanticReadPlan(question,decision);
  assert.equal(plan.status,'needs_input',question);
  assert.equal(plan.reason,reason,question);
  assert.equal(plan.action,null);
 }
 assert.equal(compileSemanticReadPlan('Find cats in Omaha.',call('web_search',{query:'cats Omaha'})).status,'ready');
});

test('ordinary conversation keeps the fast one-model-turn path',async()=>{
 let count=0;
 const r=await worker.fetch(new Request('https://tools/v1/assist',{
  method:'POST',headers:{Origin:'https://quantaphi.org'},
  body:JSON.stringify({request:'Tell me a friendly greeting'})
 }),{AI:{run:async()=>{count++;return {response:'Hello!'}}}});
 assert.equal(r.status,200);
 assert.equal(count,1);
 assert.equal((await r.json()).output,'Hello!');
});
