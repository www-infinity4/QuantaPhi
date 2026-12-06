import {runWriterInference,WATSON_WRITER_ERRORS} from '../infinity-brain-clock/watson-writer.mjs';

// Called only through the WatsonWriter service capability. Brain keeps owner
// authorization, current repository leases, cooldown and operation receipts.
// The existing provider token stays in this Worker's environment.
export async function runWatsonWriter(env,model,options,send=fetch){
 try{
  if(!options||typeof options!=='object'||Array.isArray(options)||
   !Array.isArray(options.messages)||options.messages.length===0||options.stream===true)
   throw Error('watson_writer_invalid_request');
  const serialized=JSON.stringify(options);
  if(new TextEncoder().encode(serialized).byteLength>2_000_000)
   throw Error('watson_writer_invalid_request');
  const result=await runWriterInference({
   WATSON_WRITER_PROVIDER:'watson',
   WATSON_OWNER_AI_TOKEN:env.WATSON_OWNER_AI_TOKEN
  },model,options,send);
  return {ok:true,result};
 }catch(error){
  const code=WATSON_WRITER_ERRORS.includes(error?.message)
   ?error.message:'watson_writer_request_failed';
  return {ok:false,error:code,
   ...(code==='watson_writer_rate_limited'?{
    retryAfter:typeof error.retryAfter==='string'&&/^\d{1,10}$/.test(error.retryAfter)
     ?error.retryAfter:null
   }:{})};
 }
}
