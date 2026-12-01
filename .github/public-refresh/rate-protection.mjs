// Public REST read gate. No credential persistence, no retries on quota exhaustion.
const API='https://api.github.com';
const repo=/^\/repos\/kenolabs11-sys\/(?:OrenvoPro|Sticker-Grab|orenvo-pdf|orderly)(?:\/languages|\/releases\?per_page=100&page=[1-5])?$/;
const discovery=/^\/users\/kenolabs11-sys\/repos\?type=owner&per_page=100&page=[1-5]$/;
export class RateLimitError extends Error {
 constructor(reason,reset=null){super('Public API rate limit: '+reason+(reset?' (reset '+new Date(reset*1000).toISOString()+')':''));this.name='RateLimitError';this.code='PUBLIC_RATE_LIMIT';}
}
const h=(r,k)=>r.headers?.get(k);
const number=v=>v!==null&&v!==undefined&&/^\d+$/.test(String(v))?Number(v):null;
export function createRestFetch({fetcher=globalThis.fetch,token=process.env.KENO_PUBLIC_READ_TOKEN||'',budget=32,reserve=5}={}){
 let remaining=null,reset=null,used=0,stopped=false,preflight=null;
 const headers={Accept:'application/vnd.github+json','X-GitHub-Api-Version':'2022-11-28','User-Agent':'KenoLabs-Public-Stats',...(token?{Authorization:'Bearer '+token}:{})};
 const limit=reason=>{stopped=true;throw new RateLimitError(reason,reset)};
 async function initialize(){
  const r=await fetcher(API+'/rate_limit',{method:'GET',headers,redirect:'error',signal:AbortSignal.timeout(15000)});
  reset=number(h(r,'x-ratelimit-reset'));
  if(r.status===429||r.status===403)limit('quota preflight refused');
  if(!r.ok)throw Error('Public API quota preflight HTTP '+r.status);
  const c=(await r.json()).resources?.core;
  if(!c||!Number.isSafeInteger(c.remaining)||c.remaining<0||!Number.isSafeInteger(c.reset))throw Error('Invalid quota response');
  remaining=c.remaining;reset=c.reset;
  if(remaining<budget+reserve)limit('insufficient remaining quota for bounded refresh');
 }
 return async function publicFetch(url,options={}){
  const u=new URL(url);
  if(u.origin!==API||u.username||u.password||u.hash||!(repo.test(u.pathname+u.search)||discovery.test(u.pathname+u.search))||(options.method&&options.method!=='GET'))throw Error('Public REST endpoint outside allowlist');
  if(stopped)limit('refresh already stopped');
  await (preflight??=initialize());
  if(used>=budget||remaining<=reserve)limit('request budget exhausted');
  used++;remaining--;
  const r=await fetcher(url,{method:'GET',headers,redirect:'error',signal:AbortSignal.timeout(15000)});
  const n=number(h(r,'x-ratelimit-remaining'));if(n!==null)remaining=Math.min(remaining,n);
  reset=number(h(r,'x-ratelimit-reset'))??reset;
  if(r.status===429||(r.status===403&&(remaining===0||h(r,'retry-after'))))limit('GitHub throttled request');
  // Other 403s are permission failures, not treated as quota or retried.
  return r;
 };
}
