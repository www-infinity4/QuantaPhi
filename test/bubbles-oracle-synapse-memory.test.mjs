import test from 'node:test';
import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {mkdtempSync,rmSync,readFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import path from 'node:path';
import {conversationMemory} from '../workers/infinity-brain-clock/conversation-memory.mjs';
import {categorizeRepository} from '../workers/infinity-brain-clock/oracle-synapse-memory.mjs';

const sqlRunner=[
 'import sqlite3,json,sys',
 'db=sqlite3.connect(sys.argv[1]);db.row_factory=sqlite3.Row',
 'rows=[]',
 'for sql,args in json.loads(sys.argv[2]):',
 ' r=db.execute(sql,args);rows.append([dict(x) for x in r.fetchall()])',
 'db.commit();print(json.dumps(rows))'
].join('\n');
function database(file){
 const run=xs=>JSON.parse(execFileSync('python3',['-c',sqlRunner,file,JSON.stringify(xs)],{encoding:'utf8'}));
 const prepare=sql=>({sql,args:[],bind(...args){this.args=args;return this;},
  async run(){run([[sql,this.args]]);return{};},
  async all(){return{results:run([[sql,this.args]])[0]};},
  async first(){return run([[sql,this.args]])[0][0]||null;}});
 return{prepare,async batch(xs){run(xs.map(x=>[x.sql,x.args]));}};
}
test('Oracle Synapse saves confirmed repository-scoped nodes and traverses links',async()=>{
 const dir=mkdtempSync(path.join(tmpdir(),'oracle-synapse-')),file=path.join(dir,'brain.sqlite'),db=database(file);
 try{
  assert.deepEqual(categorizeRepository('www-infinity4/Radio-Clubhouse'),
    {category:'audio-electronics',derived:true});
  const a={mode:'synapse-save',confirmed:true,id:'mem_audio000001',
   repository:'www-infinity4/Radio-Clubhouse',
   title:'Radio playback pauses when screen turns off',
   summary:'Owner requests a reliable background playback implementation.',
   source:'conversation:chat_music_session_0001'};
  const b={mode:'synapse-save',confirmed:true,id:'mem_android0001',
   repository:'www-infinity4/QuantaPhi',
   category:'software',title:'Android foreground playback',summary:'Use verified platform behavior and test screen-off playback.',
   source:'conversation:chat_music_session_0001'};
  const saved=await conversationMemory(db,'owner-one',a);
  assert.equal(saved.category,'audio-electronics');
  assert.equal(saved.categoryInferred,true);
  await conversationMemory(db,'owner-one',b);
  assert.equal((await conversationMemory(db,'owner-one',{mode:'synapse-link',confirmed:true,from:a.id,to:b.id,relation:'related'})).status,'linked');
  await conversationMemory(db,'owner-one',{...a,summary:'Updated owner-confirmed summary.'});
  await conversationMemory(db,'owner-one',{mode:'synapse-link',confirmed:true,from:a.id,to:b.id,relation:'related'});
  assert.equal((await db.prepare('SELECT COUNT(*) AS n FROM bubbles_synapse_nodes WHERE owner=? AND id=?').bind('owner-one',a.id).first()).n,1);
  assert.equal((await db.prepare('SELECT COUNT(*) AS n FROM bubbles_synapse_edges WHERE owner=? AND from_id=? AND to_id=?').bind('owner-one',a.id,b.id).first()).n,1);
  const result=await conversationMemory(database(file),'owner-one',{mode:'synapse-query',query:'Radio playback'});
  assert.equal(result.nodes.length,1);
  assert.equal(result.nodes[0].repository,a.repository);
  assert.equal(result.nodes[0].summary,'Updated owner-confirmed summary.');
  assert.equal(result.links[0].to_id,b.id);
  assert.equal((await conversationMemory(db,'another-owner',{mode:'synapse-query',query:'Radio'})).nodes.length,0);
  await assert.rejects(()=>conversationMemory(db,'another-owner',{
   mode:'synapse-link',confirmed:true,from:a.id,to:b.id,relation:'related'}),/memory_link_target_not_found/);
  await assert.rejects(()=>conversationMemory(db,'owner-one',{...a,confirmed:false}),/memory_owner_confirmation_required/);
  await assert.rejects(()=>conversationMemory(db,'owner-one',{...a,id:'wrong-id'}),/memory_id_invalid/);
 }finally{rmSync(dir,{recursive:true,force:true});}
});
test('owner chat backfill uses named thread instead of misfiling into legacy',async()=>{
 const dir=mkdtempSync(path.join(tmpdir(),'bubbles-backfill-')),db=database(path.join(dir,'brain.sqlite'));
 try{
  const id='chat_synced_thread_00001';
  await conversationMemory(db,'owner',{mode:'sessions-create',sessionId:id,title:'New conversation'});
  await conversationMemory(db,'owner',{sessionId:id,messages:[{
   id:'message_recovered_0001',role:'user',text:'From the APK, fix the radio.',at:123456
  }]});
  const selected=await conversationMemory(db,'owner',{mode:'sessions-get',sessionId:id});
  assert.deepEqual(selected.messages.map(x=>x.text),['From the APK, fix the radio.']);
  const folders=await conversationMemory(db,'owner',{mode:'sessions-list'});
  assert.ok(!folders.sessions.some(x=>x.id==='legacy-history'));
 }finally{rmSync(dir,{recursive:true,force:true});}
});
test('owner connection does not import unowned local threads automatically',()=>{
 const ui=readFileSync('bubbles-ai.js','utf8');
 const start=ui.indexOf('async function connectOwner(){');
 const end=ui.indexOf('// Provider OAuth changes',start);
 assert.ok(start>0&&end>start);
 const connect=ui.slice(start,end);
 assert.doesNotMatch(connect,/syncCloudFolder\(/);
 assert.match(connect,/pendingLocalImportThread=activeThread/);
 assert.match(ui,/Import this device chat/);
 assert.match(ui,/ownerThreadApproved\(m\.sessionId\)/);
 assert.match(ui,/await verifyCloudFolder\(id,snapshot,ownerAtStart,ownerAuthorizationAtStart\)/);
 assert.match(ui,/conversationApi\('sessions-get',id\)/);
 assert.match(ui,/current conversation synchronized/);
 assert.match(ui,/other local chats remain on this device/);
 assert.match(ui,/chatsMessage\.setAttribute\('role','status'\)/);
 assert.match(ui,/chatsMessage\.setAttribute\('aria-live','polite'\)/);
 assert.match(ui,/if\(returnFocus\)chatsMessage\.focus\(\)/);
 assert.match(ui,/clean\.length;i\+=10/);
 assert.doesNotMatch(ui,/One-time pairing saved · history syncs automatically/);
});

test('unapproved local turns are not submitted to the owner archive',async()=>{
 const source=readFileSync('bubbles-ai.js','utf8');
 const start=source.indexOf('async function currentOwnerContext(query){');
 const end=source.indexOf('async function sharedVoice(claim=false){',start);
 assert.ok(start>0&&end>start);
 const implementation=source.slice(start,end);
 const create=new Function('options',`
  let currentBitContext=null,currentSubmittedMessage=null,embedded=false,ownerReady=true;
  let ownerHeaders={Authorization:'owner-token'};
  const activeThread=options.thread,keepChat=true;
  const ownerSyncApprovedThreads=new Map(options.approved?[[options.thread,ownerHeaders.Authorization]]:[]);
  const ownerThreadApproved=id=>!!ownerReady&&!!ownerHeaders?.Authorization&&ownerSyncApprovedThreads.get(id)===ownerHeaders.Authorization;
  const window=options.rotate?{QuantaCloudConnection:{resolveDeviceToken:async()=>{ownerHeaders.Authorization='other-owner-token';return 'wallet-token'}}}:{};
  const BRAIN='https://brain.invalid';
  let calls=0;
  const bubblesFetch=async(_url,init)=>{calls++;options.body=JSON.parse(init.body);return {ok:true,json:async()=>({ok:true})}};
  ${implementation}
  return {currentOwnerContext,body:()=>options.body,calls:()=>calls};
 `);
 const thread='chat_local_history_0002';
 const local=create({thread,approved:false});
 await local.currentOwnerContext('new local request');
 assert.deepEqual(local.body().messages,[]);
 assert.equal(local.body().submittedMessageId,undefined);
 assert.equal(local.body().bitContext,false);
 const approved=create({thread,approved:true});
 await approved.currentOwnerContext('approved request');
 assert.equal(approved.body().messages[0].text,'approved request');
 assert.equal(approved.body().messages[0].sessionId,thread);
 const switched=create({thread,approved:true,rotate:true});
 await switched.currentOwnerContext('must not cross owners');
 assert.equal(switched.calls(),0,'a token rotation invalidates approval before submission');
});

test('bearer rotation offers explicit re-import for the active local thread',()=>{
 const source=readFileSync('bubbles-ai.js','utf8');
 const start=source.indexOf('const ownerThreadApproved=id=>');
 const end=source.indexOf('let voiceResumeWanted',start);
 assert.ok(start>0&&end>start);
 const implementation=source.slice(start,end);
 const create=new Function('options',`
  const activeThread=options.thread,messages=options.messages;
  const ownerReady=true,ownerHeaders={Authorization:'new-owner-token'};
  const ownerSyncApprovedThreads=new Map([[options.thread,'previous-owner-token']]);
  let pendingLocalImportThread='';
  const importLocalChat={hidden:true,disabled:true},chatsPanel={open:false},chatsMessage={textContent:''};
  ${implementation}
  return {ownerThreadApproved,pending:()=>pendingLocalImportThread,button:importLocalChat,panel:chatsPanel,message:chatsMessage};
 `);
 const thread='chat_local_history_0004';
 const app=create({thread,messages:[{sessionId:thread,text:'retained local copy'}]});
 assert.equal(app.ownerThreadApproved(thread),false);
 assert.equal(app.pending(),thread);
 assert.equal(app.button.hidden,false);
 assert.equal(app.button.disabled,false);
 assert.equal(app.panel.open,true);
 assert.match(app.message.textContent,/Import this device chat/);
});

test('folder save does not dispatch with a bearer rotated during verification',async()=>{
 const source=readFileSync('bubbles-ai.js','utf8');
 const start=source.indexOf('async function conversationApi(');
 const end=source.indexOf('async function syncCloudFolder(',start);
 assert.ok(start>0&&end>start);
 const implementation=source.slice(start,end);
 const create=new Function('options',`
  let ownerHeaders={Authorization:'owner-token'},dispatched=0;
  const ownerGuard={ownerHeaders,authorization:ownerHeaders.Authorization};
  const verifiedOwnerHeaders=async()=>{
   if(options.rotate)ownerHeaders.Authorization='rotated-owner-token';
   return ownerHeaders;
  };
  const bubblesFetch=async()=>{dispatched++;return {ok:true,json:async()=>({ok:true})}};
  const FOLDER_API='https://brain.invalid/history';
  ${implementation}
  return {save:()=>conversationApi('sessions-save','chat_local_history_0003',{messages:[]},ownerGuard),
   dispatched:()=>dispatched};
 `);
 const rotated=create({rotate:true});
 await assert.rejects(()=>rotated.save(),/owner_connection_changed/);
 assert.equal(rotated.dispatched(),0);
 const stable=create({rotate:false});
 await stable.save();
 assert.equal(stable.dispatched(),1);
});

test('explicit device-thread import verifies readback and remains owner-bound',async()=>{
 const source=readFileSync('bubbles-ai.js','utf8');
 const start=source.indexOf('async function verifyCloudFolder(');
 const end=source.indexOf('importLocalChat.addEventListener',start);
 assert.ok(start>0&&end>start);
 const implementation=source.slice(start,end);
 const create=new Function('options',`
  let ownerReady=true,ownerHeaders={Authorization:'owner-token'};
  let pendingLocalImportThread=options.thread,activeThread=options.thread;
  const keepChat=true,embedded=false,nativeOverlay=true;
  const messages=options.messages,ownerSyncApprovedThreads=new Map(),memoryAck=new Set(),memoryPending=new Map();
  const ownerThreadApproved=id=>!!ownerReady&&!!ownerHeaders?.Authorization&&ownerSyncApprovedThreads.get(id)===ownerHeaders.Authorization;
  const approveOwnerThread=id=>{if(ownerReady&&ownerHeaders?.Authorization)ownerSyncApprovedThreads.set(id,ownerHeaders.Authorization)};
  const MEMORY_OUTBOX='outbox',importLocalChat={disabled:false,hidden:false};
  let focused=false;
  const chatsMessage={textContent:'',focus:()=>{focused=true}},linkStatus={textContent:''};
  const document={activeElement:importLocalChat};
  const save=()=>true;
  const conversationApi=async()=>options.response;
  const syncCloudFolder=async(id,items)=>{
   options.uploads=(options.uploads||0)+items.length;
   if(options.changeOwner)ownerHeaders={Authorization:'other-owner-token'};
   return options.uploadResult!==false;
  };
  const refreshConversationFolders=async()=>options.folderResult!==false;
  const sharedMemory=async()=>true;
  ${implementation}
  return {importCurrentConversation,approved:()=>ownerThreadApproved(options.thread),
   button:importLocalChat,status:()=>chatsMessage.textContent,focused:()=>focused};
 `);
 const thread='chat_local_history_0001';
 const messages=[{id:'local-message-0001',role:'user',text:'private local message'}];
 const success=create({thread,messages,response:{session:{id:thread},messages:[...messages]}});
 assert.equal(await success.importCurrentConversation(),true);
 assert.equal(success.approved(),true);
 assert.match(success.status(),/imported and verified/);
 assert.equal(success.button.hidden,true);
 assert.equal(success.focused(),true,'focus moves to the live status after the import button is hidden');
 const mismatch=create({thread,messages,response:{session:{id:thread},messages:[]}});
 assert.equal(await mismatch.importCurrentConversation(),false);
 assert.equal(mismatch.button.hidden,false);
 const switched=create({thread,messages,response:{session:{id:thread},messages:[...messages]},changeOwner:true});
 assert.equal(await switched.importCurrentConversation(),false,'owner switch prevents verified completion');
 assert.doesNotMatch(switched.status(),/imported and verified/);
});

test('backfill sends each retained message in a bounded batch and stops on owner switch',async()=>{
 const source=readFileSync('bubbles-ai.js','utf8');
 const start=source.indexOf('async function syncCloudFolder(id,items,expectedOwner=');
 const end=source.indexOf('async function verifyCloudFolder(',start);
 assert.ok(start>0&&end>start);
 const implementation=source.slice(start,end);
 const create=new Function('save',`
  let ownerReady=true,keepChat=true,embedded=false;
  const ownerSyncApprovedThreads=new Map();
  let ownerHeaders={Authorization:'Bearer ownerA'};
  ownerSyncApprovedThreads.set('chat_'+ 'a'.repeat(32),ownerHeaders.Authorization);
  ownerSyncApprovedThreads.set('chat_'+ 'b'.repeat(32),ownerHeaders.Authorization);
  const ownerThreadApproved=id=>!!ownerReady&&!!ownerHeaders?.Authorization&&ownerSyncApprovedThreads.get(id)===ownerHeaders.Authorization;
  const chatsMessage={textContent:''};
  const conversationApi=(...args)=>save(...args);
  ${implementation}
  return {syncCloudFolder,changeOwner:()=>{ownerHeaders={Authorization:'Bearer ownerB'}}};
 `);
 const msgs=Array.from({length:23},(_,i)=>({id:'message'+i,role:'user',text:'test '+i,at:i+1}));
 const batches=[];
 const good=create(async(mode,id,extra)=>{assert.equal(mode,'sessions-save');batches.push(extra.messages.length);return {ok:true}});
 assert.equal(await good.syncCloudFolder('chat_'+ 'a'.repeat(32),msgs),true);
 assert.deepEqual(batches,[10,10,3]);
 assert.equal(await good.syncCloudFolder('chat_'+ 'c'.repeat(32),msgs),false,'unapproved local threads stay on this device');
 assert.equal(await good.syncCloudFolder('chat_'+ 'a'.repeat(32),[]),false,'empty chats are not sync receipts');
 let switched=null,saves=0;
 switched=create(async()=>{saves++;if(saves===1)switched.changeOwner();return {ok:true}});
 assert.equal(await switched.syncCloudFolder('chat_'+ 'b'.repeat(32),msgs),false);
 assert.equal(saves,1,'owner switch must block later batches');
});
