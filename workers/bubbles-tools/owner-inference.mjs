const ACCOUNT='392a60022046dd9f6d11b1d4b511a2ad';
const MODELS=new Set(['@cf/openai/gpt-oss-20b','@cf/openai/gpt-oss-120b']);
const ORIGINS=new Set(['https://quantaphi.org','https://www.quantaphi.org','https://www-infinity4.github.io']);
export async function selectOwnerInference(request,env,send=fetch){
 if(request.method!=='POST'||!['/v1/assist','/v1/intent'].includes(new URL(request.url).pathname)||!ORIGINS.has(request.headers.get('Origin'))||!env.WATSON_OWNER_AI_TOKEN||!env.BRAIN)return env;
 const auth=request.headers.get('Authorization')||'';
 if(!/^Bearer .{1,256}$/.test(auth))return env;
 try{
  const verified=await env.BRAIN.fetch(new Request('https://brain.internal/owner/inference-check',{method:'POST',headers:{Authorization:auth}}));
  if(verified.status!==204){
   if(verified.status!==404)return env;
   const legacy=await env.BRAIN.fetch(new Request(
    'https://brain.internal/work/autopilot/status',
    {method:'GET',headers:{Authorization:auth},
     redirect:'error'}
   ));
   if(legacy.status!==200)return env;
   const proof=await legacy.json();
   if(proof?.ok!==true||
      proof.source!=='cloudflare-durable-object'||
      proof.notAnApproval!==true)return env;
  }
 }catch{return env;}
 const adapter={async run(model,options){
  if(!MODELS.has(model))return env.AI.run(model,options);
  const response=await send(`https://api.cloudflare.com/client/v4/accounts/${ACCOUNT}/ai/run/${model}`,{method:'POST',headers:{Authorization:'Bearer '+env.WATSON_OWNER_AI_TOKEN,'Content-Type':'application/json'},body:JSON.stringify(options),signal:AbortSignal.timeout(45000),redirect:'error'});
  let data;try{data=await response.json()}catch{throw Error('watson_ai_invalid_response');}
  if(!response.ok||data.success!==true||!data.result){const e=Error('watson_ai_request_failed');e.code=data.errors?.[0]?.code;throw e;}
  return data.result;
 }};
 const scoped=Object.create(env);Object.defineProperty(scoped,'AI',{value:adapter,enumerable:true});return scoped;
}
