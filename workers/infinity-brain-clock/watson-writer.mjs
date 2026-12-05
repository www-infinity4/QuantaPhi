const ACCOUNT='392a60022046dd9f6d11b1d4b511a2ad';

const MODELS=new Set([
 '@cf/openai/gpt-oss-20b',
 '@cf/openai/gpt-oss-120b'
]);

export async function runWriterInference(
 env,model,options,send=fetch
){
 if(env.WATSON_WRITER_PROVIDER!=='watson'){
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
   signal:AbortSignal.timeout(45000)
  }
 );

 let data;

 try{
  data=await response.json();
 }catch{
  throw Error('watson_writer_invalid_response');
 }

 if(response.status===429){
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
