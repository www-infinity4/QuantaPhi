import test from 'node:test';
import assert from 'node:assert/strict';
import {creatorUploadsApi} from '../workers/quantaphi-site/creator-uploads.mjs';
const id='UC6ySmwN_K8fGGD2EKLQdEGA';
const request=new Request('https://quantaphi.org/api/creator-uploads?channel='+id);
const saved={ok:true,channelId:id,source:'YouTube public uploads RSS',checkedAt:new Date().toISOString(),videos:[{channelId:id,videoId:'jma51nq3WMk'}]};
function cache(t,data){
 const old=globalThis.caches;
 globalThis.caches={default:{match:async()=>Response.json(data)}};
 t.after(()=>{globalThis.caches=old});
}
test('recent channel result skips upstream',async t=>{
 cache(t,saved);
 let calls=0;
 const r=await creatorUploadsApi(request,async()=>{calls++;throw Error()});
 assert.equal(calls,0);
 assert.equal((await r.json()).delivery,'cache');
});
test('expired cache checks upstream once then marks saved on 504',async t=>{
 cache(t,{...saved,checkedAt:'2020-01-01T00:00:00Z'});
 let calls=0;
 const r=await creatorUploadsApi(request,async()=>{calls++;return new Response(null,{status:504})});
 assert.equal(calls,1);
 const data=await r.json();assert.equal(data.stale,true);assert.equal(data.reason,'upstream-504');
});
test('wrong channel never supplies saved results',async t=>{
 cache(t,{...saved,channelId:'other'});
 const r=await creatorUploadsApi(request,async()=>new Response(null,{status:503}));
 assert.equal((await r.json()).videos[0].origin,'snapshot');
});
test('timeout uses shorter deadline and preserves snapshot',async t=>{
 let ms;
 t.mock.method(AbortSignal,'timeout',n=>{ms=n;return AbortSignal.abort(new DOMException('Timed out','TimeoutError'))});
 const r=await creatorUploadsApi(request,async (_,opts)=>{opts.signal.throwIfAborted()});
 const data=await r.json();assert.equal(data.stale,true);assert.equal(data.reason,'timeout');
 assert.ok(ms<=2500);
});
test('offline unknown channel has no invented feed',async()=>{
 const r=await creatorUploadsApi(new Request(request.url.replace(id,'UC'+'a'.repeat(22))),async()=>{throw Error()});
 assert.equal(r.status,503);
});
test('valid fresh Atom data is parsed and reused on the next request',async t=>{
 let data,calls=0;
 cache(t,null);
 globalThis.caches.default={match:async()=>data?.clone(),put:async(_,r)=>{data=r}};
 const get=async()=>{calls++;return new Response('<feed><yt:channelId>'+id+'</yt:channelId><entry><yt:videoId>Hgnky3ALB4Y</yt:videoId><title>Sample</title></entry></feed>')};
 for(let i=0;i<2;i++)assert.equal((await (await creatorUploadsApi(request,get)).json()).videos[0].title,'Sample');
 assert.equal(calls,1);
});
test('one slow publisher read fills cache after the response deadline',async t=>{
 cache(t,{});
 let stored,finish,work,calls=0;
 globalThis.caches.default={match:async()=>stored?.clone(),put:async(_,r)=>{stored=r}};
 const get=async()=>{calls++;return new Promise(resolve=>{finish=resolve})};
 const first=await creatorUploadsApi(request,get,{waitUntil:p=>{work=p}});
 assert.equal(first.headers.get('Cache-Control'),'no-store');
 assert.equal((await first.json()).reason,'deadline');
 finish(new Response('<feed><yt:channelId>'+id+'</yt:channelId><entry><yt:channelId>'+id+'</yt:channelId><yt:videoId>jma51nq3WMk</yt:videoId><title>Slow</title><published>2026-12-15T00:00:00Z</published></entry></feed>'));
 await work;
 const next=await (await creatorUploadsApi(request,get)).json();
 assert.equal(next.delivery,'cache');
 assert.equal(next.videos[0].title,'Slow');
 assert.equal(calls,1);
});
