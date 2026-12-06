const ACCOUNT='392a60022046dd9f6d11b1d4b511a2ad';

const MODELS=new Set([
 '@cf/openai/gpt-oss-20b',
 '@cf/openai/gpt-oss-120b'
]);

export const WATSON_WRITER_ERRORS=Object.freeze([
 'watson_writer_unavailable','watson_writer_model_unsupported',
 'watson_writer_invalid_request','watson_writer_invalid_response',
 'watson_writer_request_failed','watson_writer_rate_limited',
 'provider_quota_exhausted'
]);

async function runWriterService(env,model,options){
 if(!MODELS.has(model))throw Error('watson_writer_model_unsupported');
 if(typeof env.WATSON_WRITER_SERVICE?.run!=='function')
  throw Error('watson_writer_service_unavailable');
 let reply;
 try{reply=await env.WATSON_WRITER_SERVICE.run(model,options);}
 catch{throw Error('watson_writer_service_unavailable');}
 if(reply?.ok===true&&reply.result&&typeof reply.result==='object'&&!Array.isArray(reply.result))
  return reply.result;
 if(reply?.ok!==false||!WATSON_WRITER_ERRORS.includes(reply.error))
  throw Error('watson_writer_service_invalid_response');
 const error=Error(reply.error);
 if(reply.error==='watson_writer_rate_limited'){
  error.status=429;
  error.retryAfter=typeof reply.retryAfter==='string'&&/^\d{1,10}$/.test(reply.retryAfter)
   ?reply.retryAfter:null;
 }
 throw error;
}

export async function runWriterInference(
 env,model,options,send=fetch
){
 if(env.WATSON_WRITER_PROVIDER==='watson-service')
  return runWriterService(env,model,options);
 if(env.WATSON_WRITER_PROVIDER!=='watson'){
  if(env.WATSON_WRITER_PROVIDER)throw Error('watson_writer_provider_unsupported');
  return env.WRITER_AI.run(model,options);
 }

 if(!env.WATSON_OWNER_AI_TOKEN){
  throw Error('watson_writer_unavailable');
 }

 if(!MODELS.has(model)){
  throw Error('watson_writer_model_unsupported');
 }

 const response=await send(
  'https://api.cloudflare.com/client/v4/accounts/'
  +ACCOUNT+'/ai/run/'+model,
  {
   method:'POST',
   headers:{
    Authorization:'Bearer '+env.WATSON_OWNER_AI_TOKEN,
    'Content-Type':'application/json'
   },
   body:JSON.stringify(options),
   redirect:'error',
   signal:AbortSignal.timeout(90000)
  }
 );

 let data;

 try{
  data=await response.json();
 }catch{
  if(response.status!==429)throw Error('watson_writer_invalid_response');
 }

 if(response.status===429){
  const exhausted=Array.isArray(data?.errors)
   && data.errors.some(e=>
    Number(e.code)===4006
    && /daily free allocation|neurons/i.test(
     String(e.message||'')
    )
   );

  if(exhausted){
   throw Error('provider_quota_exhausted');
  }

  const error=Error('watson_writer_rate_limited');
  error.status=429;
  error.retryAfter=response.headers.get('Retry-After');
  throw error;
 }

 if(!response.ok || data.success!==true || !data.result){
  throw Error('watson_writer_request_failed');
 }

 return data.result;
}
