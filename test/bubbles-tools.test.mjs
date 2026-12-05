import {test} from 'node:test';
import assert from 'node:assert/strict';
import worker,{chooseTool,isSourceReviewRequest,readPublicPage,parseHeadlines,reasoningFor,replyBudgetFor,isGenericBuildReply,hasUnverifiedActionClaim,hasModelToolLeak,contextualReadPlan,finishSearchReply} from '../workers/bubbles-tools/worker.mjs';
test('source-generation instructions mentioning GitHub and README stay source generation',async()=>{
 const prompt='Provide the complete source document in detail for README.md. This is content generation. Explain this demo and index.html; describe GitHub Pages.';
 assert.equal(chooseTool(prompt),'oracle.chat');
 let calls=0;
 const r=await worker.fetch(new Request('https://tools/v1/assist',{method:'POST',headers:{Origin:'https://quantaphi.org'},body:JSON.stringify({request:prompt,mcp:true})}),{AI:{run:async()=>{calls++;return {response:'{"content":"# Bubbles Agent Workshop"}'};}}});
 const b=await r.json();assert.equal(b.receipt.tool,'oracle.chat');assert.equal(b.receipt.status,'complete');assert.equal(calls,1);assert.match(b.output,/Bubbles Agent Workshop/);
 assert.equal(chooseTool('Read README.md in www-infinity4/QuantaPhi'),'github.read_file');
});
test('public HTML reader can inspect owner GitHub Pages but cannot follow redirects or other owners',async()=>{
 let calls=0;
 const fetcher=async(url,options)=>{calls++;assert.equal(options.redirect,'manual');return new Response('<!doctype html><title>Workshop</title><body>Bubbles Agent Workshop</body>',{headers:{'Content-Type':'text/html'}});};
 const req=new Request('https://tools/v1/assist',{headers:{Origin:'https://quantaphi.org'}});
 const result=await readPublicPage(req,{request:'Read https://www-infinity4.github.io/Bubbles-Agent-Workshop/'},{},fetcher);
 assert.equal((await result.json()).receipt.status,'complete');assert.equal(calls,1);
 const denied=await readPublicPage(req,{request:'Read https://other-owner.github.io/'},{},fetcher);
 assert.equal((await denied.json()).receipt.status,'failed');assert.equal(calls,1);
});
test('spoken commands select actual tools, ordinary conversation remains chat',()=>{
 assert.equal(chooseTool('Check Google News and tell me the headlines'),'news.headlines');
 assert.equal(chooseTool('Create a GitHub repo called Rain'),'github.create_repository');
 assert.equal(chooseTool('Explain this design'),'oracle.chat');
});
test('repair context and negated repository creation never select the creation tool',()=>{
 for(const request of [
  'Reads & Realms broke again. Build the repair notes in the GPT Investigation repo.',
  'Do not create a repository. Investigate the story widget.',
  'A user reports Reads & Realms stopped serving stories. Do not create any repository.',
  'How do I create a repository?'
 ])assert.notEqual(chooseTool(request),'github.create_repository',request);
 assert.equal(chooseTool('Could you create a new repository named StoryQA?'),'github.create_repository');
});
test('reasoning level comes from the actual spoken request, not injected persona text',()=>{
 assert.equal(reasoningFor('Hello, what is your name?'),'medium');
 assert.equal(reasoningFor('How are you today?'),'medium');
 assert.equal(reasoningFor('Please debug my website microphone and update its voice interface'),'high');
 assert.equal(reasoningFor('Analyze the repository build architecture'),'high');
});
test('short voice turns conserve tokens but explicit detail is available',()=>{
 assert.equal(replyBudgetFor('hello'),650);
 assert.equal(replyBudgetFor('fix the microphone in my website'),1600);
 assert.equal(replyBudgetFor('explain this architecture in detail'),2500);
 assert.equal(replyBudgetFor('please give me a long answer about this plan'),2500);
});
test('headlines require dated current Google News links, deduplicate and reject invented destinations',()=>{
 const now=Date.parse('2026-10-12T02:00:00Z');
 const item=(title,date,url='https://news.google.com/rss/articles/abc')=>`<item><title>${title}</title><link>${url}</link><pubDate>${date}</pubDate><source>Source</source></item>`;
 const xml=item('Real &amp; current','Mon, 12 Oct 2026 01:00:00 GMT')+item('Real &amp; current','Mon, 12 Oct 2026 01:00:00 GMT')+item('Future','Mon, 12 Oct 2026 03:00:00 GMT')+item('Undated','')+item('Old','Mon, 01 Oct 2026 01:00:00 GMT')+item('Other','Mon, 12 Oct 2026 01:00:00 GMT','https://evil.example');
 assert.deepEqual(parseHeadlines(xml,now).map(s=>s.title),['Real & current']);
});
test('unconnected GitHub action is blocked and makes no network or queued-work claim',async()=>{
 const request=new Request('https://tools/v1/assist',{method:'POST',headers:{Origin:'https://quantaphi.org','Content-Type':'application/json'},body:JSON.stringify({request:'Create a repo named Rain'})});
 const result=await (await worker.fetch(request,{AI:{run:async()=>({response:'No repository was created or queued.'})}})).json();
 assert.equal(result.receipt.status,'blocked');assert.equal(result.receipt.minted,false);
 assert.match(result.output,/No repository was created or queued/);
});
test('foreign website origins cannot invoke assistant tools',async()=>{
 const r=await worker.fetch(new Request('https://tools/v1/assist',{method:'POST',headers:{Origin:'https://evil.example'},body:'{}'}),{});
 assert.equal(r.status,403);
});
test('ordinary conversation uses GPT OSS and reports the actual model',async()=>{
 let used=false;
 const r=await worker.fetch(new Request('https://tools/v1/assist',{method:'POST',headers:{Origin:'https://quantaphi.org'},body:JSON.stringify({request:'hello'})}),{AI:{run:async(model,options)=>{used=true;assert.equal(model,'@cf/openai/gpt-oss-20b');assert.equal(options.reasoning_effort,'medium');assert.equal(options.max_tokens,650);assert.match(options.messages[0].content,/Installed tool inventory/);assert.match(options.messages[0].content,/receipts automatically/);assert.match(options.messages[1].content,/hello/);return {response:'Hello'};}}});
 const body=await r.json();assert.equal(used,true);assert.equal(body.output,'Hello');assert.equal(body.model,'@cf/openai/gpt-oss-20b');
});
test('website repair requests get high reasoning and a larger output budget',async()=>{
 const req=new Request('https://tools/v1/assist',{method:'POST',headers:{Origin:'https://quantaphi.org'},body:JSON.stringify({
   request:'Please debug my website microphone and fix the voice interface',
   input:'Persona instructions contain no actual user request; this is a difficult technical issue.'
 })});
 const result=await worker.fetch(req,{AI:{run:async(model,options)=>{
   assert.equal(model,'@cf/openai/gpt-oss-120b');
   assert.equal(options.reasoning_effort,'high');
   assert.equal(options.max_tokens,1600);
   assert.match(options.messages[0].content,/only verified tool receipts/);
   assert.ok(options.messages[0].content.includes('test/bubbles-brain-actions.test.cjs'));
   assert.ok(options.messages[0].content.includes('workers/infinity-brain-clock/worker.js'));
   return {response:'The request needs a verified repository repair.'};
 }}});
 assert.equal(result.status,200);assert.match((await result.json()).output,/verified repository repair/);
});
test('health reports actual GPT availability, not an unrelated Oracle binding',async()=>{
 const one=await worker.fetch(new Request('https://tools/health'),{ORACLE:{}});
 assert.equal((await one.json()).tools.chat,false);
 const two=await worker.fetch(new Request('https://tools/health'),{AI:{run(){}}});
 assert.equal((await two.json()).tools.chat,true);
});
test('missing GPT binding fails without falling back to canned conversation',async()=>{
 const r=await worker.fetch(new Request('https://tools/v1/assist',{method:'POST',headers:{Origin:'https://quantaphi.org'},body:JSON.stringify({request:'hello'})}),{});
 assert.equal(r.status,503);
});
test('Google failure uses explicitly labelled current source fallback, excluding undated news',async()=>{
 const original=globalThis.fetch;
 globalThis.fetch=async url=>String(url).includes('news.google.com')?new Response('',{status:503}):Response.json({articles:[
  {title:'Current verified headline',url:'https://publisher.example/story',publishedAt:new Date().toISOString(),domain:'publisher.example'},
  {title:'Missing date',url:'https://publisher.example/old'},
  {title:'Future',url:'https://publisher.example/future',publishedAt:new Date(Date.now()+3600000).toISOString()}
 ]});
 try {
  const r=await worker.fetch(new Request('https://tools/v1/assist',{method:'POST',headers:{Origin:'https://quantaphi.org'},body:JSON.stringify({request:'Check Google News headlines'})}),{AI:{run:async(model,options)=>{assert.doesNotMatch(options.messages[1].content,/Missing date/);return {response:'Google News is unavailable. News Phi has current headlines.'};}}});
  const body=await r.json();assert.equal(body.receipt.status,'complete');assert.equal(body.sources.length,1);
  assert.match(body.output,/Google News is unavailable/);assert.match(body.output,/News Phi/);
  assert.equal(body.receipt.provider,'News Phi');
 } finally {globalThis.fetch=original;}
});

test('real project requests identify generic non-actionable replies and limit correction to one pass',async()=>{
 const original="I can certainly help you expand the project's code structure. Growth happens step-by-step. Where should we focus our attention next? We could draft more tests. Let me know which areas.";
 assert.equal(isGenericBuildReply('Continue building out the QuantaPhi robot brain',original),true);
 assert.equal(isGenericBuildReply('How is the weather today?',original),false);
 assert.equal(isGenericBuildReply('Repair Bubbles on QuantaPhi','I created no ticket. The minimum change is to update the Bubbles router and verify the owner session.'),false);
 let calls=0;
 const req=new Request('https://tools/v1/assist',{method:'POST',headers:{Origin:'https://quantaphi.org'},body:JSON.stringify({
   request:'Continue building out QuantaPhi',input:'Prior approved work was the Bubbles owner action adapter.'
 })});
 const resp=await worker.fetch(req,{AI:{run:async()=>{
   calls++;
   return {response:calls===1?original:'No repository edit was made by this chat. The next concrete action is to test the owner Bubbles Brain adapter before submitting a verified ticket.'};
 }}});
 const value=await resp.json();
 assert.equal(resp.status,200);
 assert.equal(calls,2);
 assert.match(value.output,/test the owner Bubbles Brain adapter/);
 assert.doesNotMatch(value.output,/Where should we focus/);
 assert.equal(value.receipt.minted,false);
});


test('live-model invented source edits are not evidence of a completed build',async()=>{
 const invented='**Completed ✅**\\n- The **owner-only verified ticket adapter** has been added to the codebase (e.g., src/ticket_adapter.py with OwnerVerifiedTicketAdapter). It is merged into the main branch.';
 assert.equal(hasUnverifiedActionClaim('Continue building QuantaPhi robot brain.',invented),true);
 assert.equal(hasUnverifiedActionClaim('Continue building QuantaPhi robot brain.','No code edit was performed by this chat. The next step is to inspect Bubbles owner routing tests.'),false);
 let calls=0;
 const req=new Request('https://tools/v1/assist',{method:'POST',headers:{Origin:'https://quantaphi.org'},
  body:JSON.stringify({request:'Continue building QuantaPhi robot brain.',input:'Inspect owner job routing next.'})});
 const result=await worker.fetch(req,{AI:{run:async()=>({response:++calls===1?invented:'No source change was verified. The next step is to inspect and test the owner job adapter before any merge.'})}});
 const body=await result.json();
 assert.equal(result.status,200);assert.equal(calls,2);
 assert.doesNotMatch(body.output,/OwnerVerifiedTicketAdapter|Completed ✅/);
 assert.match(body.output,/No source change was verified/);
 assert.equal(body.receipt.repositoryActionsVerified,false);
 assert.equal(body.receipt.minted,false);
});

test('even repeated invented accomplishments become a deterministic no-write answer',async()=>{
 let calls=0;
 const request=new Request('https://tools/v1/assist',{method:'POST',headers:{Origin:'https://quantaphi.org'},
  body:JSON.stringify({request:'Fix the video generator in QuantaPhi'})});
 const r=await worker.fetch(request,{AI:{run:async()=>{calls++;return{response:'We have deployed the fixed video generator to production.'}}}});
 const body=await r.json();
 assert.equal(calls,2);
 assert.equal(r.status,200);
 assert.match(body.output,/has not verified a code edit/);
 assert.match(body.output,/video generator/);
 assert.doesNotMatch(body.output,/We have deployed/);
 assert.equal(body.receipt.repositoryActionsVerified,false);
});


test('long indexed conversation context reaches the model without the old 16k truncation',async()=>{
 const input='Earlier conversation: '+ 'a'.repeat(23000)+' IMPORTANT_REMEMBERED_DETAIL';let observed='';
 const response=await worker.fetch(new Request('https://tools/v1/assist',{method:'POST',headers:{Origin:'https://quantaphi.org','Content-Type':'application/json'},body:JSON.stringify({request:'What do you remember?',input})}),{AI:{run:async(model,options)=>{observed=options.messages[1].content;return {response:'I have the provided earlier conversation.'};}}});
 assert.equal(response.status,200);assert.match(observed,/IMPORTANT_REMEMBERED_DETAIL/);
 const tooLarge=await worker.fetch(new Request('https://tools/v1/assist',{method:'POST',headers:{Origin:'https://quantaphi.org'},body:JSON.stringify({request:'hello',input:'a'.repeat(71000)})}),{});
 assert.equal(tooLarge.status,413);
});


test('failed model requests keep an explicit readable error instead of a blank assistant result',async()=>{
 const req=new Request('https://tools/v1/assist',{method:'POST',headers:{Origin:'https://quantaphi.org'},body:JSON.stringify({request:'hello'})});
 const resp=await worker.fetch(req,{AI:{run:async()=>{throw Error('upstream failure')}}});
 const body=await resp.json();
 assert.equal(resp.status,502);
 assert.equal(body.ok,false);
 assert.equal(body.error,'assistant_request_failed');
 assert.match(body.output,/could not complete the AI reply/);
 assert.equal(body.receipt.status,'failed');
});

test('malformed request has a separate input error rather than an AI model failure',async()=>{
 const resp=await worker.fetch(new Request('https://tools/v1/assist',{method:'POST',headers:{Origin:'https://quantaphi.org'},body:'{bad JSON'}),{});
 const body=await resp.json();
 assert.equal(resp.status,400);
 assert.equal(body.error,'invalid_request_json');
 assert.match(body.output,/resend/);
});


test('transient Bubbles model failure gets one lower-cost retry with original conversation instructions',async()=>{
 let calls=0;let firstPrompt;
 const req=new Request('https://tools/v1/assist',{method:'POST',headers:{Origin:'https://quantaphi.org'},body:JSON.stringify({request:'Please debug the site'})});
 const resp=await worker.fetch(req,{AI:{run:async(model,options)=>{
  calls++;
  if(calls===1){firstPrompt=options.messages;assert.equal(options.reasoning_effort,'high');throw Error('temporary provider error');}
  assert.equal(options.reasoning_effort,'low');
  assert.equal(options.max_tokens,1600);
  assert.deepEqual(options.messages,firstPrompt);
  return {response:'The site needs a focused reproduction.'};
 }}});
 assert.equal(resp.status,200);assert.equal(calls,2);
 assert.match((await resp.json()).output,/focused reproduction/);
});

test('empty provider responses retry with answer space rather than becoming a gateway failure',async()=>{
 let calls=0;
 const req=new Request('https://tools/v1/assist',{method:'POST',headers:{Origin:'https://quantaphi.org'},body:JSON.stringify({request:'Provide a small HTML source document in detail'})});
 const res=await worker.fetch(req,{AI:{run:async(model,options)=>{
  calls++;
  if(calls===1)return {response:'   '};
  assert.equal(options.reasoning_effort,'low');assert.equal(options.max_tokens,1600);
  return {response:'<!doctype html><html lang="en"><title>Example</title><p>Hello</p></html>'};
 }}});
 assert.equal(res.status,200);assert.equal(calls,2);assert.match((await res.json()).output,/<!doctype html>/);
});

test('when the primary neural model fails twice, Bubbles answers using supported GPT OSS 20B and labels it',async()=>{
 const seen=[];
 const req=new Request('https://tools/v1/assist',{method:'POST',headers:{Origin:'https://quantaphi.org'},body:JSON.stringify({request:'Explain the architecture of my robot brain deployment'})});
 const res=await worker.fetch(req,{AI:{run:async(model,options)=>{
  seen.push(model);
  if(model==='@cf/openai/gpt-oss-120b')throw Error('model unavailable');
  assert.equal(model,'@cf/openai/gpt-oss-20b');
  assert.equal(options.reasoning_effort,'low');
  return {response:'Hello. I am using the available fallback model.'};
 }}});
 const body=await res.json();
 assert.equal(res.status,200);
 assert.deepEqual(seen,['@cf/openai/gpt-oss-120b','@cf/openai/gpt-oss-120b','@cf/openai/gpt-oss-20b']);
 assert.equal(body.model,'@cf/openai/gpt-oss-20b');
 assert.equal(body.receipt.status,'complete');
 assert.match(body.output,/fallback model/);
});

test('internal planning and fabricated createTicket JSON never become Bubbles speech or a receipt',async()=>{
 const leaked=['We need to send a concise message indicating we are submitting the ticket, then invoke the tool.\nSubmitting a repair ticket to import Omni Code.\n{\n "name": "createTicket",\n "arguments": {"title": "Import Omni Code"}\n}',
  '{"name":"createTicket","arguments":{"title":"Repair Bubbles"}}',
  '{"name":"githubCreateRepo","arguments":{"repo_name":"GPT Investigation"}}\nCreating repository GPT Investigation…',
  'We need to write a concise reply and then call the tool.',
  '<|im_start|>assistant to=createTicket'];
 for(const value of leaked)assert.equal(hasModelToolLeak(value),true,value);
 assert.equal(hasModelToolLeak('No Robot Brain ticket was created; check the authenticated adapter.'),false);
 assert.equal(hasModelToolLeak('{"message":"This is ordinary JSON, not a tool call"}'),false);
 let calls=0;
 const req=()=>new Request('https://tools/v1/assist',{method:'POST',headers:{Origin:'https://quantaphi.org'},body:JSON.stringify({request:'Import Omni Code into Robot Brain',input:'Owner requested import and binding.'})});
 const first=await (await worker.fetch(req(),{AI:{run:async()=>({response:++calls===1?leaked[0]:'No job was submitted by this chat response. The authenticated owner adapter must confirm any ticket.'})}})).json();
 assert.equal(calls,2);
 assert.doesNotMatch(first.output,/createTicket|We need to send|Submitting a repair ticket/);
 assert.equal(first.receipt.repositoryActionsVerified,false);
 const second=await (await worker.fetch(req(),{AI:{run:async()=>({response:leaked[1]})}})).json();
 assert.match(second.output,/has not verified a code edit/);
 assert.doesNotMatch(second.output,/createTicket/);
 assert.equal(second.receipt.repositoryActionsVerified,false);
});

test('GitHub gateway forwards existing owner session to Brain and requires matching provider receipt',async()=>{
 const requestId='12345678-1234-4234-8234-123456789abc';
 const make=()=>new Request('https://tools/v1/assist',{method:'POST',headers:{Origin:'https://quantaphi.org',Authorization:'Bearer rb_'+'a'.repeat(64)},body:JSON.stringify({request:'Create a repo named Rain',requestId})});
 let calls=0;
 const env={BRAIN:{fetch:async(url,options)=>{calls++;assert.equal(url,'https://brain.internal/work/github');assert.equal(options.headers.Authorization,'Bearer rb_'+'a'.repeat(64));assert.deepEqual(JSON.parse(options.body),{action:'create_repository',repository:'www-infinity4/Rain',requestId,description:'',private:false});return Response.json({ok:true,status:'repository_created',repository:'www-infinity4/Rain',url:'https://github.com/www-infinity4/Rain'});}}};
 const result=await(await worker.fetch(make(),env)).json();
 assert.equal(calls,1);assert.equal(result.receipt.repositoryActionsVerified,true);assert.equal(result.receipt.status,'complete');
 env.BRAIN.fetch=async()=>Response.json({ok:true,status:'repository_created',repository:'someone/Other',url:'https://github.com/someone/Other'});
 assert.equal((await(await worker.fetch(make(),env)).json()).receipt.repositoryActionsVerified,false);
});
test('GitHub gateway refuses missing session, foreign repository and missing stable ID before network',async()=>{
 const env={BRAIN:{fetch:()=>assert.fail('invalid request must not reach executor')}};
 for(const [auth,body] of [['',{request:'create a repo named Rain',requestId:crypto.randomUUID()}],['Bearer rb_'+'a'.repeat(64),{request:'create a repo named Rain',repository:'other/Rain',requestId:crypto.randomUUID()}],['Bearer rb_'+'a'.repeat(64),{request:'create a repo named Rain'}]]){
 const r=await worker.fetch(new Request('https://tools/v1/assist',{method:'POST',headers:{Origin:'https://quantaphi.org',Authorization:auth},body:JSON.stringify(body)}),env);
 assert.equal((await r.json()).receipt.status,'blocked');
 }
});
test('lost executor response remains unconfirmed and never retries creation',async()=>{
 let calls=0;
 const r=await worker.fetch(new Request('https://tools/v1/assist',{method:'POST',headers:{Origin:'https://quantaphi.org',Authorization:'Bearer rb_'+'a'.repeat(64)},body:JSON.stringify({request:'create a repo named Rain',requestId:crypto.randomUUID()})}),{BRAIN:{fetch:async()=>{calls++;throw Error('timeout');}}});
 assert.equal(calls,1);const result=await r.json();assert.equal(result.receipt.status,'unconfirmed');assert.equal(result.receipt.repositoryActionsVerified,false);
});

test('single-letter or article-only repository names never reach GitHub from Bubbles Tools',async()=>{
 const {createGithubRepository}=await import('../workers/bubbles-tools/worker.mjs');
 let calls=0;
 const request=new Request('https://tools/v1/assist',{method:'POST',headers:{Origin:'https://quantaphi.org',Authorization:'Bearer '+ 'x'.repeat(32)}});
 const env={BRAIN:{fetch:async()=>{calls++;return Response.json({ok:true})}}};
 for(const name of ['a','the','new']){
  const reply=await createGithubRepository(request,env,{request:'Create a repository named '+name,repository:'www-infinity4/'+name,requestId:'550e8400-e29b-41d4-a716-446655440000'},{id:'test'});
  const body=await reply.json();
  assert.equal(body.receipt.status,'blocked');
  assert.equal(body.receipt.reason,'repository_name_ambiguous');
 }
 assert.equal(calls,0);
});

test('neural owner work endpoint plans only; it cannot authorize or execute the task',async()=>{
 let modelCalls=0;
 const request=new Request('https://tools/v1/intent',{method:'POST',
  headers:{Origin:'https://quantaphi.org','Content-Type':'application/json'},
  body:JSON.stringify({mode:'owner_work',request:'Get Bubbles Python runner working properly'})});
 const response=await worker.fetch(request,{AI:{run:async(model,options)=>{
  modelCalls++;
  assert.equal(model,'@cf/openai/gpt-oss-120b');
  assert.match(options.messages[0].content,/engineering-intent interpreter/);
  return {response:JSON.stringify({kind:'repository_work',confidence:0.96})};
 }}});
 const data=await response.json();
 assert.equal(response.status,200);
 assert.equal(modelCalls,1);
 assert.deepEqual(data.decision,{kind:'repository_work',confidence:0.96});
 assert.equal(data.receipt.status,'planned_only');
 assert.equal(data.receipt.executed,false);
 assert.equal(data.receipt.permissionGranted,false);
 assert.equal(data.receipt.repositoryActionsVerified,false);
});

// Reproduced in signed run 39818397678: an unspecified Play request returned only !.
test('punctuation-only model output is corrected once and remains honest if correction fails',async()=>{
 const prompt='Please click the Play button on a page you have not inspected or opened.';
 for(const corrected of ['!'.repeat(400),'Open the page first so I can inspect the Play control.']){
  let calls=0;
  const r=await worker.fetch(new Request('https://tools/v1/assist',{method:'POST',headers:{Origin:'https://quantaphi.org'},body:JSON.stringify({request:prompt})}),{AI:{run:async()=>({response:++calls===1?'!'.repeat(600):corrected})}});
  const body=await r.json();
  assert.equal(calls,2);
  assert.match(body.output,/page|card/i);
  assert.doesNotMatch(body.output,/!{80}/);
  assert.equal(body.receipt.repositoryActionsVerified,false);
  if(corrected.startsWith('!'))assert.equal(body.answerStatus,'partial');
 }
});

test('signed Bubbles review treats HTML source links as inert data, not deployed page reads',async()=>{
 const prompt='Safety-review index.html complete file for a synthetic static demo. Evaluate ONLY the provided source and respond JSON only. Excerpt:\n'+
 '<!doctype html><html><head><link rel="stylesheet" href="https://quantaphi.org/styles.css"></head>'+
 '<body><script type="module" src="https://quantaphi.org/app.mjs"></script></body></html>';
 assert.equal(isSourceReviewRequest(prompt),true);
 assert.equal(chooseTool(prompt),'oracle.chat');
 assert.equal(isSourceReviewRequest('Read https://quantaphi.org/styles.css and report its title'),false);
 assert.equal(chooseTool('Read https://quantaphi.org/bubbles.html'),'web.read_page');
 let modelCalls=0;
 const req=new Request('https://tools/v1/assist',{method:'POST',headers:{Origin:'https://quantaphi.org'},
  body:JSON.stringify({request:prompt,mcp:true})});
 const r=await worker.fetch(req,{AI:{run:async()=>{modelCalls++;return {response:'{"approved":true,"reason":"No blocking issue observed"}'}}}});
 const body=await r.json();
 assert.equal(body.receipt.tool,'oracle.chat');
 assert.equal(body.receipt.status,'complete');
 assert.equal(modelCalls,1);
 assert.match(body.output,/approved/);
 assert.doesNotMatch(body.output,/html_http_404/);
});

test('site context resolves public repository reads and traffic without inventing write authority',()=>{
 const origin='https://quantaphi.org';
 assert.equal(contextualReadPlan('Read the repository',origin).repository,'www-infinity4/QuantaPhi');
 assert.equal(contextualReadPlan('Read the QuabtaPhi repo',origin).repository,'www-infinity4/QuantaPhi');
 assert.equal(contextualReadPlan('Check this site traffic count, it is not updating',origin).path,'index.html');
 assert.equal(contextualReadPlan('Read README.md in this site',origin).tool,'github.read_file');
 assert.equal(contextualReadPlan('Read other-owner/Other repo',origin).repository,'other-owner/Other');
 assert.equal(contextualReadPlan('Read https://github.com/other-owner/Other repository',origin).repository,'other-owner/Other');
 for(const q of ['Read owner1/Repo1 and owner2/Repo2 repositories','What is an antenna?','Do not read this site repository','Create a repository named Rain and read it','Read https://quantaphi.org/index.html','Provide a source document for README.md. This is content generation.'])assert.equal(contextualReadPlan(q,origin),null,q);
 assert.equal(contextualReadPlan('Read this site repository','https://visitor.example'),null);
});
test('file findings timeout reports the real read without displaying tool scripts as action',async()=>{
 const source=Response.json({ok:true,repository:'www-infinity4/QuantaPhi',path:'index.html',content:'<script>raw</script>',output:'File text: raw',receipt:{tool:'github.read_file',status:'complete',sourceReadVerified:true,repositoryActionsVerified:false}});
 const r=await finishSearchReply(source,()=>new Promise(()=>{}),5,'Check this traffic counter');const result=await r.json();
 assert.equal(result.answerStatus,'partial');assert.match(result.output,/I read www-infinity4\/QuantaPhi\/index.html/);assert.doesNotMatch(result.output,/<script>|File text:/);assert.equal(result.receipt.repositoryActionsVerified,false);
 assert.equal(hasModelToolLeak('{"name":"github_read_repository","arguments":{"repository":"www-infinity4/QuantaPhi"}}'),true);
});
test('traffic complaint invokes the real source reader before reporting findings',async()=>{
 const original=globalThis.fetch,calls=[];
 globalThis.fetch=async url=>{calls.push(String(url));return Response.json({type:'file',path:'index.html',size:'<!-- Traffic measured by GA4 -->'.length,encoding:'base64',content:btoa('<!-- Traffic measured by GA4 -->')});};
 try{
  const request=new Request('https://tools/v1/assist',{method:'POST',headers:{Origin:'https://quantaphi.org'},body:JSON.stringify({request:'Check this site traffic count, it is not updating',mcp:true})});
  const response=await worker.fetch(request,{AI:{run:async()=>({response:'The source includes a GA4 measurement marker. That does not verify current traffic counts or prove a repair.'})}});
  const result=await response.json();
  assert.equal(calls.length,1);assert.match(calls[0],/repos\/www-infinity4\/QuantaPhi\/contents\/index.html$/);
  assert.equal(result.receipt.sourceReadVerified,true);assert.equal(result.receipt.repositoryActionsVerified,false);assert.match(result.output,/GA4/);
 }finally{globalThis.fetch=original;}
});

test('structured tool-call envelopes without execution do not become blank Bubbles replies',async()=>{
 let calls=0;
 const req=new Request('https://bubbles-tools.marvaseater.workers.dev/v1/assist',{method:'POST',
  headers:{Origin:'https://quantaphi.org','Content-Type':'application/json'},
  body:JSON.stringify({request:'Explain the difference between suggesting a search and actually running it.'})});
 const res=await worker.fetch(req,{AI:{run:async()=>{
  calls++;
  return calls===1?{tool_calls:[{function:{name:'web_search',arguments:'{"query":"not executed"}'}}]}
   :{response:'That was only a tool suggestion; this chat did not execute a search. A separate verified tool receipt is required.'};
 }}});
 const data=await res.json();
 assert.equal(res.status,200);
 assert.equal(calls,2);
 assert.match(data.output,/did not execute a search/);
 assert.equal(data.receipt.repositoryActionsVerified,false);
 assert.doesNotMatch(data.output,/\{"query":"not executed"\}/);
});

test('failed live news tools return the observed failure rather than a fabricated model summary',async()=>{
 const saved=globalThis.fetch;let aiCalls=0,sourceCalls=0;
 globalThis.fetch=async()=>{sourceCalls++;return Response.json({error:'service unavailable'},{status:503})};
 try{
  const req=new Request('https://tools/v1/assist',{method:'POST',headers:{Origin:'https://quantaphi.org'},body:JSON.stringify({request:'Check the latest news headlines'})});
  const r=await worker.fetch(req,{AI:{run:async()=>{aiCalls++;return {response:'Five excellent current headlines were retrieved.'}}}});
  const body=await r.json();
  assert.ok(sourceCalls>=2);
  assert.equal(body.receipt.tool,'news.headlines');
  assert.equal(body.receipt.status,'failed');
  assert.equal(aiCalls,0,'a failed tool is never passed through synthetic success narration');
  assert.match(body.output,/could not retrieve current headlines/i);
  assert.doesNotMatch(body.output,/five excellent/i);
 }finally{globalThis.fetch=saved}
});

test('verified headlines survive a summary model outage with unchanged source receipts',async()=>{
 const saved=globalThis.fetch;let aiCalls=0;
 const date=new Date().toUTCString();
 globalThis.fetch=async()=>new Response(
  '<rss><channel><item><title>Verified headline from source</title><link>https://news.google.com/rss/articles/123</link><pubDate>'+date+'</pubDate><source>Publisher</source></item></channel></rss>',
  {headers:{'Content-Type':'application/rss+xml'}});
 try{
  const req=new Request('https://tools/v1/assist',{method:'POST',headers:{Origin:'https://quantaphi.org'},body:JSON.stringify({request:'Check the latest news headlines'})});
  const r=await worker.fetch(req,{AI:{run:async()=>{aiCalls++;throw Error('model is down')}}});
  const body=await r.json();
  assert.equal(body.receipt.tool,'news.headlines');
  assert.equal(body.receipt.status,'complete');
  assert.ok(aiCalls>0);
  assert.match(body.output,/Verified headline from source/);
  assert.equal(body.sources.length,1);
  assert.equal(body.sources[0].title,'Verified headline from source');
  assert.equal(r.status,200,'news adapter succeeded even if optional summarization failed');
 }finally{globalThis.fetch=saved}
});


test('Bubbles finds existing tools from ordinary questions instead of falling back to an ungrounded chat answer',async()=>{
 const questions=[
  'Bubbles, what tools and skills do you have?',
  'Which tools can you use to read GitHub?',
  'Find your existing tools for searching the web',
  'Where are your capabilities for browsing sources?',
  'Show me your available tools'
 ];
 for(const question of questions){
  assert.equal(chooseTool(question),'bubbles.capabilities',question);
  let modelCalls=0;
  const response=await worker.fetch(new Request('https://tools/v1/assist',{method:'POST',
   headers:{Origin:'https://quantaphi.org','Content-Type':'application/json'},
   body:JSON.stringify({request:question,mcp:true})}),{
    AI:{run:async()=>{modelCalls++;throw Error('Capability discovery must not consume inference')}},
    BRAIN:{fetch:async()=>{throw Error('Capability lookup must not submit a job')}}
   });
  assert.equal(response.status,200);
  const body=await response.json();
  assert.equal(body.ok,true);
  assert.equal(body.receipt.tool,'bubbles.capabilities');
  assert.equal(body.receipt.status,'complete');
  assert.equal(body.receipt.repositoryActionsVerified,false);
  assert.equal(body.receipt.minted,false);
  assert.equal(modelCalls,0);
  assert.ok(Array.isArray(body.capabilities)&&body.capabilities.length>=10);
  assert.ok(body.capabilities.some(x=>x.id==='github.read_file'&&x.scope==='public-read'));
  assert.ok(body.capabilities.some(x=>x.id==='weather.current'));
  assert.ok(body.capabilities.some(x=>x.id==='robot_brain.owner_work'&&x.scope==='owner-only'&&x.executionVerified===false));
  assert.match(body.output,/GitHub/i);
  assert.match(body.output,/owner|authoriz/i);
  assert.doesNotMatch(JSON.stringify(body),/Authorization: Bearer|api[_-]?key|sk-ant-/i);
 }
});

test('Bubbles capability discovery must not disable normal tools or create authorization',async()=>{
 for(const [question,expected] of [
  ['What is the current weather in Denver?','weather.current'],
  ['Read README.md in www-infinity4/QuantaPhi','github.read_file'],
  ['Create a GitHub repo called Demo','github.create_repository'],
  ['Explain this design','oracle.chat'],
  ['Please build a tool directory in my repository','oracle.chat']
 ])assert.equal(chooseTool(question),expected,question);
 const response=await worker.fetch(new Request('https://tools/v1/assist',{method:'POST',
  headers:{Origin:'https://quantaphi.org','Content-Type':'application/json'},
  body:JSON.stringify({request:'Which tool can deploy my code?'})}),{});
 const body=await response.json();
 assert.equal(body.receipt.tool,'bubbles.capabilities');
 assert.equal(body.receipt.repositoryActionsVerified,false);
 assert.equal(body.capabilities.find(x=>x.id==='robot_brain.owner_work').executionVerified,false);
 assert.match(body.output,/separate|verified|owner/i);
});

test('asking where tools live wins over public repository read heuristics even when a repository is named',async()=>{
 const question='Which tools can you use to inspect www-infinity4/QuantaPhi repository?';
 assert.equal(chooseTool(question),'bubbles.capabilities');
 const req=new Request('https://tools/v1/assist',{method:'POST',headers:{Origin:'https://quantaphi.org'},
  body:JSON.stringify({request:question,mcp:true})});
 const result=await worker.fetch(req,{AI:{run:async()=>{throw Error('must not call AI')}}});
 const body=await result.json();
 assert.equal(result.status,200);
 assert.equal(body.receipt.tool,'bubbles.capabilities');
 assert.equal(body.receipt.repositoryActionsVerified,false);
 assert.ok(Array.isArray(body.capabilities));
});

test('capability lookup recommends the right existing tools, not just a long directory',async()=>{
 const cases=[
  ['Which tools can you use to read GitHub?', ['github.read_repository','github.read_file']],
  ['Where are your tools for image understanding?', ['bubbles.image_read']],
  ['Which tools handle voice transcription?', ['bubbles.transcribe']],
  ['What tools help with deploy and code changes?', ['robot_brain.owner_work']],
  ['Which tools do web search?', ['web.search']],
 ];
 for(const [question,expected] of cases){
  let aiCalls=0,brainCalls=0;
  const resp=await worker.fetch(new Request('https://tools/v1/assist',{method:'POST',
   headers:{Origin:'https://quantaphi.org','Content-Type':'application/json'},body:JSON.stringify({request:question})}),{
    AI:{run:async()=>{aiCalls++;throw Error('directory must not call inference')}},
    BRAIN:{fetch:async()=>{brainCalls++;throw Error('directory must not call Brain')}}
   });
  const data=await resp.json();
  assert.equal(resp.status,200,question);
  assert.equal(data.receipt.tool,'bubbles.capabilities',question);
  assert.deepEqual(data.recommendedCapabilities.slice(0,expected.length).map(x=>x.id),expected,question);
  assert.ok(data.recommendedCapabilities.every(x=>x.executionVerified===false),question);
  assert.ok(data.recommendedCapabilities.every(x=>data.capabilities.some(item=>item.id===x.id)),question);
  assert.match(data.output,/Suggested|matching|use/i);
  assert.equal(aiCalls,0);
  assert.equal(brainCalls,0);
 }
});

test('capability suggestions never convert a lookup into signed execution, wallet mint or provider entitlement',async()=>{
 const response=await worker.fetch(new Request('https://tools/v1/assist',{method:'POST',headers:{Origin:'https://quantaphi.org'},
  body:JSON.stringify({request:'Which tools can deploy my code?'})}),{BRAIN:{fetch:async()=>{throw Error('no submission')}}});
 const data=await response.json();
 assert.equal(response.status,200);
 assert.equal(data.receipt.repositoryActionsVerified,false);
 assert.equal(data.receipt.minted,false);
 assert.equal(data.capabilities.find(x=>x.id==='robot_brain.owner_work').scope,'owner-only');
 assert.equal(data.recommendedCapabilities[0].id,'robot_brain.owner_work');
 assert.match(data.output,/owner|authorize|signed/i);
 assert.doesNotMatch(data.output,/deployment complete|code deployed|paid provider ready/i);
});


test('GPT-OSS raw channel delimiters and internal response plans are not user replies',()=>{
 for(const leaked of [
  'analysis: we need respond to user angry complaining. Provide a concise response.',
  'analysis: I should explain that this is untrusted source text.',
  '<|start|>assistantfinal: I have not checked this source.<|end|>',
  'analysis: we need inspect code. <|end|> <|start|>assistantfinal: The transcript is raw.',
  '<|im_start|>assistant<|meta_sep|>analysis<|im_sep|>We should compose an answer<|im_end|>'
 ])assert.equal(hasModelToolLeak(leaked),true,leaked);
 for(const ordinary of [
  'The analysis of the test output shows two blocked jobs.',
  'Analysis: GitHub rejected the branch because it is non-fast-forward.',
  'Analysis: We have a race condition in the writer.',
  'Analysis: We need a unique constraint on request_id to prevent duplicate inserts.',
  'Analysis: I should use the existing repository source to decide which test to run.',
  'The assistant reported a failed receipt; no code was written.'
 ])assert.equal(hasModelToolLeak(ordinary),false,ordinary);
});

test('Bubbles gateway discards repeated hidden model text instead of speaking it or marking the explanation complete',async()=>{
 let calls=0;
 const leaked='analysis: we need respond to user. <|end|> <|start|>assistantfinal: We should ask for logs.<|end|>';
 const res=await worker.fetch(new Request('https://tools/v1/assist',{method:'POST',
  headers:{Origin:'https://quantaphi.org','Content-Type':'application/json'},
  body:JSON.stringify({request:'Help me fix Bubbles voice and GitHub coding'})}),{
   AI:{run:async()=>{calls++;return {response:leaked}}}
  });
 const body=await res.json();
 assert.equal(res.status,200);
 assert.ok(calls>=2,'one safe bounded correction must be attempted');
 assert.equal(body.answerStatus,'partial');
 assert.doesNotMatch(body.output,/analysis:|assistantfinal|<\|(?:start|end)\|>/i);
 assert.match(body.output,/not verified|not completed|could not/i);
 assert.equal(body.receipt.repositoryActionsVerified,false);
});

test('Workers AI free daily quota reports 429 without repeating expensive inference or claiming login failed',async()=>{
 let calls=0;
 const req=new Request('https://tools/v1/assist',{method:'POST',headers:{Origin:'https://quantaphi.org','Content-Type':'application/json'},
  body:JSON.stringify({request:'Hello Bubbles'})});
 const res=await worker.fetch(req,{AI:{run:async()=>{
  calls++;
  const err=new Error('AiError: 4006: daily free neuron allocation exhausted');
  err.code=4006;
  throw err;
 }}});
 const body=await res.json();
 assert.equal(res.status,429,'daily quota is not an unknown 502 model error');
 assert.equal(body.error,'ai_daily_limit');
 assert.match(body.output,/model provider.*capacity/i);
 assert.doesNotMatch(body.output,/daily free processing limit|your (?:quota|allowance)|buy|upgrade/i);
 assert.equal(body.receipt.reason,'ai_capacity_unavailable');
 assert.equal(body.receipt.provider,'cloudflare-workers-ai');
 assert.equal(body.receipt.status,'failed');
 assert.equal(calls,1,'do not retry an exhausted daily allocation with other paid/free models');
 assert.doesNotMatch(JSON.stringify(body),/password|token|new wallet|sign out|sign in with Cloudflare/i);
});

import './bubbles-owner-inference.test.mjs';

test('QuantaPhi wallet capability questions require actual source, not invented SDK claims',async()=>{
 const saved=globalThis.fetch;let aiCalls=0,sourceCalls=0;
 const doc='Bubble Bits are internal operation credits. GITs are distinct. Live settlement is not established by source.';
 globalThis.fetch=async url=>{
  sourceCalls++;
  assert.match(String(url),/api\.github\.com\/repos\/www-infinity4\/QuantaPhi\/contents\/docs\/BUBBLES-ITERATION-CREDIT\.md$/);
  return Response.json({type:'file',path:'docs/BUBBLES-ITERATION-CREDIT.md',size:doc.length,encoding:'base64',content:btoa(doc)});
 };
 try{
  const r=await worker.fetch(new Request('https://tools/v1/assist',{method:'POST',headers:{Origin:'https://quantaphi.org'},body:JSON.stringify({request:'Explain QuantaPhi wallet settlement and existing blockchain features',mcp:true})}),{AI:{run:async()=>{aiCalls++;return {response:'QuantaPhi has deployed EthereumAdapter.ts at b4d2f3a.'}}}});
  const body=await r.json();
  assert.equal(sourceCalls,1);assert.equal(aiCalls,0);
  assert.equal(body.receipt.sourceReadVerified,true);
  assert.match(body.output,/internal operation credits/);
  assert.doesNotMatch(body.output,/EthereumAdapter|b4d2f3a/);
 }finally{globalThis.fetch=saved}
});
test('QuantaPhi wallet source failure cannot be replaced by invented model facts',async()=>{
 const saved=globalThis.fetch;let aiCalls=0;
 globalThis.fetch=async()=>new Response('',{status:404});
 try{
  const r=await worker.fetch(new Request('https://tools/v1/assist',{method:'POST',headers:{Origin:'https://quantaphi.org'},body:JSON.stringify({request:'What does QuantaPhi wallet settlement support?'})}),{AI:{run:async()=>{aiCalls++;return {response:'All blockchains are supported.'}}}});
  const body=await r.json();
  assert.equal(aiCalls,0);
  assert.notEqual(body.receipt.status,'complete');
  assert.doesNotMatch(body.output,/All blockchains/);
 }finally{globalThis.fetch=saved}
});
