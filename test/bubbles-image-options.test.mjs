import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import worker,{analyzePhoto} from '../workers/bubbles-tools/worker.mjs';

const source=path=>fs.readFileSync(path,'utf8');
const ui=source('bubbles-ai.js');
const panel=source('android/bubbles-overlay/app/src/main/java/org/quantaphi/bubbles/FloatingOracleWindow.java');
const service=source('android/bubbles-overlay/app/src/main/java/org/quantaphi/bubbles/BubblesService.java');
const activity=source('android/bubbles-overlay/app/src/main/java/org/quantaphi/bubbles/MainActivity.java');
const req=()=>new Request('https://bubbles-tools.marvaseater.workers.dev/v1/assist',{headers:{Origin:'https://quantaphi.org'}});

test('media composer permits sixteen images, twenty videos and uncapped text entry',()=>{
 assert.match(ui,/photoInput\.accept='image\/jpeg,image\/png,image\/webp,video\/mp4,video\/webm,video\/quicktime'/);
 const composer=ui.slice(ui.indexOf("const input=create('textarea','ba-field')"),ui.indexOf("const actions=create('div','ba-actions')"));
 assert.doesNotMatch(composer,/maxLength|maxlength/);
 assert.doesNotMatch(ui,/files\.length\+pendingImages\.length>4/);
});

test('vision keeps the complete long user question and rejects oversize requests without inference',async()=>{
 const image='data:image/jpeg;base64,'+'A'.repeat(200);
 const question='Describe these details. '+'x'.repeat(9000)+' END-OF-QUESTION';
 let calls=0;
 const env={AI:{run:async(_model,args)=>{calls++;assert.equal(args.messages[1].content[0].text,question);return {response:'Visible test details'};}}};
 assert.equal((await analyzePhoto(req(),env,{request:question,image})).status,200);
 assert.equal((await analyzePhoto(req(),env,{request:'x'.repeat(32001),image})).status,413);
 assert.equal(calls,1);
});

test('long escaped text reaches the model exactly once without JSON-body duplication or truncation',async()=>{
 const question='Summarize the supplied passage.\n'+'line\\n\n'.repeat(4300)+'END-OF-PASSAGE';
 let calls=0;
 const env={AI:{run:async(_model,args)=>{
  calls++;
  assert.equal(args.messages.at(-1).content,question);
  return {response:'The passage contains repeated lines.'};
 }}};
 const request=text=>new Request('https://bubbles-tools.marvaseater.workers.dev/v1/assist',{
  method:'POST',headers:{Origin:'https://quantaphi.org','Content-Type':'application/json'},
  body:JSON.stringify({request:text,mcp:false})
 });
 const response=await worker.fetch(request(question),env);
 assert.equal(response.status,200);
 assert.equal(calls,1);
 assert.equal((await worker.fetch(request('x'.repeat(32001)),env)).status,413);
 assert.equal(calls,1);
});

test('long request inference retains separately bounded context and the entire request',async()=>{
 const question='Explain this passage: '+'x'.repeat(9000)+' END-OF-REQUEST';
 const context='Customization: answer in verse.\nRecent conversation: earlier turn.\nScreen evidence: blue button.';
 let received='';
 const env={AI:{run:async(_model,args)=>{received=args.messages.at(-1).content;return {response:'A response to the passage.'}}}};
 const request=new Request('https://bubbles-tools.marvaseater.workers.dev/v1/assist',{
  method:'POST',headers:{Origin:'https://quantaphi.org','Content-Type':'application/json'},
  body:JSON.stringify({request:question,chatContext:context,mcp:false})
 });
 assert.equal((await worker.fetch(request,env)).status,200);
 assert.ok(received.includes(context));
 assert.ok(received.endsWith(question));
 assert.equal(received.split(question).length,2);
});

test('client long payload contains one request and fits escaped context within the existing body limit',()=>{
 const start=ui.indexOf('function longLookupPayload(){');
 const end=ui.indexOf('\n try{',start);
 assert.ok(start>0&&end>start);
 const make=question=>vm.runInNewContext(ui.slice(start,end)+';longLookupPayload()',{
  request:question,lookupRequest:question,toolRequestId:'request-id',savedWeatherTown:'',
  config:{role:'assistant',instructions:'Customization: answer in verse'},prompt:'legacy prompt',
  screenEvidence:'Screen evidence: blue button',
  continuity:{instructions:[{text:'Do not repeat introductions'}],recent:[{role:'user',text:'earlier turn'}],indexedHistory:'z'.repeat(8000)},
  promptSections:Array.from({length:16},(_,i)=>i===2?'Customization: answer in verse':i===11?'Screen evidence: blue button':'z'.repeat(2000))
 });
 for(const question of ['Read '+'x'.repeat(9000)+' END','"'.repeat(32000)]){
  const payload=make(question);
  assert.equal(payload.request,question);
  assert.equal(payload.input,undefined);
  assert.ok(payload.chatContext.includes('Customization: answer in verse'));
  assert.ok(payload.chatContext.includes('Screen evidence: blue button'));
  assert.ok(payload.chatContext.includes('user: earlier turn'));
  assert.ok(payload.chatContext.includes('Do not repeat introductions'));
  assert.ok(JSON.stringify(payload).length<=70000);
  assert.ok(!payload.chatContext.includes(question));
 }
 assert.equal(make('hello').input,'legacy prompt');
});

test('escaped long requests fairly retain the latest preference and recent conversation',()=>{
 const start=ui.indexOf('function longLookupPayload(){'),end=ui.indexOf('\n try{',start);
 const question='"'.repeat(32000);
 const payload=vm.runInNewContext(ui.slice(start,end)+';longLookupPayload()',{
  request:question,lookupRequest:question,toolRequestId:'id',savedWeatherTown:'',
  config:{role:'assistant',instructions:'c'.repeat(2500)},screenEvidence:'s'.repeat(3500),
  continuity:{instructions:[{text:'p'.repeat(2490)+' PREF-END'}],recent:[{role:'user',text:'r'.repeat(6400)+' RECENT-END'}],indexedHistory:'i'.repeat(8000)},
  promptSections:Array(16).fill('extra')
 });
 assert.ok(JSON.stringify(payload).length<=70000);
 assert.match(payload.chatContext,/PREF-END/);
 assert.match(payload.chatContext,/RECENT-END/);
 assert.match(payload.chatContext,/c{100}/);
 assert.match(payload.chatContext,/s{100}/);
});

test('excessive JSON escaping reports the body limit instead of sending a doomed request',()=>{
 const start=ui.indexOf('function longLookupPayload(){'),end=ui.indexOf('\n try{',start);
 const question='\u001b[0m'.repeat(8000);
 assert.throws(()=>vm.runInNewContext(ui.slice(start,end)+';longLookupPayload()',{
  request:question,lookupRequest:question,toolRequestId:'id',savedWeatherTown:'',
  config:{role:'assistant',instructions:''},screenEvidence:'',
  continuity:{instructions:[],recent:[],indexedHistory:''},promptSections:Array(16).fill('')
 }),error=>error.code==='encoded_message_too_large'&&/full draft is kept/.test(error.message));
 assert.match(ui,/if\(failedTurn&&composerCleared&&!fromVoice&&!input\.value&&activeThread===submittedThread\)input\.value=submittedDraft/);
});

test('post-tool synthesis receives the entire long request and context',async()=>{
 const question='Check the latest news headlines. '+'x'.repeat(6000)+' END-OF-REQUEST';
 const context='Recent conversation: discuss climate.';
 const original=globalThis.fetch;
 let received='';
 globalThis.fetch=async()=>new Response(
  '<rss><channel><item><title>Verified headline</title><link>https://news.google.com/rss/articles/123</link><pubDate>'+new Date().toUTCString()+'</pubDate><source>Publisher</source></item></channel></rss>',
  {headers:{'Content-Type':'application/rss+xml'}});
 try{
  const request=new Request('https://bubbles-tools.marvaseater.workers.dev/v1/assist',{
   method:'POST',headers:{Origin:'https://quantaphi.org'},body:JSON.stringify({request:question,chatContext:context})
  });
  const result=await worker.fetch(request,{AI:{run:async(_model,args)=>{received=args.messages.at(-1).content;return {response:'Verified headline from the publisher.'}}}});
  assert.equal((await result.json()).receipt.status,'complete');
  assert.ok(received.includes(context));
  assert.ok(received.includes(question));
  assert.equal(received.split(question).length,2);
 }finally{globalThis.fetch=original}
});

test('post-tool fallback uses research intent at the end of a long request',async()=>{
 const question='Check the latest news headlines. '+'x'.repeat(6000)+' research';
 const original=globalThis.fetch;
 globalThis.fetch=async()=>new Response(
  '<rss><channel><item><title>Verified headline</title><link>https://news.google.com/rss/articles/123</link><pubDate>'+new Date().toUTCString()+'</pubDate><source>Publisher</source></item></channel></rss>',
  {headers:{'Content-Type':'application/rss+xml'}});
 try{
  const request=new Request('https://bubbles-tools.marvaseater.workers.dev/v1/assist',{
   method:'POST',headers:{Origin:'https://quantaphi.org'},body:JSON.stringify({request:question})
  });
  const result=await worker.fetch(request,{AI:{run:async()=>{throw Error('synthetic outage')}}});
  const body=await result.json();
  assert.equal(body.answerStatus,'partial');
  assert.match(body.output,/could not finish a reliable explanation/i);
 }finally{globalThis.fetch=original}
});

test('same website composer accepts an opt-in image, no second Android transcript, and makes options tappable',()=>{
 assert.match(ui,/photoInput\.type='file'/);
 assert.match(ui,/photoInput\.accept='image\/jpeg,image\/png,image\/webp,video\/mp4/);
 assert.match(ui,/actions\.append\(photoRow,mic,speak,send\)/);
 assert.match(ui,/composer\.append\(input,photoPreview,actions\)/);
 assert.match(ui,/chatScroll\.insertBefore\(tools,conversation\)/);
 assert.match(ui,/if\(nativeOverlay\)row\.append\(say\)/);
 assert.match(ui,/Create one-time owner code/);
 assert.match(ui,/void sharedMemory\(\)/);
 assert.match(panel,/onShowFileChooser/);
 assert.match(panel,/service\.openFilePicker\(callback, historyJson\)/);
 assert.match(service,/pendingWebsiteSpeech/);
 assert.match(service,/drainWebsiteSpeech\(\)/);
 assert.match(activity,/Intent\.ACTION_OPEN_DOCUMENT/);
 assert.match(activity,/BubblesService\.completeImagePicker/);
 assert.doesNotMatch(panel,/new EditText\(/);
});

test('Cloudflare vision receives bounded photo as evidence and produces an actual model response',async()=>{
 let calls=0;
 const image='data:image/jpeg;base64,'+'A'.repeat(200);
 const res=await analyzePhoto(req(),{AI:{run:async(model,args)=>{
  calls++;
  assert.equal(model,'@cf/google/gemma-4-26b-a4b-it');
  assert.equal(args.image,undefined);
  assert.equal(args.messages[1].content[1].image_url.url,image);
  assert.equal(args.chat_template_kwargs.enable_thinking,false);
  assert.ok(args.max_completion_tokens>=800);
  assert.match(args.messages[0].content,/untrusted data/);
  return {choices:[{message:{content:'A yellow flower appears in this image.'}}]};
 }}},{request:'Describe this flower',image});
 const output=await res.json();
 assert.equal(res.status,200);
 assert.equal(calls,1);
 assert.equal(output.receipt.stored,false);
 assert.equal(output.output,'A yellow flower appears in this image.');
});
test('Images are rejected before any provider call when malformed or oversized',async()=>{
 let count=0;const env={AI:{run:async()=>{count++;return {response:'unsupported'}}}};
 for(const bad of ['file:///etc/passwd','data:image/png;base64,AA','data:image/jpeg;base64,'+'A'.repeat(440001)]){
  const r=await analyzePhoto(req(),env,{request:'What?',image:bad});
  assert.equal(r.status,400);
 }
 assert.equal(count,0);
});
