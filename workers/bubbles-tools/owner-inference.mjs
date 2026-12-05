const ACCOUNT='392a60022046dd9f6d11b1d4b511a2ad';
const MODELS=new Set(['@cf/openai/gpt-oss-20b','@cf/openai/gpt-oss-120b']);
const ORIGINS=new Set(['https://quantaphi.org','https://www.quantaphi.org','https://www-infinity4.github.io']);
function blockedInference(env){
 const scoped=Object.create(env);
 Object.defineProperty(scoped,'AI',{
  enumerable:true,
  value:{async run(){
   const error=Error('owner_inference_unavailable');
   error.code='owner_inference_unavailable';
   throw error;
  }}
 });
 return scoped;
}

export async function selectOwnerInference(request,env,send=fetch){
 if(request.method!=='POST'||!['/v1/assist','/v1/intent'].includes(new URL(request.url).pathname)||!ORIGINS.has(request.headers.get('Origin')))return env;
 const auth=request.headers.get('Authorization')||'';
 if(!auth)return env;
 if(!/^Bearer .{1,256}$/.test(auth)||
    !env.WATSON_OWNER_AI_TOKEN||!env.BRAIN)
  return blockedInference(env);
 try{
  const verified=await env.BRAIN.fetch(new Request('https://brain.internal/owner/inference-check',{method:'POST',headers:{Authorization:auth}}));
  if(verified.status!==204){
   if(verified.status!==404)return blockedInference(env);
   const legacy=await env.BRAIN.fetch(new Request(
    'https://brain.internal/work/autopilot/status',
    {method:'GET',headers:{Authorization:auth},
     redirect:'error'}
   ));
   if(legacy.status!==200)return blockedInference(env);
   const proof=await legacy.json();
   if(proof?.ok!==true||
      proof.source!=='cloudflare-durable-object'||
      proof.notAnApproval!==true)return blockedInference(env);
  }
 }catch{return blockedInference(env);}
 const adapter={async run(model,options){
  if(!MODELS.has(model))return env.AI.run(model,options);
  const response=await send(`https://api.cloudflare.com/client/v4/accounts/${ACCOUNT}/ai/run/${model}`,{method:'POST',headers:{Authorization:'Bearer '+env.WATSON_OWNER_AI_TOKEN,'Content-Type':'application/json'},body:JSON.stringify(options),signal:AbortSignal.timeout(90000),redirect:'error'});
  let data;try{data=await response.json()}catch{
   if(response.status!==429)throw Error('watson_ai_invalid_response');
  }
  // An HTTP throttle can contain HTML rather than the provider's JSON envelope.
  // Preserve it before parsing failures can turn it into a retryable outage.
  if(response.status===429){
   const exhausted=Array.isArray(data?.errors)&&
    data.errors.some(error=>Number(error?.code)===4006);
   const error=Error(exhausted?'watson_ai_daily_limit':'watson_ai_rate_limited');
   error.code=exhausted?4006:'provider_rate_limited';
   error.status=429;
   error.retryAfter=response.headers.get('Retry-After');
   throw error;
  }
  if(!response.ok||data.success!==true||!data.result){const e=Error('watson_ai_request_failed');e.code=data.errors?.[0]?.code;throw e;}
  return data.result;
 }};
 const scoped=Object.create(env);Object.defineProperty(scoped,'AI',{value:adapter,enumerable:true});return scoped;
}
