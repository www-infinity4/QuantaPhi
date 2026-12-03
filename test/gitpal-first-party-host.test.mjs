import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {validRepository,composeBuildRequest,prEvidencePrompt,responseText} from '../gitpal/studio.mjs';

const html=readFileSync(new URL('../gitpal/index.html',import.meta.url),'utf8');
const script=readFileSync(new URL('../gitpal/studio.mjs',import.meta.url),'utf8');
const catalog=readFileSync(new URL('../bubbles-card-catalog.mjs',import.meta.url),'utf8');
const gateway=readFileSync(new URL('../workers/quantaphi-site/worker.js',import.meta.url),'utf8');

test('Gitpal is a real same-origin engineering studio with working controls',()=>{
  for(const name of ['sign-in','repository','request','ask-ai','send-build','refresh-prs','prefill','add-field','clear-draft']){
    assert.match(html,new RegExp('id="'+name+'"'),name);
  }
  assert.match(html,/src="\.\/studio\.mjs"/);
  assert.match(html,/Oracle Octaves/);
  assert.match(html,/Gitpro/);
  assert.match(html,/Gitpub/);
  assert.match(catalog,/app\('gitpal-engineer','Gitpal · Infinity Oracle Engineer','\/gitpal\/'/);
  assert.match(gateway,/bubbles-agent-workshop','gitpal'/);
  assert.match(gateway,/\/gitpal\/index\.html/);
});
test('first-party wallet auth does not share secrets with GitHub Pages',()=>{
  assert.match(script,/import\('\/bubbles-connections\.mjs'\)/);
  assert.match(script,/resolveConnectorWalletToken/);
  assert.match(script,/quantaphi\.org/);
  assert.match(script,/window\.location\.assign\('https:\/\/quantaphi\.org\/gitpal\/'\)/);
  assert.doesNotMatch(script,/localStorage\.setItem\(['"]gitpub_token/);
  assert.doesNotMatch(script,/XOR_KEY/);
  assert.doesNotMatch(script,/github_pat_[A-Za-z0-9_]{20,}/);
});
test('Oracle PR evidence requires per-PR opt-in and uses a bounded excerpt',()=>{
  assert.match(script,/window\.confirm\('Send short excerpts from PR/);
  assert.match(script,/action:'details'/);
  assert.match(script,/action:'feedback'/);
  assert.match(script,/task:'gitpal-copilot-gap-review'/);
  const summary=prEvidencePrompt({repository:'www-infinity4/Gitpal',prNumber:2,request:'Complete Cloudflare link',details:{files:[{path:'src/app.js',patch:'+'.repeat(10000)}]}});
  assert.ok(summary.length<=13500);
  assert.match(summary,/src\/app.js/);
});
test('only verified GitHub repos and prompts are eligible',()=>{
  assert.equal(validRepository('www-infinity4/Gitpal'),true);
  assert.equal(validRepository('..//secrets'),false);
  assert.throws(()=>composeBuildRequest({request:'x'}),/twelve/);
  assert.match(composeBuildRequest({request:'Repair the Github login popup',includeGaps:true}),/independent gates/);
  assert.equal(responseText({answer:'Oracle recommendation'}),'Oracle recommendation');
});
test('gateway routes Gitpal assets without forwarding wallet credentials',async(t)=>{
  const {default:worker}=await import('../workers/quantaphi-site/worker.js');
  const upstream=[];
  t.mock.method(globalThis,'fetch',async(request)=>{
    upstream.push(request);
    return new Response(null,{headers:{'Content-Type':'text/html','X-Frame-Options':'DENY'}});
  });
  const redirect=await worker.fetch(new Request('https://quantaphi.org/gitpal?view=1'));
  assert.equal(redirect.status,308);
  assert.equal(redirect.headers.get('Location'),'https://quantaphi.org/gitpal/?view=1');
  for(const [path,source] of [['/gitpal/','index.html'],['/gitpal/studio.mjs','studio.mjs']]){
    const response=await worker.fetch(new Request('https://quantaphi.org'+path,{headers:{Authorization:'******',Cookie:'session=synthetic'}}));
    const request=upstream.at(-1);
    assert.equal(new URL(request.url).pathname,'/www-infinity4/QuantaPhi/main/gitpal/'+source);
    assert.equal(request.headers.has('Authorization'),false);
    assert.equal(request.headers.has('Cookie'),false);
    assert.equal(response.headers.get('X-Frame-Options'),source==='index.html'?'SAMEORIGIN':'DENY');
  }
});
