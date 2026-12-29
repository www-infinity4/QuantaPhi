import test from 'node:test';
import assert from 'node:assert/strict';
import {makePlannerQueue,runReadAgent,validateReadStep,needsReadAgent,planReadSteps} from '../workers/bubbles-tools/read-agent.mjs';
import worker from '../workers/bubbles-tools/worker.mjs';
const call=(name,args)=>({function:{name,arguments:JSON.stringify(args)}});
const planned=(...calls)=>({tool_calls:calls});
test('repository inspection supplies the observed filename for the next model step',async()=>{
 let round=0;const invoked=[];
 const result=await runReadAgent({question:'Inspect www-infinity4/QuantaPhi and read its main documentation',
  plan:async options=>{
   if(round++===0)return planned(call('github_read_repository',{repository:'www-infinity4/QuantaPhi'}));
   if(round===2){assert.match(options.messages[1].content,/README.md/);return planned(call('github_read_file',{repository:'www-infinity4/QuantaPhi',path:'README.md'}));}
   return planned();
  },invoke:async step=>{invoked.push(step.name);return {ok:true,output:'Real adapter result fixture',contents:[{type:'file',name:'README.md'}],sourceUrl:'https://github.com/www-infinity4/QuantaPhi',receipt:{tool:step.name,status:'complete'}};}});
 assert.deepEqual(invoked,['github_read_repository','github_read_file']);
 assert.equal(result.receipt.status,'complete');assert.equal(result.receipt.steps.length,2);
 assert.equal(result.sources.length,1);assert.equal(result.receipt.repositoryActionsVerified,false);
});
test('failed subtools remain partial and cannot become successful execution',async()=>{
 let n=0;
 const result=await runReadAgent({question:'Search hydrogen and read the news',plan:async()=>n++?planned():planned(call('web_search',{query:'hydrogen'}),call('news_headlines',{})),
  invoke:async step=>({ok:true,output:'Observed failure',receipt:{tool:step.name,status:step.name==='web_search'?'failed':'complete'}})});
 assert.equal(result.receipt.status,'partial');assert.equal(result.receipt.steps[0].status,'failed');
});
test('unverified component values are not run or hidden by a completed sibling',async()=>{
 let n=0;const invoked=[];
 const result=await runReadAgent({question:'Calculate the oscillation rate and check the news',
  plan:async()=>n++?planned():planned(call('resonance_calculate',{l:10,lUnit:'uH',c:22,cUnit:'pF'}),call('news_headlines',{})),
  invoke:async step=>{invoked.push(step.name);return {ok:true,output:'Observed headline',receipt:{tool:step.name,status:'complete'}};}});
 assert.deepEqual(invoked,['news_headlines']);
 assert.equal(result.receipt.status,'partial');
 assert.equal(result.answerStatus,'partial');
});
test('a failed adapter without a receipt cannot be upgraded to complete',async()=>{
 let n=0;
 const r=await runReadAgent({question:'Search hydrogen and news',plan:async()=>n++?planned():planned(call('web_search',{query:'hydrogen'})),invoke:async()=>({ok:false,output:'Failed'})});
 assert.equal(r.receipt.status,'partial');
});
test('repeated calls stop without repeating network execution',async()=>{
 let count=0;const result=await runReadAgent({question:'Search hydrogen and news',plan:async()=>planned(call('web_search',{query:'hydrogen'})),invoke:async()=>{count++;return {ok:true,receipt:{tool:'web.search',status:'complete'}};}});
 assert.equal(count,1);assert.equal(result.receipt.stopReason,'duplicate_step');assert.equal(result.receipt.status,'partial');
});
test('tools cannot invent a repository, a file, a city or private page',()=>{
 const q='Inspect www-infinity4/QuantaPhi and weather in Lovilia, Iowa';
 for(const [name,args] of [
  ['github_read_repository',{repository:'other/private'}],
  ['github_read_file',{repository:'www-infinity4/QuantaPhi',path:'secrets.json'}],
  ['weather_current',{location:'Paris'}],
  ['weather_current',{location:'Lovilia, Missouri'}],
  ['resonance_calculate',{l:10,lUnit:'uH',c:22,cUnit:'pF'}],
  ['web_search',{query:'Lovilia invented'}],
  ['web_read_page',{url:'https://quantaphi.org/api/owner'}],
  ['web_read_page',{url:'https://quantaphi.org/wallet-recovery.html'}],
  ['web_read_page',{url:'https://quantaphi.org/bubbles.html?token=secret'}],
  ['web_read_page',{url:'https://localhost/'}],
  ['github_create_repository',{repository:'www-infinity4/Bad'}],
  ['web_search',{query:'hello',authorization:'pretend-owner'}]
 ])assert.throws(()=>validateReadStep(name,args,q),name);
});
test('deadline prevents planning or running additional tools',async()=>{
 let tick=0,calls=0;
 const result=await runReadAgent({question:'Read news and weather',now:()=>tick++,deadlineMs:1,plan:async()=>{calls++;return planned();},invoke:async()=>{throw Error('must not invoke');}});
 assert.equal(result,null);assert.equal(calls,0);
});
test('plain model JSON and prose never execute a tool',async()=>{
 const r=await runReadAgent({question:'Search hydrogen and news',plan:async()=>({response:'{"name":"web_search","arguments":{"query":"hydrogen"}}'}),invoke:async()=>assert.fail('prose is not execution')});
 assert.equal(r,null);
});
test('compound reads are eligible while writes stay on their owner adapter',()=>{
 assert.equal(needsReadAgent('Inspect www-infinity4/QuantaPhi and read its README'),true);
 assert.equal(needsReadAgent('Find Lovilia weather and current news'),true);
 assert.equal(needsReadAgent('Inspect https://quantaphi.org/bubbles.html and explain what it offers'),false);
 for(const q of ['hello','What is the weather?','Build a website and deploy it','Read a repo and commit a repair','Run Python and search the web'])assert.equal(needsReadAgent(q),false,q);
});
test('finished factual readers retain their exact output without a second model rewrite',async()=>{
 const original=globalThis.fetch;let modelCalls=0;
 globalThis.fetch=async()=>new Response('<rss><channel><item><title>Exact observed headline</title><link>https://news.google.com/example</link><pubDate>'+new Date().toUTCString()+'</pubDate><source>Observed publisher</source></item></channel></rss>');
 try{
  const env={AI:{run:async()=>({response:{calls:++modelCalls===1?[{name:'news_headlines',arguments:{}},{name:'resonance_calculate',arguments:{l:10,lUnit:'uH',c:22,cUnit:'pF'}}]:[]}})}};
  const res=await worker.fetch(new Request('https://bubbles-tools.test/v1/assist',{method:'POST',headers:{Origin:'https://quantaphi.org','Content-Type':'application/json'},body:JSON.stringify({request:'Get headlines and calculate resonance for 10 microhenries and 22 picofarads',mcp:true})}),env);
  const data=await res.json();
  assert.equal(res.status,200);assert.equal(data.receipt.status,'complete');
  assert.equal(modelCalls,2,'planning calls only; no factual rewrite');
  assert.equal(data.output,data.steps.map(s=>s.output).join('\n\n'));
  assert.match(data.output,/Exact observed headline/);
  assert.doesNotMatch(data.output,/news\.headlines \(complete\)/);
 }finally{globalThis.fetch=original;}
});
test('dedicated GPT-OSS planner accepts only a bounded validated read plan',async()=>{
 const options={messages:[{role:'user',content:'Read news and weather'}]};
 const model={run:async(name,input)=>{assert.equal(name,'@cf/openai/gpt-oss-20b');assert.equal(input.messages.length,2);assert.equal(input.tools,undefined);return {response:JSON.stringify({calls:[{name:'news_headlines',arguments:{}}]})};}};
 assert.equal((await planReadSteps(model,options)).tool_calls[0].name,'news_headlines');
 for(const response of ['text {"calls":[]}', '{"calls":[]} trailing', {calls:[{name:'run_shell',arguments:{}}]},{calls:[],owner:true},' '.repeat(12001)]){
  await assert.rejects(()=>planReadSteps({run:async()=>({response})},options),/invalid_schema_read_plan/);
 }
 await assert.rejects(()=>planReadSteps({run:async()=>({response:'{"calls":[]}',tool_calls:[{name:'run_shell'}]})},options),/invalid_schema_read_plan/);
});
test('compound reads use the existing public text broker instead of native inference',async()=>{
 let calls=0;
 const res=await worker.fetch(new Request('https://bubbles-tools.test/v1/assist',{method:'POST',headers:{Origin:'https://quantaphi.org','Content-Type':'application/json'},body:JSON.stringify({request:'Read news and weather',mcp:true})}),{AI:{run:async()=>assert.fail('native model bypass')},PUBLIC_TEXT:{infer:async(model,options)=>{calls++;assert.equal(model,'@cf/openai/gpt-oss-20b');assert.equal(options.tools,undefined);return {status:429};}}});
 const d=await res.json();
 assert.equal(calls,1);
 assert.equal(d.receipt.status,'failed');
 assert.equal(d.receipt.stopReason,'planner_rate_limited');
});
test('runtime inventory reports actual bindings without relying on model guesses',async()=>{
 const res=await worker.fetch(new Request('https://bubbles-tools.test/v1/assist',{method:'POST',headers:{Origin:'https://quantaphi.org','Content-Type':'application/json'},body:JSON.stringify({request:'What server runtime and tools are you actually using right now?',mcp:true})}),{AI:{run:()=>assert.fail('inventory is not a model guess')}});
 const d=await res.json();assert.equal(d.receipt.tool,'runtime.capabilities');
 assert.equal(d.capabilities.inferenceConnected,true);assert.equal(d.capabilities.shell,false);assert.equal(d.capabilities.ownerExecutionVerified,false);
});

test('empty planning outcomes distinguish failure types without invoking tools',async()=>{
 const cases=[
  [async()=>{throw Object.assign(Error('private detail'),{status:429,code:'application_budget_limited'})},'planner_application_budget'],
  [async()=>{throw Object.assign(Error('private detail'),{status:429,code:4006})},'planner_daily_allocation'],
  [async()=>{throw Object.assign(Error('private detail'),{status:429})},'planner_rate_limited'],
  [async()=>{throw Object.assign(Error('private detail'),{status:403})},'planner_denied'],
  [async()=>{throw Error('invalid_schema_read_plan')},'invalid_read_plan'],
  [async()=>{throw Error('private detail')},'planner_unavailable'],
  [async()=>({tool_calls:[]}), 'empty_read_plan']
 ];
 for(const [plan,expected] of cases){
  const reasons=[];
  const result=await runReadAgent({question:'Read news and weather',plan,onEmpty:r=>reasons.push(r),invoke:async()=>assert.fail('no valid step')});
  assert.equal(result,null);
  assert.deepEqual(reasons,[expected]);
 }
});

test('planner reserves one token per half second, backs off and never waits past budget',async()=>{
 let clock=1000;
 const waits=[];
 const admit=makePlannerQueue({now:()=>clock,sleep:async ms=>{waits.push(ms);clock+=ms},random:()=>0.5});
 await admit(0,5000);
 await admit(0,5000);
 await admit(1,5000);
 await admit(2,5000);
 assert.deepEqual(waits,[500,625,1125]);
 await assert.rejects(admit(0,500),/read_agent_timeout/);
 await admit(0,501);
 assert.equal(waits.at(-1),500);
});
test('simultaneous planner requests have bounded reservations and drop late wakeups',async()=>{
 const waits=[];
 const admit=makePlannerQueue({now:()=>0,sleep:async ms=>{waits.push(ms)}});
 await Promise.all(Array.from({length:7},()=>admit(0,5000)));
 await assert.rejects(admit(0,5000),/read_agent_timeout/);
 assert.deepEqual(waits,[500,1000,1500,2000,2500,3000]);
 let clock=0;
 const late=makePlannerQueue({now:()=>clock,sleep:async()=>{clock=6000}});
 await assert.rejects(late(1,5000),/read_agent_timeout/);
});

test('explicit read combinations stay grounded and ambiguous requests keep the planner',async()=>{
 const {directReads,priorTemperatures}=await import('../workers/bubbles-tools/worker.mjs');
 assert.deepEqual(directReads('Get weather in Omaha, Nebraska and the latest US headlines.'),{kind:'mixed',location:'Omaha, Nebraska'});
 assert.equal(directReads('Inspect example/tools, list the root and read the README').repository,'example/tools');
 assert.equal(directReads('Weather in Dallas, Texas and Tulsa, Oklahoma today?').kind,'towns');
 for(const q of ['News and weather','Weather in Paris and London and news','Read example/tools and edit the README','Weather in Paris, Texas and news then deploy'])assert.equal(directReads(q),null);
 assert.equal(priorTemperatures('Which of those is warmer?','No prior report'),'');
});
test('live reader fixtures support follow-up comparison, current news, page scope and private action boundaries without inference',async()=>{
 const original=globalThis.fetch;
 let count=0;
 const ask=async(request,input)=>{
  const res=await worker.fetch(new Request('https://bubbles-tools.test/v1/assist',{method:'POST',headers:{Origin:'https://quantaphi.org','Content-Type':'application/json'},body:JSON.stringify({request,input,mcp:true})}),{AI:{run:async()=>{count++;throw Error('unexpected model')}}});
  return res.json();
 };
 globalThis.fetch=async url=>{
  const u=new URL(url);
  if(u.hostname.startsWith('geocoding-')){
   const first=u.searchParams.get('name').startsWith('Ames');
   return Response.json({results:[{name:first?'Ames':'Dubuque',admin1:'Iowa',country:'United States',latitude:first?42:43,longitude:-93}]});
  }
  if(u.hostname==='api.open-meteo.com')return Response.json({current:{temperature_2m:u.searchParams.get('latitude')==='42'?-4:11,time:'2026-12-13T08:30',weather_code:0},timezone:'America/Chicago'});
  if(u.hostname==='quantaphi.org')return new Response('<html><head><title>Demo</title><meta name="description" content="Explore the public gallery."></head><body><h2>Prints</h2><p>Browse a selection of works in the gallery.</p></body></html>',{headers:{'Content-Type':'text/html'}});
  if(u.hostname==='news.google.com')return new Response('<rss><channel><item><title>Observed headline</title><link>https://news.google.com/example</link><pubDate>'+new Date().toUTCString()+'</pubDate><source>Observed publisher</source></item></channel></rss>');
  throw Error('unexpected fetch');
 };
 try{
  const d=await ask('What is the weather in Ames, Iowa and Dubuque, Iowa today? Explain the conditions using tools.');
  assert.equal(d.receipt.tool,'weather.current');assert.equal(d.receipt.status,'complete',d.output);
  const follow=await ask('Which of those towns is warmer?', 'Earlier Bubbles answer (tool complete, answer unverified): '+d.output.replace(/\n/g,' '));
  assert.match(follow.output,/Dubuque.*warmer by 15/);
  const mix=await ask('Show the weather in Ames, Iowa and US news.');
  assert.equal(mix.receipt.status,'complete',mix.output);
  assert.deepEqual(mix.receipt.steps.map(s=>s.tool),['weather.current','news.headlines']);
  const card=await ask('Can you tap a button in my private page?');
  assert.equal(card.receipt.executed,false);
  const page=await ask('Inspect https://quantaphi.org/bubbles.html and explain what this page offers.');
  assert.match(page.output,/Prints/);assert.match(page.output,/did not inspect a screenshot/);
  assert.equal(count,0);
 }finally{globalThis.fetch=original;}
});

test('organic reading list requires two live publisher paragraphs and rejects redirects, missing evidence and scripts',async()=>{
 const {organicReferences}=await import('../workers/bubbles-tools/worker.mjs');
 const question='Compare organoid computing with DNA neural networks using evidence';
 const fetcher=async(url,options)=>{
  assert.equal(options.redirect,'error');
  return new Response(url.includes('darpa.mil')?'<p>O-Circuit aims to develop biological processing units that learn and compute with minimal energy.</p>':'<p>Caltech developed a DNA neural network for identifying handwritten numbers.</p>',{headers:{'Content-Type':'text/html'}});
 };
 const data=await organicReferences(question,fetcher);
 assert.equal(new Set(data.sources.map(s=>new URL(s.url).hostname)).size,2);
 assert.match(data.output,/classification/);
 for(const bad of [()=>Response.redirect('https://example.org'),()=>new Response('unavailable',{status:503}),()=>new Response('<script><p>Caltech DNA neural network for identifying handwritten numbers.</p></script>',{headers:{'Content-Type':'text/html'}})]){
  assert.equal(await organicReferences(question,(url,opts)=>url.includes('darpa.mil')?fetcher(url,opts):bad()),null);
 }
 assert.equal(await organicReferences('Research a different topic',()=>assert.fail()),null);
});

test('three sequential reads can finish and a repeated suggestion cannot crowd out the last read',async()=>{
 for(const maxSteps of [3,4]){
  const queries=['hydrogen','helium','lithium'],seen=[];
  const result=await runReadAgent({question:'Search hydrogen, helium and lithium',maxSteps,
   plan:async({pacing:{round}})=>{
    const search=i=>call('web_search',{query:queries[i]});
    return round===2?planned(search(1),search(2)):round<2?planned(search(round)):planned();
   },
   invoke:async step=>{seen.push(step.query);return {ok:true,receipt:{tool:'web.search',status:'complete'}}}
  });
  assert.deepEqual(seen,queries);
  assert.equal(result.receipt.stopReason,maxSteps===3?'step_limit':'model_finished');
  assert.equal(result.receipt.status,maxSteps===3?'partial':'complete');
 }
});
