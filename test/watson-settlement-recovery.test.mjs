import {test} from 'node:test';
import assert from 'node:assert/strict';
import {DatabaseSync} from 'node:sqlite';

import {
    creditBubbleBit,
    readBubbleBits
} from '../workers/unified-wallet/bubble-bit-credit.mjs';

import {
    deliverBitCredit
} from '../workers/infinity-brain-clock/iteration-credit.mjs';

function database() {
    const raw = new DatabaseSync(':memory:');

    return {
        raw,
        prepare(sql) {
            function bind(...args) {
                const stmt = raw.prepare(sql);
                const numbered = /\?\d+/.test(sql);

                const params = numbered
                    ? [Object.fromEntries(
                        args.map((v,i)=>[String(i+1),v])
                      )]
                    : args;

                return {
                    run: () => stmt.run(...params),
                    first: () => stmt.get(...params) ?? null
                };
            }

            return {
                bind,
                run: () => raw.prepare(sql).run()
            };
        }
    };
}

function fixture() {
    const DB = database();
    const IDENTITY_DB = database();

    IDENTITY_DB.raw.exec(`
        CREATE TABLE accounts(id TEXT PRIMARY KEY);
        INSERT INTO accounts VALUES('test-user');
        INSERT INTO accounts VALUES('other-user');
    `);

    return {
        DB,
        IDENTITY_DB,
        BUBBLE_BITS_ENABLED: '1',
        GITS_ENABLED: '0'
    };
}

function receipt() {
    return {
        version: 1,
        source: 'brain_direct_github_v1',
        asset: 'BUBBLE_BIT',
        receiptId: 'bb_' + 'a'.repeat(64),
        userId: 'test-user',
        sessionId: 'session_001',
        contextId: 'context_001',
        criteriaKey: 'b'.repeat(64),
        tool: 'github.read_file',
        goal: 'Regression test',
        summary: 'Isolated test receipt',
        repository: 'www-infinity4/QuantaPhi',
        requestId: '123e4567-e89b-12d3-a456-426614174000',
        sourceSha: 'c'.repeat(40),
        path: 'test.mjs',
        resultStatus: 'success',
        reusePermission: 'private'
    };
}

test('Identical retry credits exactly once', async () => {
    const env = fixture();
    const r = receipt();

    assert.equal((await creditBubbleBit(env,r)).ok,true);
    assert.equal((await creditBubbleBit(env,r)).ok,true);

    const state = await readBubbleBits(env,r.userId);
    assert.equal(state.credited,1);
});

test('Changed receipt is rejected', async () => {
    const env = fixture();
    const r = receipt();

    await creditBubbleBit(env,r);

    await assert.rejects(
        creditBubbleBit(env,{...r,summary:'Changed'}),
        /bit_receipt_conflict/
    );
});

test('Different wallet cannot reuse receipt', async () => {
    const env = fixture();
    const r = receipt();

    await creditBubbleBit(env,r);

    await assert.rejects(
        creditBubbleBit(env,{...r,userId:'other-user'}),
        /bit_receipt_conflict/
    );
});

test('Disabled ledger returns null, not zero', async () => {
    const env = fixture();
    env.BUBBLE_BITS_ENABLED = '0';

    const state = await readBubbleBits(env,'test-user');
    assert.equal(state.available,false);
    assert.equal(state.credited,null);
});

test('GIT failure preserves durable Bubble Bit', async () => {
    const env = fixture();
    env.GITS_ENABLED = '1';

    const r = {...receipt(),tool:'github.commit'};

    const proof = await creditBubbleBit(env,r);
    assert.equal(proof.ok,true);
    assert.equal(proof.gitsPending,true);

    const state = await readBubbleBits(env,r.userId);
    assert.equal(state.credited,1);
});

test('Brain confirmation during GIT failure', async () => {
    const env = fixture();
    env.GITS_ENABLED = '1';
    env.BOT_WORK_SECRET = 'fixture-only';

    const r = {...receipt(),tool:'github.commit'};

    env.BOT_WALLET = {
        async fetch() {
            try {
                return Response.json(
                    await creditBubbleBit(env,r)
                );
            } catch {
                return Response.json(
                    {ok:false},
                    {status:503}
                );
            }
        }
    };

    const proof = await deliverBitCredit(env,{
        receipt:{id:r.receiptId},
        credit:r
    });

    const state = await readBubbleBits(env,r.userId);

    console.log(
        'DURABLE_BITS:',state.credited,
        'BRAIN_STATUS:',proof.status
    );

    assert.equal(state.credited,1);
    assert.equal(proof.status,'credited');
    assert.equal(proof.gitsPending,true);
});

test('Pending GIT retains retry and recovers',async()=>{
    const {retryBitCredits} =
        await import('../workers/infinity-brain-clock/iteration-credit.mjs');

    const env=fixture();
    env.GITS_ENABLED='1';
    env.BOT_WORK_SECRET='fixture-only';

    const r={...receipt(),tool:'github.commit'};
    let offline=false;

    env.BOT_WALLET={
        async fetch(){
            if(offline)throw Error('offline');
            return Response.json(
                await creditBubbleBit(env,r)
            );
        }
    };

    const map=new Map();
    const storage={
        async get(k){return map.get(k)},
        async put(k,v){map.set(k,v)},
        async delete(k){map.delete(k)},
        async list({prefix}){
            return new Map(
                [...map].filter(([k])=>
                    k.startsWith(prefix))
            );
        }
    };

    storage.transaction=async callback=>callback(storage);
    const id=r.receiptId;
    const key='bit-credit-retry:000:'+id;
    const proofKey='bit-credit-proof:'+id;

    await storage.put('record',{
        receipts:[{
            receipt:{id},
            bitCredit:r,
            bit:{status:'pending'}
        }]
    });

    await storage.put(key,{
        recordKey:'record',
        receiptId:id,
        retryAfter:0
    });

    const iteration={
        receipt:{id},
        credit:r
    };

    await retryBitCredits(storage,env);

    assert.equal(
        (await storage.get(proofKey)).status,
        'credited'
    );

    assert.equal(
        (await storage.get(proofKey)).gitsPending,
        true
    );

    function makeDue(){
        for(const [k,v] of map){
            if(k.startsWith('bit-credit-retry:'))
                map.set(k,{...v,retryAfter:0});
        }
    }

    function queued(){
        return [...map.keys()].filter(k=>
            k.startsWith('bit-credit-retry:')
        ).length;
    }

    assert.equal(queued(),1);

    offline=true;
    makeDue();
    await retryBitCredits(storage,env);

    assert.equal(queued(),1);
    assert.equal(
        (await storage.get(proofKey)).status,
        'credited'
    );

    offline=false;

    // Isolated SQLite fixture only.
    env.PRODUCTION_OWNER_ACCOUNT_ID='other-user';

    env.DB.batch=async statements=>{
        env.DB.raw.exec('BEGIN');
        try{
            for(const stmt of statements)
                stmt.run();
            env.DB.raw.exec('COMMIT');
        }catch(e){
            env.DB.raw.exec('ROLLBACK');
            throw e;
        }
    };

    env.GITS_VERIFIER={
        async fetch(){
            return Response.json({
                ok:true,
                repository:r.repository,
                sourceSha:r.sourceSha,
                evidence:{
                    files:[{
                        path:'test.mjs',
                        blobSha:'d'.repeat(40),
                        amount:2
                    }]
                }
            });
        }
    };

    makeDue();
    await retryBitCredits(storage,env);

    assert.equal(queued(),0);
    assert.equal(
        (await storage.get(proofKey)).gitsPending,
        undefined
    );

    await deliverBitCredit(env,iteration);

    assert.equal(
        (await readBubbleBits(env,r.userId)).credited,
        1
    );

    const {readProductionGits}=
        await import('../workers/unified-wallet/production-credit.mjs');

    assert.equal(
        (await readProductionGits(
            env,'other-user'
        )).balance,2
    );

    console.log(
        'BIT: 1 | GITS: 2 | RETRY: CLEARED'
    );
});

test('Completed settlement cannot be downgraded',async()=>{
 const {retainBitProof}=await import(
  '../workers/infinity-brain-clock/iteration-credit.mjs'
 );

 const data=new Map();
 let tail=Promise.resolve();

 const storage={
  get:async k=>data.get(k),
  put:async(k,v)=>data.set(k,structuredClone(v)),
  transaction(fn){
   const next=tail.then(()=>fn(storage));
   tail=next.catch(()=>{});
   return next;
  }
 };

 const id=receipt().receiptId;
 const complete={
  status:'credited',
  asset:'BUBBLE_BIT',
  receiptId:id,
  creditId:id,
  amount:1
 };

 const pending={...complete,gitsPending:true};

 await Promise.all([
  retainBitProof(storage,id,complete),
  retainBitProof(storage,id,pending)
 ]);

 await retainBitProof(storage,id,{
  status:'pending',amount:0,receiptId:id
 });

 assert.deepEqual(
  await storage.get('bit-credit-proof:'+id),
  complete
 );
});
