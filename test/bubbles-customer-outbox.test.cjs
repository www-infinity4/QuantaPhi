const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const source=fs.readFileSync('cloud-wallet-client.js','utf8');
function fixture(fetcher){
 const values=new Map(),storage={get length(){return values.size},key:i=>[...values.keys()][i],getItem:k=>values.get(k)||null,setItem:(k,v)=>values.set(k,v),removeItem:k=>values.delete(k)};
 const scope={localStorage:storage,ENDPOINT:'https://wallet.test',findDeviceToken:()=> 'sq_fixture',resolveDeviceToken:async()=> '',fetch:fetcher,AbortController,setTimeout,clearTimeout,CustomEvent:class{constructor(type,options){this.type=type;this.detail=options.detail}},global:{dispatchEvent(){}},read:(key,fallback)=>{try{return JSON.parse(storage.getItem(key))??fallback}catch{return fallback}}};
 vm.createContext(scope);vm.runInContext(source.slice(source.indexOf("const BIT_OUTBOX="),source.indexOf("global.addEventListener?.('online'")),scope);
 return {scope,values,seed(v){storage.setItem('infinity_pending_bit_vouchers_v2:'+v.packet.receiptId,JSON.stringify({voucher:v,retryAfter:0,attempts:0}))}};
}
const voucher=i=>({packet:{receiptId:'bb_'+i.toString(16).padStart(64,'0')},signature:'a'.repeat(64)});
const proof=v=>Response.json({ok:true,asset:'BUBBLE_BIT',receiptId:v.packet.receiptId,creditId:v.packet.receiptId,amount:1});
test('five rejected vouchers do not starve a later customer and a network failure does not abort independent entries',async()=>{
 const f=fixture(async(url,init)=>{const v=JSON.parse(init.body),id=parseInt(v.packet.receiptId.slice(-2),16);if(id===1)throw Error('offline');return id<=5?Response.json({ok:false},{status:403}):proof(v)});
 for(let i=1;i<=6;i++)f.seed(voucher(i));
 await f.scope.retryBitVouchers();assert.equal(f.values.size,6);
 await f.scope.retryBitVouchers();assert.equal(f.values.size,5);assert.ok(!f.values.has('infinity_pending_bit_vouchers_v2:'+voucher(6).packet.receiptId));
});
test('enqueue during delivery retains the independently stored voucher',async()=>{
 let release;const f=fixture(async(url,init)=>{const v=JSON.parse(init.body);if(v.packet.receiptId===voucher(1).packet.receiptId)await new Promise(resolve=>release=resolve);return proof(v)});
 f.seed(voucher(1));const pending=f.scope.retryBitVouchers();await f.scope.queueBitVoucher(voucher(2));release();await pending;
 assert.equal(f.values.size,1);assert.ok(f.values.has('infinity_pending_bit_vouchers_v2:'+voucher(2).packet.receiptId));
 await f.scope.retryBitVouchers();assert.equal(f.values.size,0);
});

test('legacy WebView without AbortSignal.timeout delivers a signed voucher and signals only matching proof',async()=>{
 const events=[];
 const f=fixture(async(url,init)=>{
  assert.equal(init.signal.aborted,false);
  return proof(voucher(8));
 });
 f.scope.global.dispatchEvent=e=>events.push(e.type);
 await f.scope.queueBitVoucher(voucher(7));
 assert.equal(f.values.size,1);
 assert.deepEqual(events,[]);
 await f.scope.queueBitVoucher(voucher(8));
 assert.deepEqual(events,['bubbles:bit-credit']);
 assert.equal(f.values.size,1);
});
