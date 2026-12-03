import {githubStarCoinBackup} from './starcoin-backup.mjs';
import {digest, randomToken} from './vault.mjs';
import {PROVIDERS, authorizeConnection} from './authorization.mjs';

async function completionStep(stage,operation){
 try{return await operation();}catch(error){if(error&&typeof error==='object'&&!error.connectionStage)error.connectionStage=stage;throw error;}
}
// Storage must implement Durable Object transactional get/put/delete. This
// service is called only after a host authenticates its user and session.
// No public fetch router is exported until that host integration is verified.
export class ConsentService {
  constructor({storage, vault, adapters, now = Date.now}) {
    this.storage = storage; this.vault = vault; this.adapters = adapters; this.now = now;
  }
  async namespace(userId) {
    if (typeof userId !== 'string' || !userId || userId.length > 256) throw Error('authentication_required');
    return 'user:' + await digest(userId) + ':';
  }
  async session(sessionId) {
    if (typeof sessionId !== 'string' || !sessionId || sessionId.length > 512) throw Error('session_required');
    return digest(sessionId);
  }
  async start({userId, sessionId, provider, actions, walletDeviceVerified}) {
    const prefix = await this.namespace(userId), sessionHash = await this.session(sessionId);
    if (!Object.hasOwn(this.adapters, provider) || !Object.hasOwn(PROVIDERS, provider)) throw Error('provider_not_configured');
    if (!Array.isArray(actions) || actions.length > 20 || actions.some(a => !PROVIDERS[provider].actions.includes(a))) throw Error('unsupported_action');
    const adapter = this.adapters[provider], state = randomToken(), verifier = randomToken();
    const authorizationUrl = adapter.authorization({state, challenge:await digest(verifier), actions});
    const key = prefix + 'state:' + await digest(state);
    await this.storage.transaction(async tx => {
      const limitKey = prefix+'consent-rate', limit = await tx.get(limitKey);
      const recent = limit && limit.until > this.now() ? limit : {count:0,until:this.now()+60000};
      if (recent.count >= 10) throw Error('too_many_requests');
      for(const kind of ['state:','handoff-receipt:','google-return:','cloudflare-return:']){
        const records=await tx.list({prefix:prefix+kind,limit:64});
        for(const [recordKey,value] of records)if(value.expiresAt<=this.now())await tx.delete(recordKey);
      }
      await tx.put(limitKey,{...recent,count:recent.count+1});
      const generation = await tx.get(prefix + 'generation:' + provider) || 0;
      const record = {userId, sessionHash, provider, verifier, actions:[...new Set(actions)], walletDeviceVerified:walletDeviceVerified===true, expiresAt:this.now()+300000, generation};
      await tx.put(key, {...await this.vault.seal(record,key),expiresAt:record.expiresAt});
    });
    return {provider, authorizationUrl, expiresIn:300};
  }
  // Cross-browser handoff is stored only in the wallet owner's Durable Object.
  // No OAuth code is returned to a browser status poll.
  async handoff({userId,provider,state,code,error}) {
    const prefix=await this.namespace(userId);
    if(!Object.hasOwn(PROVIDERS,provider)||typeof state!=='string'||!/^[A-Za-z0-9_-]{43}$/.test(state))
      throw Error('callback_invalid');
    if(code!==undefined&&(typeof code!=='string'||!code||code.length>4096))
      throw Error('callback_invalid');
    const key=prefix+'state:'+await digest(state),handoffKey=prefix+'handoff:'+await digest(state);
    return completionStep('handoff_transaction',()=>this.storage.transaction(async tx=>{
      const sealed=await completionStep('handoff_read',()=>tx.get(key));
      if(!sealed)throw Error('state_invalid_or_used');
      const pending=await completionStep('handoff_decrypt',()=>this.vault.open(sealed,key));
      if(pending.provider!==provider||pending.userId!==userId||pending.expiresAt<=this.now())
        throw Error('state_invalid_or_used');
      const incoming={code:code||null,error:error?'provider_declined':null};
      const existing=await completionStep('handoff_read',()=>tx.get(handoffKey));
      if(existing){
        // Chrome may repeat the exact callback after redirect/recovery.
        // Accept only an identical, previously sealed payload; never replace
        // a one-use authorization code with a different one.
        const saved=await completionStep('handoff_decrypt',()=>this.vault.open(existing,handoffKey));
        if(saved.code===incoming.code && saved.error===incoming.error)
          return {received:true,duplicate:true};
        throw Error('callback_already_received');
      }
      const encrypted=await completionStep('handoff_encrypt',()=>this.vault.seal(incoming,handoffKey));
      await completionStep('handoff_store',()=>tx.put(handoffKey,{...encrypted,expiresAt:pending.expiresAt}));
      if((provider==='google'||provider==='cloudflare')&&incoming.code){
        // A different Android tab can recover the most recent received return
        // only by proving the same wallet and session that started Google OAuth.
        const recoveryKey=prefix+provider+'-return:'+pending.sessionHash;
        const recovery=await completionStep('handoff_encrypt',()=>this.vault.seal({state},recoveryKey));
        await completionStep('handoff_store',()=>tx.put(recoveryKey,{...recovery,expiresAt:pending.expiresAt}));
      }
      return {received:true};
    }));
  }
  async resumeGoogleHandoff(identity) {
    return this.resumeProviderHandoff(identity,'google');
  }
  async resumeCloudflareHandoff(identity) {
    return this.resumeProviderHandoff(identity,'cloudflare');
  }
  async resumeProviderHandoff({userId,sessionId},provider) {
    if(provider!=='google'&&provider!=='cloudflare')throw Error('provider_not_configured');
    const key=await this.namespace(userId)+provider+'-return:'+await this.session(sessionId);
    const saved=await completionStep('handoff_read',()=>this.storage.get(key));
    if(!saved||saved.expiresAt<=this.now())return {status:'missing'};
    const {state}=await completionStep('handoff_decrypt',()=>this.vault.open(saved,key));
    return this.finishHandoff({userId,sessionId,provider,state});
  }
  async handoffStatus({userId,sessionId,provider,state}) {
    const prefix=await this.namespace(userId),sessionHash=await this.session(sessionId);
    if(!Object.hasOwn(PROVIDERS,provider)||typeof state!=='string'||!/^[A-Za-z0-9_-]{43}$/.test(state))
      throw Error('callback_invalid');
    const hash=await digest(state),key=prefix+'state:'+hash,handoffKey=prefix+'handoff:'+hash;
    const receiptKey=prefix+'handoff-receipt:'+hash;
    const sealedReceipt=await this.storage.get(receiptKey);
    if(sealedReceipt){
      const receipt=await this.vault.open(sealedReceipt,receiptKey);
      if(receipt.userId!==userId||receipt.sessionHash!==sessionHash||receipt.provider!==provider)
        throw Error('callback_session_mismatch');
      if(receipt.expiresAt<=this.now())return {status:'expired'};
      // A cached success must never outlive disconnect, token removal, or
      // a replacement connection revision. It is recovery, not authority.
      const current=await this.storage.get(prefix+'connection:'+receipt.account?.id);
      if(current?.userId!==userId||current.provider!==provider||
         current.status!=='connected'||!current.credentialRef||
         current.revision!==receipt.connectionRevision||
         current.expiresAt<=this.now()||
         !(await this.storage.get(current.credentialRef)))return {status:'expired'};
      return {status:'connected',account:receipt.account};
    }
    const sealed=await this.storage.get(key);
    if(!sealed){
      // The first finish request consumes the OAuth state before exchanging
      // the provider code. During that network request, another poll must
      // not report an expired sign-in. This marker is session-bound and
      // contains no provider code or access token.
      const inflight=await this.storage.get(prefix+'handoff-inflight:'+hash);
      if(!inflight)return {status:'expired'};
      if(inflight.userId!==userId||inflight.sessionHash!==sessionHash||inflight.provider!==provider)
        throw Error('callback_session_mismatch');
      return {status:inflight.expiresAt>this.now()?'pending':'expired'};
    }
    const pending=await this.vault.open(sealed,key);
    if(pending.userId!==userId||pending.sessionHash!==sessionHash||pending.provider!==provider)
      throw Error('callback_session_mismatch');
    if(pending.expiresAt<=this.now())return {status:'expired'};
    const arrival=await this.storage.get(handoffKey);
    if(!arrival)return {status:'pending'};
    const handoff=await this.vault.open(arrival,handoffKey);
    if(handoff.error)return {status:'declined'};
    return {status:'received'};
  }
  async finishHandoff(input) {
    const {userId,sessionId,provider,state}=input;
    const status=await completionStep('handoff_read',()=>this.handoffStatus(input));
    if(status.status!=='received')return status;
    const sessionHash=await this.session(sessionId);
    const prefix=await this.namespace(userId);
    const key=prefix+'handoff:'+await digest(state);
    const encrypted=await completionStep('handoff_read',()=>this.storage.get(key));
    if(!encrypted)return {status:'pending'};
    const received=await completionStep('handoff_decrypt',()=>this.vault.open(encrypted,key));
    if(!received.code)throw Error('callback_invalid');
    const inflightKey=prefix+'handoff-inflight:'+await digest(state);
    await completionStep('handoff_store',()=>this.storage.transaction(async tx=>{
      const previous=await tx.get(inflightKey);
      if(previous&&(previous.userId!==userId||previous.sessionHash!==sessionHash||previous.provider!==provider))
        throw Error('callback_session_mismatch');
      await tx.put(inflightKey,{userId,sessionHash,provider,expiresAt:this.now()+300000});
    }));
    // The storage contract exposes transactional delete, not a top-level
    // delete method. Erase the sealed callback even if token exchange fails.
    try {
      const account=await this.complete({userId,sessionId,provider,state,code:received.code});
      // A lost Android HTTP response must not force a second provider login.
      // Persist a sealed, session-bound completion receipt before returning.
      const receiptKey=prefix+'handoff-receipt:'+await digest(state);
      const receipt={userId,sessionHash,provider,account,expiresAt:this.now()+300000};
      await completionStep('receipt_store',()=>this.storage.transaction(async tx=>{
        const current=await tx.get(prefix+'connection:'+account.id);
        if(current?.userId!==userId||current.provider!==provider||
           current.status!=='connected'||!current.credentialRef||
           current.expiresAt<=this.now()||!(await tx.get(current.credentialRef)))
          throw Error('connection_cancelled');
        receipt.connectionRevision=current.revision;
        const sealedReceipt=await completionStep('receipt_seal',()=>this.vault.seal(receipt,receiptKey));
        await tx.put(receiptKey,{...sealedReceipt,expiresAt:receipt.expiresAt});
        await tx.delete(inflightKey);
      }));
      return {status:'connected',account};
    } catch(error) {
      if(error?.message==='state_invalid_or_used') {
        // Two authenticated polls may race to consume one callback. The
        // winner alone exchanges the provider code; the loser should keep
        // polling rather than surface a false sign-in failure.
        const recovered=await this.handoffStatus(input);
        if(recovered.status==='connected'||recovered.status==='pending')return recovered;
        if(recovered.status==='expired')return {status:'pending'};
      }
      // An exchange or receipt failure is terminal for this consumed state.
      // Only the racing loser keeps the marker while the winner completes.
      await this.storage.transaction(async tx=>{await tx.delete(inflightKey);});
      throw error;
    } finally {
      await this.storage.transaction(async tx=>{await tx.delete(key);});
    }
  }
  async complete({userId, sessionId, provider, state, code}) {
    const prefix = await this.namespace(userId), sessionHash = await this.session(sessionId);
    if (typeof state !== 'string' || !/^[A-Za-z0-9_-]{43}$/.test(state) || typeof code !== 'string' || !code || code.length > 4096) throw Error('callback_invalid');
    const key = prefix + 'state:' + await digest(state);
    const record = await completionStep('state',()=>this.storage.transaction(async tx => {
      const encrypted = await tx.get(key);
      if (!encrypted) throw Error('state_invalid_or_used');
      const pending = await this.vault.open(encrypted, key);
      if (pending.userId !== userId || pending.provider !== provider || pending.sessionHash !== sessionHash) throw Error('callback_session_mismatch');
      if (pending.expiresAt <= this.now()) { await tx.delete(key); return null; }
      await tx.delete(key); // Atomic consume before any provider network call.
      return pending;
    }));
    if (!record) throw Error('state_expired');
    const adapter = Object.hasOwn(this.adapters, provider) && this.adapters[provider];
    if (!adapter) throw Error('provider_not_configured');
    const value = await completionStep('exchange',()=>adapter.exchange({code, verifier:record.verifier, actions:record.actions}));
    if (!value.subject || !value.accessToken || !Number.isFinite(value.expiresIn) || value.expiresIn <= 0 || !Array.isArray(value.grantedActions)) throw Error('provider_response_invalid');
    const id = await digest(provider + ':' + value.subject), connectionKey = prefix + 'connection:' + id;
    const credentialKey = prefix + 'credential:' + id;
    const connection = {id, userId, provider, providerSubject:value.subject, label:String(value.label || value.subject),
      verifiedEmail:provider==='google'&&typeof value.verifiedEmail==='string'?value.verifiedEmail:null,
      credentialRef:credentialKey, status:'connected', expiresAt:this.now()+value.expiresIn*1000,
      grantedActions:value.grantedActions.filter(a => record.actions.includes(a)), walletDeviceVerified:record.walletDeviceVerified===true,
      revision:randomToken(), updatedAt:this.now()};
    const ciphertext = await completionStep('seal',()=>this.vault.seal({accessToken:value.accessToken, refreshToken:value.refreshToken || null}, credentialKey));
    await completionStep('store',()=>this.storage.transaction(async tx => {
      if ((await tx.get(prefix + 'generation:' + provider) || 0) !== record.generation) throw Error('connection_cancelled');
      await tx.put(connectionKey, connection); await tx.put(credentialKey, ciphertext);
    }));
    return publicConnection(connection);
  }
  async cloudflareAccounts({userId,id}) {
    return this.withCredential({userId,id,provider:'cloudflare',action:'account.read'},
      async (accessToken)=>this.adapters.cloudflare.accounts({accessToken}));
  }
  async selectCloudflareAccount({userId,id,accountId}) {
    if(typeof accountId!=='string'||!/^[a-f0-9]{32}$/.test(accountId))
      throw Error('cloudflare_account_invalid');
    // Never bind an arbitrary account supplied by chat or page JavaScript.
    // Confirm membership directly against this wallet's Cloudflare token.
    const listing=await this.cloudflareAccounts({userId,id});
    const chosen=listing.accounts.find(account=>account.id===accountId);
    if(!chosen)throw Error('cloudflare_account_not_authorized');
    const prefix=await this.namespace(userId),key=prefix+'connection:'+id;
    const existing=await this.storage.get(key);
    if(existing?.userId!==userId||existing.provider!=='cloudflare'||existing.status!=='connected')
      throw Error('connection_not_verified');
    await this.storage.transaction(async tx=>{
      const current=await tx.get(key);
      if(current?.revision!==existing.revision||current.status!=='connected')
        throw Error('connection_cancelled');
      await tx.put(prefix+'cloudflare:selected:'+id,{
        userId,connectionId:id,accountId:chosen.id,name:chosen.name,
        connectionRevision:current.revision,selectedAt:this.now()});
    });
    return {account:{id:chosen.id,name:chosen.name},
      storageReady:false,status:'account_selected_not_provisioned'};
  }
  async githubRepositories({userId,id,test=false}) {
    const prefix=await this.namespace(userId);
    if(typeof id!=='string'||!/^[A-Za-z0-9_-]{43}$/.test(id))throw Error('connection_invalid');
    const key=prefix+'connection:'+id;
    let record=await this.storage.get(key);
    if(record?.userId!==userId||record.provider!=='github'||record.status!=='connected')throw Error('connection_not_verified');
    if(record.expiresAt<=this.now()+30000){await this.refresh({userId,id});record=await this.storage.get(key);}
    if(!record?.credentialRef||!this.adapters.github?.repositories)throw Error('provider_not_configured');
    const encrypted=await this.storage.get(record.credentialRef);if(!encrypted)throw Error('credential_unavailable');
    const credential=await this.vault.open(encrypted,record.credentialRef);
    const result=test?await this.adapters.github.connectionTest({accessToken:credential.accessToken}):await this.adapters.github.repositories({accessToken:credential.accessToken});
    const current=await this.storage.get(key);
    if(current?.status!=='connected'||current.revision!==record.revision)throw Error('connection_cancelled');
    return result;
  }
  /* The only mutable backup destination per account is the verified first
   * private GitHub repository explicitly chosen by that account. */
  async starCoinBackup({userId,id,repository,snapshot,mode='write'}) {
    const prefix=await this.namespace(userId);
    if(typeof id!=='string'||!/^[A-Za-z0-9_-]{43}$/.test(id))throw Error('connection_invalid');
    if(typeof repository!=='string'||!/^[-A-Za-z0-9_.]+\/[-A-Za-z0-9_.]+$/.test(repository))
      throw Error('backup_repository_invalid');
    if(!snapshot||!snapshot.data||typeof snapshot.hash!=='string')throw Error('backup_invalid_request');
    const accountKey=prefix+'starcoin:chosen-repository',key=prefix+'connection:'+id;
    let record=await this.storage.get(key);
    if(record?.userId!==userId||record.provider!=='github'||record.status!=='connected')
      throw Error('connection_not_verified');
    if(record.expiresAt<=this.now()+30000){await this.refresh({userId,id});record=await this.storage.get(key);}
    if(!record.credentialRef||!this.adapters.github?.repositories)throw Error('provider_not_configured');
    const selected=await this.storage.get(accountKey);
    if(selected&&selected.repository!==repository)throw Error('backup_repository_already_selected');
    if(mode==='verify'&&!selected)throw Error('backup_not_configured');
    const encrypted=await this.storage.get(record.credentialRef);
    if(!encrypted)throw Error('credential_unavailable');
    const credential=await this.vault.open(encrypted,record.credentialRef);
    const verified=await this.adapters.github.repositories({accessToken:credential.accessToken});
    const eligible=verified.repositories?.find(repo=>repo.name===repository&&repo.private===true&&repo.permissions.write===true);
    if(!eligible)throw Error('github_private_write_not_verified');
    // Repository authority comes from GitHub's installation, not the model,
    // a typed URL, a provider login alone, or the platform owner's token.
    const leaseKey=prefix+'starcoin:backup-lease',lease=randomToken();
    if(mode==='write')await this.storage.transaction(async tx=>{
      const active=await tx.get(leaseKey),bound=await tx.get(accountKey),
        automatic=await tx.get(prefix+'starcoin:auto-repository'),
        creating=await tx.get(prefix+'starcoin:auto-create-lease');
      if(bound&&bound.repository!==repository)throw Error('backup_repository_already_selected');
      if(automatic&&automatic.repository!==repository)throw Error('backup_repository_already_selected');
      if(active?.expiresAt>this.now()||creating?.expiresAt>this.now())throw Error('backup_in_progress');
      await tx.put(leaseKey,{lease,repository,expiresAt:this.now()+90000});
    });
    try {
    const result=await githubStarCoinBackup({token:credential.accessToken,repository,snapshot,mode});
    const current=await this.storage.get(key);
    if(current?.status!=='connected'||current.revision!==record.revision)
      throw Error('connection_cancelled');
    if(mode==='write'&&!selected){
      await this.storage.transaction(async tx=>{
        const exists=await tx.get(accountKey);
        if(exists&&exists.repository!==repository)throw Error('backup_repository_already_selected');
        if(!exists)await tx.put(accountKey,{repository,connectionId:id,createdAt:this.now()});
      });
    }
    if(mode==='write'){
      const previous=await this.storage.get(prefix+'starcoin:last-backup');
      const commit=result.commit||(previous?.repository===repository&&previous?.hash===snapshot.hash?previous.commit:null);
      await this.storage.put(prefix+'starcoin:last-backup',{
        repository,hash:snapshot.hash,commit:commit||null,status:result.status,at:this.now()});
    }
    return result;
    }catch(error){
      if(['backup_mismatch_review_required','backup_account_mismatch_review_required',
          'backup_malformed_review_required'].includes(error?.message))
        await this.storage.put(prefix+'starcoin:review',{
          repository,reason:error.message,at:this.now(),status:'owner_review_required'});
      throw error;
    }finally{
      if(mode==='write')await this.storage.transaction(async tx=>{
        if((await tx.get(leaseKey))?.lease===lease)await tx.delete(leaseKey);
      });
    }
  }
  // Stage 3: one-time, account-owned private GitHub repository, created
  // automatically only after BOTH GitHub and Cloudflare OAuth were approved.
  // Do not confuse the GitHub account with authority to move wallet balances.
  async autoStarCoinBootstrap({userId,snapshot}) {
    const prefix=await this.namespace(userId);
    if(!snapshot?.data||typeof snapshot.hash!=='string')throw Error('backup_invalid_request');
    const accounts=await this.gateStatus({userId});
    const valid=x=>x?.status==='connected'&&Number.isFinite(x.expiresAt)&&x.expiresAt>this.now()+30000;
    const github=accounts.find(x=>x.provider==='github'&&valid(x));
    const cloudflare=accounts.find(x=>x.provider==='cloudflare'&&valid(x)&&
      ['account.read','projects.build','ledger.read'].every(a=>x.grantedActions?.includes(a)));
    if(!github||!cloudflare)throw Error('backup_both_provider_authorizations_required');
    const githubKey=prefix+'connection:'+github.id;
    let record=await this.storage.get(githubKey);
    if(record?.userId!==userId||record.provider!=='github'||!/^[1-9]\d{0,19}$/.test(record.providerSubject||'')||
       record.status!=='connected'||!record.credentialRef||!valid(record))
      throw Error('connection_not_verified');
    const cloudflareRecord=await this.storage.get(prefix+'connection:'+cloudflare.id);
    if(record.walletDeviceVerified!==true||cloudflareRecord?.walletDeviceVerified!==true||
       cloudflareRecord.userId!==userId||cloudflareRecord.provider!=='cloudflare'||!valid(cloudflareRecord)||
       !cloudflareRecord.providerSubject||!cloudflareRecord.credentialRef||
       !['account.read','projects.build','ledger.read'].every(a=>cloudflareRecord.grantedActions?.includes(a)))
      throw Error('backup_wallet_provider_reauthorization_required');
    const cloudflareKey=prefix+'connection:'+cloudflare.id;
    const checkProviders=async storage=>{
      const currentGithub=await storage.get(githubKey),currentCloudflare=await storage.get(cloudflareKey);
      if(currentGithub?.revision!==record.revision||!valid(currentGithub)||
         currentCloudflare?.revision!==cloudflareRecord.revision||!valid(currentCloudflare))
        throw Error('connection_cancelled');
    };
    const autoKey=prefix+'starcoin:auto-repository';
    const selectedKey=prefix+'starcoin:chosen-repository';
    let provisioned=await this.storage.get(autoKey);
    const selected=await this.storage.get(selectedKey);
    if(provisioned&&provisioned.githubSubject!==record.providerSubject)
      throw Error('backup_account_mismatch_review_required');
    if(provisioned&&selected&&provisioned.repository!==selected.repository)
      throw Error('backup_repository_already_selected');
    if(!provisioned&&selected){
      throw Error('backup_repository_already_selected');
    }
    if(!provisioned){
      if(!this.adapters.github?.createOwnedPrivateLedgerRepository)
        throw Error('provider_not_configured');
      const leaseKey=prefix+'starcoin:auto-create-lease',lease=randomToken();
      await this.storage.transaction(async tx=>{
        await checkProviders(tx);
        const existing=await tx.get(autoKey),currentLease=await tx.get(leaseKey),
          active=await tx.get(prefix+'starcoin:backup-lease'),bound=await tx.get(selectedKey);
        if(existing)throw Error('backup_in_progress');
        if(currentLease?.expiresAt>this.now()||active?.expiresAt>this.now()||bound)throw Error('backup_in_progress');
        await tx.put(leaseKey,{lease,expiresAt:this.now()+120000});
      });
      try{
        // Derive a pseudonymous, stable name from verified internal account ID.
        const nameHash=await crypto.subtle.digest('SHA-256',new TextEncoder().encode('infinity-github-backup-v1:'+userId));
        const repositoryName='infinity-wallet-backup-'+
          Array.from(new Uint8Array(nameHash).slice(0,8),n=>n.toString(16).padStart(2,'0')).join('');
        const ciphertext=await this.storage.get(record.credentialRef);
        if(!ciphertext)throw Error('credential_unavailable');
        const credential=await this.vault.open(ciphertext,record.credentialRef);
        const created=await this.adapters.github.createOwnedPrivateLedgerRepository({
          accessToken:credential.accessToken,expectedSubject:record.providerSubject,repositoryName});
        provisioned={repository:created.repository,repositoryId:created.repositoryId,
          githubSubject:record.providerSubject,connectionId:github.id,createdAt:this.now(),
          source:'created_private'};
        await this.storage.transaction(async tx=>{
          await checkProviders(tx);
          const currentLease=await tx.get(leaseKey),existing=await tx.get(autoKey),bound=await tx.get(selectedKey);
          if(currentLease?.lease!==lease||currentLease.expiresAt<=this.now()||existing)
            throw Error('backup_in_progress');
          if(bound&&bound.repository!==provisioned.repository)
            throw Error('backup_repository_already_selected');
          await tx.put(autoKey,provisioned);
        });
      }finally{
        await this.storage.transaction(async tx=>{
          if((await tx.get(leaseKey))?.lease===lease)await tx.delete(leaseKey);
        });
      }
    }
    const verification=await this.githubRepositories({userId,id:github.id});
    const installed=verification.repositories?.find(x=>x.name===provisioned.repository&&
      x.id===provisioned.repositoryId&&x.private===true&&x.permissions?.write===true);
    if(!installed)return {status:'needs_github_app_repository_installation',
      repository:provisioned.repository,private:true,coverage:'starcoins_pilot'};
    await checkProviders(this.storage);
    const result=await this.starCoinBackup({
      userId,id:github.id,repository:provisioned.repository,snapshot,mode:'write'});
    const last=await this.storage.get(prefix+'starcoin:last-backup');
    const commit=result.commit||((last?.hash===snapshot.hash)?last.commit:null);
    return {status:result.status,repository:provisioned.repository,private:true,
      hash:snapshot.hash,commit:commit||null,
      coverage:'starcoins_pilot',receiptCount:snapshot.data.receipts.length};
  }
  async autoStarCoinStatus({userId}) {
    const prefix=await this.namespace(userId);
    const [repository,last,review]=await Promise.all([
      this.storage.get(prefix+'starcoin:auto-repository'),
      this.storage.get(prefix+'starcoin:last-backup'),
      this.storage.get(prefix+'starcoin:review')]);
    if(!repository)return {status:'not_created',coverage:'starcoins_pilot'};
    if(review?.repository===repository.repository)
      return {status:'owner_review_required',repository:repository.repository,
        coverage:'starcoins_pilot'};
    if(last?.repository!==repository.repository)
      return {status:'repository_created',repository:repository.repository,coverage:'starcoins_pilot'};
    return {status:last.status,repository:repository.repository,
      commit:last.commit||null,hash:last.hash,at:last.at,coverage:'starcoins_pilot'};
  }
  async createStarCoinRepository({userId,id}) {
    const prefix=await this.namespace(userId),key=prefix+'connection:'+id;
    if(typeof id!=='string'||!/^[A-Za-z0-9_-]{43}$/.test(id))throw Error('connection_invalid');
    if(await this.storage.get(prefix+'starcoin:chosen-repository'))
      throw Error('backup_repository_already_selected');
    let record=await this.storage.get(key);
    if(record?.userId!==userId||record.provider!=='github'||record.status!=='connected')
      throw Error('connection_not_verified');
    if(record.expiresAt<=this.now()+30000){await this.refresh({userId,id});record=await this.storage.get(key);}
    const encrypted=await this.storage.get(record.credentialRef);
    if(!encrypted)throw Error('credential_unavailable');
    const credential=await this.vault.open(encrypted,record.credentialRef);
    if(!this.adapters.github?.createPrivateBackupRepository)throw Error('provider_not_configured');
    const result=await this.adapters.github.createPrivateBackupRepository({accessToken:credential.accessToken});
    const current=await this.storage.get(key);
    if(current?.status!=='connected'||current.revision!==record.revision)throw Error('connection_cancelled');
    return result;
  }
  async disconnect({userId, id}) {
    const prefix = await this.namespace(userId);
    if (typeof id !== 'string' || !/^[A-Za-z0-9_-]{43}$/.test(id)) throw Error('connection_invalid');
    const credentials = await this.storage.transaction(async tx => {
      const key = prefix + 'connection:' + id, record = await tx.get(key);
      if (!record || record.userId !== userId) throw Error('connection_not_found');
      const credentials = record.credentialRef ? await tx.get(record.credentialRef) : null;
      await tx.put(prefix + 'generation:' + record.provider, (await tx.get(prefix + 'generation:' + record.provider) || 0)+1);
      if (record.credentialRef) await tx.delete(record.credentialRef);
      if (record.provider==='cloudflare') await tx.delete(prefix+'cloudflare:selected:'+id);
      await tx.put(key, {...record, status:'disconnected', grantedActions:[], credentialRef:null, revision:randomToken(), updatedAt:this.now()});
      return {credentials, context:record.credentialRef, provider:record.provider};
    });
    let providerRevocation = 'not_attempted';
    if (credentials.credentials && this.adapters[credentials.provider]?.revoke) {
      try {
        await this.adapters[credentials.provider].revoke(await this.vault.open(credentials.credentials, credentials.context));
        providerRevocation = 'confirmed';
      } catch { providerRevocation = 'failed'; }
    }
    return {ok:true, id, status:'disconnected', providerRevocation};
  }
  async list({userId}) {
    const prefix = await this.namespace(userId);
    const rows = await this.storage.list({prefix:prefix+'connection:', limit:100});
    return [...rows.values()].filter(r=>r.userId===userId).map(publicConnection);
  }
  // Persistent connection check after reload: stored records are scoped to
  // the verified wallet, and expired credentials are refreshed once server-side.
  // Never return OAuth credentials or trust status cached in a browser.
  async gateStatus({userId}) {
    const accounts=await this.list({userId});
    for(const record of accounts){
      if(!['github','cloudflare','google'].includes(record.provider)||
          record.status!=='connected'||record.expiresAt>this.now()+30000)continue;
      try { await this.refresh({userId,id:record.id}); }
      catch { /* A failed refresh remains visibly unverified. */ }
    }
    return this.list({userId});
  }
  async refresh({userId, id}) {
    const prefix = await this.namespace(userId);
    if (typeof id !== 'string' || !/^[A-Za-z0-9_-]{43}$/.test(id)) throw Error('connection_invalid');
    const key = prefix+'connection:'+id, lease = randomToken();
    const snapshot = await this.storage.transaction(async tx => {
      const record = await tx.get(key);
      if (!record || record.userId !== userId || record.status !== 'connected') throw Error('connection_not_verified');
      if (record.refreshLease && record.refreshLease.until > this.now()) throw Error('refresh_in_progress');
      const encrypted = await tx.get(record.credentialRef);
      if (!encrypted) throw Error('credential_unavailable');
      await tx.put(key, {...record, refreshLease:{id:lease, until:this.now()+60000}});
      return {record, encrypted};
    });
    const {record} = snapshot, adapter = this.adapters[record.provider];
    let tokens;
    try {
      const old = await this.vault.open(snapshot.encrypted, record.credentialRef);
      if (!old.refreshToken || !adapter?.refresh) throw Error('reconnect_required');
      tokens = await adapter.refresh({refreshToken:old.refreshToken, actions:record.grantedActions});
      if (!tokens.accessToken || !Number.isFinite(tokens.expiresIn) || tokens.expiresIn <= 0 || !Array.isArray(tokens.grantedActions)) throw Error('provider_response_invalid');
      const encrypted = await this.vault.seal({accessToken:tokens.accessToken, refreshToken:tokens.refreshToken || old.refreshToken},record.credentialRef);
      const result = await this.storage.transaction(async tx => {
        const current = await tx.get(key);
        if (current?.status !== 'connected' || current.revision !== record.revision || current.refreshLease?.id !== lease) throw Error('connection_cancelled');
        const updated = {...current, revision:randomToken(), refreshLease:null, expiresAt:this.now()+tokens.expiresIn*1000,
          grantedActions:record.grantedActions.filter(a=>tokens.grantedActions.includes(a)), updatedAt:this.now()};
        await tx.put(record.credentialRef,encrypted); await tx.put(key,updated);
        return publicConnection(updated);
      });
      return result;
    } catch (error) {
      await this.storage.transaction(async tx => {
        const current = await tx.get(key);
        if (current?.revision === record.revision && current.refreshLease?.id === lease) {
          // A refresh may have rotated remotely even if its response was lost.
          // Do not retry an old single-use token after an ambiguous failure.
          await tx.put(key,{...current,status:'reconnect_required',refreshLease:null,updatedAt:this.now()});
        }
      });
      if (tokens && adapter?.revoke) try { await adapter.revoke(tokens); } catch { /* local disconnect remains authoritative */ }
      throw Error(error.message === 'connection_cancelled' ? 'connection_cancelled' : 'reconnect_required');
    }
  }
  async withCredential({userId, id, provider, action}, operation) {
    const prefix = await this.namespace(userId);
    if (typeof id !== 'string' || !/^[A-Za-z0-9_-]{43}$/.test(id)) throw Error('connection_invalid');
    const key = prefix+'connection:'+id;
    let record = await this.storage.get(key);
    // Only refresh after verifying tenant, provider and granted action.
    const check = authorizeConnection({userId,provider,action,connection:record,now:this.now()});
    if (!check.ok && check.reason !== 'refresh_required') throw Error(check.reason);
    if (!record?.grantedActions?.includes(action)) throw Error('consent_required');
    if (record.expiresAt <= this.now()+30000) {
      await this.refresh({userId,id}); record = await this.storage.get(key);
    }
    const authorized = authorizeConnection({userId,provider,action,connection:record,now:this.now()});
    if (!authorized.ok) throw Error(authorized.reason);
    const encrypted = await this.storage.get(record.credentialRef);
    if (!encrypted) throw Error('credential_unavailable');
    const tokens = await this.vault.open(encrypted,record.credentialRef);
    const result = await operation(tokens.accessToken,record);
    const current = await this.storage.get(key);
    if (current?.status !== 'connected' || current.revision !== record.revision) throw Error('connection_cancelled');
    return result;
  }
}
export function publicConnection(record) {
  return {id:record.id, provider:record.provider, label:record.label, status:record.status,
    grantedActions:[...record.grantedActions], expiresAt:record.expiresAt,
    // Record modification is not a live provider probe or permission receipt.
    updatedAt:Number.isFinite(record.updatedAt)?record.updatedAt:null};
}
