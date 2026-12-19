const assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs');
const html=fs.readFileSync(require('node:path').join(__dirname,'index.html'),'utf8');
const src=html.match(/<script>([\s\S]*?)<\/script>/)[1], els=Object.fromEntries([...html.matchAll(/id="(\w+)"/g)].map(m=>[m[1],{files:[]}]));
let calls=[],saved,links=0;
const sandbox={document:{getElementById:id=>els[id],createElement:()=>({click(){links++},remove(){}}),body:{append(){}}},navigator:{vibrate:p=>(calls.push(p),true)},Blob,URL:{createObjectURL:b=>(saved=b,'blob:fixture'),revokeObjectURL(){}},setTimeout:f=>f()};
vm.runInNewContext(src,sandbox);
const fixture=(a,b)=>({source:'Authorized fixture',metric:'Temperature',unit:'C',readings:[{at:'2026-01-01T12:00:00Z',value:a},{at:'2026-01-01T12:01:00Z',value:b}]});
const load=async(data,size=10)=>{els.file.files=[{size,text:async()=>typeof data==='string'?data:JSON.stringify(data)}];await els.file.onchange()};
(async()=>{
 els.sample.onclick();assert.match(els.view.textContent,/SYNTHETIC EXAMPLE[\s\S]*rising \(\+1 °C\)/);assert.equal(calls.length,0);
 els.pulse.onclick();assert.deepEqual(calls,[70]);
 els.export.onclick();assert.equal(links,1);assert.equal(JSON.parse(await saved.text()).provenance,'synthetic');
 await load(fixture(3,1));assert.match(els.view.textContent,/SOURCE NOT VERIFIED[\s\S]*falling \(-2 C\)/);els.pulse.onclick();assert.equal(JSON.stringify(calls[1]),'[45,55,45]');
 await load(fixture(1,1));els.pulse.onclick();assert.equal(calls.length,2);
 sandbox.navigator={};els.sample.onclick();els.pulse.onclick();assert.match(els.notice.textContent,/unavailable/);
 const impossible=fixture(1,2);impossible.readings[1].at='2026-02-30T12:00:00Z';
 const duplicate=fixture(1,2);duplicate.readings[1].at=duplicate.readings[0].at;
 for(const [input,size,err] of [[impossible,10,/Invalid calendar/],[duplicate,10,/unique timestamps/],['{',10,/Invalid JSON/],[fixture(1,2),262145,/no larger/]]){
  await load(input,size);assert.match(els.view.textContent,err);assert.equal(els.pulse.disabled,true);assert.equal(els.export.disabled,true);
 }
 let finish;els.file.files=[{size:10,text:()=>new Promise(resolve=>{finish=resolve})}];const pending=els.file.onchange();els.sample.onclick();finish(JSON.stringify(fixture(3,1)));await pending;assert.match(els.view.textContent,/SYNTHETIC EXAMPLE/);
 console.log('PASS: sample, timestamp ordering, output JSON, rising/falling/equal pulses, fallback, rejected imports, stale-read handling.');
})().catch(e=>{console.error(e);process.exitCode=1});
