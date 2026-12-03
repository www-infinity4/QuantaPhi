import test from 'node:test';
import assert from 'node:assert/strict';
import worker,{legacyCartContextFor,historicalCartRecall,chooseTool} from '../workers/bubbles-tools/worker.mjs';
import {readFileSync} from 'node:fs';

test('Bubbles contextualizes historical mongoose.os C13b0 carts without claiming source access',()=>{
 const context=legacyCartContextFor('Look up mongoose.os C13b0 carts and our Python scripts');
 assert.match(context,/cart\*\.py/);
 assert.match(context,/infinity-treasury/);
 assert.match(context,/not readable/);
 assert.match(context,/exclude tokens, research, secrets and big folders/);
 assert.match(context,/Do NOT tell the owner to clone the entire large repo/);
 assert.match(context,/isolated cloud Python\/Linux/);
});
test('Mongoose name collision is explicit and does not confuse ESP32 firmware with carts',()=>{
 const c=legacyCartContextFor('What were the mongoose database and cart scripts used for?');
 assert.match(c,/Cesanta Mongoose OS firmware/);
 assert.match(c,/MongoDB Mongoose/);
 assert.equal(legacyCartContextFor('Explain how a Home Assistant ESP32 relay works'),'');
 assert.equal(legacyCartContextFor('Explain photosynthesis'),'');
});
test('routine requests cannot retrieve owner-only history through this static context',()=>{
 const context=legacyCartContextFor('Can you recover the cardci mean scripts?');
 assert.match(context,/historical description, not a live GitHub read/);
 assert.doesNotMatch(context,/Bearer [A-Za-z0-9]+/);
});
test('Bubbles applies bounded context to primary and retry prompts',()=>{
 const source=readFileSync(new URL('../workers/bubbles-tools/worker.mjs',import.meta.url),'utf8');
 assert.match(source,/legacySourceContext=legacyCartContextFor\(userRequest\)/);
 assert.equal((source.match(/legacySourceContext\?\[\{role:'system'/g)||[]).length,2);
});

test('historical C13b0 carts are answered from bounded project context before semantic search',()=>{
 const q='Bubbles, I mean our old mongoose.os C13b0 cart*.py and cart*.sh scripts, not ESP32 firmware. What can you verify about this library now, and how should you inventory just its carts without cloning the entire repo?';
 assert.equal(chooseTool(q),'oracle.chat');
 assert.equal(historicalCartRecall(q),true);
 assert.equal(historicalCartRecall('Can you find the latest weather?'),false);
 assert.equal(historicalCartRecall('Search the web for historical mongoose carts'),false);
 assert.equal(historicalCartRecall('Our old C13b0 cart scripts: browse the web for updated documentation'),false);
 assert.equal(historicalCartRecall('For our old C13b0 cart scripts, please search for recent documentation on the web'),false);
 assert.equal(historicalCartRecall('Our old C13b0 cart scripts: should I bring a jacket in Albia Iowa today?'),false);
 assert.equal(historicalCartRecall('Please find current documentation for our old mongoose.os cart scripts'),false);
 assert.equal(historicalCartRecall('For our old C13b0 cart scripts, cite current sources'),false);
 assert.equal(historicalCartRecall('For our old C13b0 cart scripts, what are the latest sources?'),false);
 assert.equal(historicalCartRecall('What sources are available today for our old C13b0 cart scripts?'),false);
 assert.equal(historicalCartRecall('Where can I access the source for our old C13b0 cart scripts?'),false);
 assert.equal(historicalCartRecall('Are there any sources today for our old C13b0 cart scripts?'),false);
 assert.equal(historicalCartRecall('Our old C13b0 cart scripts: is it cold in Albia Iowa today?'),false);
 assert.equal(historicalCartRecall('Read https://github.com/www-infinity4/C13b0/blob/main/README.md to compare to our older cart scripts'),false);
 assert.equal(historicalCartRecall('Explain Mongoose ODM for MongoDB'),false);
});
test('historical cart chat uses bounded context without a speculative tool receipt',async()=>{
 for(const question of ['Our old mongoose.os C13b0 cart scripts: what can you verify about this library now?',
  'What do you recall about our old C13b0 cart source?',
  'What do you recall about the sources used by our old C13b0 cart scripts?']){
 const calls=[];
 const env={AI:{run:async(model,options)=>{
  calls.push(options);
  return {response:'The historical description is available, but I cannot verify the private source from this conversation.'};
 }}};
 const request=new Request('https://bubbles-tools.marvaseater.workers.dev/v1/assist',{method:'POST',
  headers:{Origin:'https://quantaphi.org','Content-Type':'application/json'},
  body:JSON.stringify({request:question,mcp:true})});
 const result=await (await worker.fetch(request,env)).json();
 assert.equal(calls.length,1);
 assert.equal(calls[0].tools,undefined);
 assert.ok(calls[0].messages.some(message=>message.content.includes('historical description, not a live GitHub read')));
 assert.equal(result.receipt.tool,'oracle.chat');
 assert.equal(result.receipt.repositoryActionsVerified,false);
 assert.match(result.output,/cannot verify the private source/);
 }
});
test('explicit source requests retain their registered tools',()=>{
 assert.equal(chooseTool('Bubbles, read README.md in GitHub repository www-infinity4/QuantaPhi'),'github.read_file');
 assert.equal(chooseTool('Search the web for historical mongoose carts'),'web.search');
});
test('embedded cart documentation search uses the semantic search receipt',async()=>{
 let selections=0,searches=0;
 const env={AI:{run:async(_model,options)=>{
  if(options.tools){
   selections++;
   return {choices:[{message:{tool_calls:[{function:{name:'web_search',arguments:JSON.stringify({query:'C13b0 cart documentation'})}}]}}]};
  }
  return {response:'The public search found documentation; the old private scripts remain unverified.'};
 }},SEARCH:{fetch:async()=>{
  searches++;
  return Response.json({results:[{title:'Documentation',url:'https://example.com/docs',content:'Public documentation'}]});
 }}};
 const request=new Request('https://bubbles-tools.marvaseater.workers.dev/v1/assist',{method:'POST',
  headers:{Origin:'https://quantaphi.org','Content-Type':'application/json'},
  body:JSON.stringify({request:'For our old C13b0 cart scripts, please search for recent documentation on the web.',mcp:true})});
 const result=await (await worker.fetch(request,env)).json();
 assert.equal(selections,1);
 assert.equal(searches,1);
 assert.equal(result.receipt.tool,'web.search');
 assert.equal(result.receipt.status,'complete');
});
test('requests for current documentation or sources reach semantic search',async()=>{
 for(const question of ['Please find current documentation for our old mongoose.os cart scripts',
  'For our old C13b0 cart scripts, cite current sources',
  'For our old C13b0 cart scripts, what are the latest sources?',
  'What sources are available today for our old C13b0 cart scripts?',
  'Where can I access the source for our old C13b0 cart scripts?',
  'Are there any sources today for our old C13b0 cart scripts?']){
  let selections=0,searches=0;
  const env={AI:{run:async(_model,options)=>{
   if(options.tools){
    selections++;
    return {choices:[{message:{tool_calls:[{function:{name:'web_search',arguments:JSON.stringify({query:'cart documentation'})}}]}}]};
   }
   return {response:'The public search found documentation; the old private scripts remain unverified.'};
  }},SEARCH:{fetch:async()=>{
   searches++;
   return Response.json({results:[{title:'Documentation',url:'https://example.com/docs',content:'Public documentation'}]});
  }}};
  const request=new Request('https://bubbles-tools.marvaseater.workers.dev/v1/assist',{method:'POST',
   headers:{Origin:'https://quantaphi.org','Content-Type':'application/json'},
   body:JSON.stringify({request:question,mcp:true})});
  const result=await (await worker.fetch(request,env)).json();
  assert.equal(selections,1);
  assert.equal(searches,1);
  assert.equal(result.receipt.tool,'web.search');
  assert.equal(result.receipt.status,'complete');
 }
});
test('cart context does not suppress a separate semantic weather request',async()=>{
 const original=globalThis.fetch;
 let selections=0,fetches=0;
 globalThis.fetch=async url=>{
  fetches++;
  return Response.json(String(url).includes('geocoding-api')?
   {results:[{name:'Albia',admin1:'Iowa',country:'United States',latitude:41.0267,longitude:-92.8053}]}:
   {current:{temperature_2m:42,apparent_temperature:37,weather_code:2,wind_speed_10m:11,time:'2026-10-20T15:00'},
    daily:{temperature_2m_max:[49],temperature_2m_min:[36],precipitation_probability_max:[15]},
    timezone:'America/Chicago',timezone_abbreviation:'CDT'});
 };
 try{
  const env={AI:{run:async(_model,options)=>{
   assert.ok(options.tools);
   selections++;
   return {choices:[{message:{tool_calls:[{function:{name:'weather_current',arguments:JSON.stringify({location:'Albia, Iowa'})}}]}}]};
  }}};
  for(const question of ['Our old C13b0 cart scripts: should I bring a jacket in Albia Iowa today?',
   'Our old C13b0 cart scripts: is it cold in Albia Iowa today?']){
   const request=new Request('https://bubbles-tools.marvaseater.workers.dev/v1/assist',{method:'POST',
    headers:{Origin:'https://quantaphi.org','Content-Type':'application/json'},
    body:JSON.stringify({request:question,mcp:true})});
   const result=await (await worker.fetch(request,env)).json();
   assert.equal(result.receipt.tool,'weather.current');
   assert.equal(result.receipt.status,'complete');
  }
  assert.equal(selections,2);
  assert.equal(fetches,4);
 }finally{globalThis.fetch=original}
});
