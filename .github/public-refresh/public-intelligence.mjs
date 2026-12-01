// P06: anonymous, allowlisted public GitHub metrics. No tokens, raw responses or private data persisted.
import {createRestFetch,RateLimitError} from './rate-protection.mjs';
export const OWNER='kenolabs11-sys';
export const PROJECTS=Object.freeze(['OrenvoPro','Sticker-Grab','orenvo-pdf','orderly']);
const BASE='https://api.github.com';
const isoDay=/^\d{4}-\d{2}-\d{2}$/;
const monthPattern=/^\d{4}-(0[1-9]|1[0-2])$/;
const languagePattern=/^[A-Za-z0-9][A-Za-z0-9 .+#_()-]{0,39}$/;
const natural=n=>Number.isSafeInteger(n)&&n>=0;
const plain=x=>x!==null&&typeof x==='object'&&!Array.isArray(x);
const guard=(ok,msg)=>{if(!ok)throw new Error(msg)};
const keys=(o,expected)=>plain(o)&&Object.keys(o).sort().join('|')===expected.slice().sort().join('|');
export function monthsFor(day){
 guard(typeof day==='string'&&isoDay.test(day),'Invalid date');
 const d=new Date(day+'T00:00:00Z');
 guard(Number.isFinite(d.getTime())&&d.toISOString().slice(0,10)===day,'Invalid date');
 return Array.from({length:12},(_,i)=>new Date(Date.UTC(d.getUTCFullYear(),d.getUTCMonth()-11+i,1)).toISOString().slice(0,7));
}
export function transport(fetcher=createRestFetch()){
 return async function request(repo,part='',page=1){
  guard(PROJECTS.includes(repo),'Repository outside allowlist');
  guard(['','releases','languages'].includes(part),'Endpoint outside allowlist');
  guard(Number.isInteger(page)&&page>=1&&page<=5,'Page outside bound');
  const url=BASE+'/repos/'+OWNER+'/'+repo+(part?'/'+part:'')+(part==='releases'?'?per_page=100&page='+page:'');
  let r;
  try{r=await fetcher(url,{method:'GET',headers:{Accept:'application/vnd.github+json','X-GitHub-Api-Version':'2022-11-28','User-Agent':'KenoLabs-Public-Stats'},redirect:'error',signal:AbortSignal.timeout(15000)})}catch(e){if(e instanceof RateLimitError)throw e;throw new Error('Public API unavailable: '+repo+'/'+part)}
  guard(r.ok,'Public API HTTP '+r.status+': '+repo+'/'+part);
  return r.json();
 };
}
function verifyRepo(repo,r){
 guard(plain(r)&&r.full_name===OWNER+'/'+repo&&r.owner?.login===OWNER&&r.private===false&&r.visibility==='public'&&r.fork===false,'Public identity/visibility gate failed: '+repo);
 guard(natural(r.stargazers_count)&&natural(r.forks_count),'Invalid public counters: '+repo);
 return {stars:r.stargazers_count,forks:r.forks_count};
}
export function validate(snapshot){
 guard(keys(snapshot,['schema','asOf','scope','projects','months','languages']),'Unexpected snapshot schema');
 guard(snapshot.schema===1&&snapshot.scope==='selected-public-projects','Unexpected scope');
 const months=monthsFor(snapshot.asOf);
 guard(Array.isArray(snapshot.months)&&snapshot.months.length===12&&snapshot.months.every((m,i)=>keys(m,['month','releases'])&&m.month===months[i]&&natural(m.releases)),'Invalid monthly data');
 guard(Array.isArray(snapshot.projects)&&snapshot.projects.length===PROJECTS.length,'Invalid projects');
 for(const [i,p] of snapshot.projects.entries()){
  guard(keys(p,['name','stars','forks','releases','prereleases'])&&p.name===PROJECTS[i]&&['stars','forks','releases','prereleases'].every(k=>natural(p[k]))&&p.prereleases<=p.releases,'Invalid project row');
 }
 guard(Array.isArray(snapshot.languages)&&snapshot.languages.length<=100,'Invalid language list');
 const seen=new Set();
 for(const l of snapshot.languages){guard(keys(l,['name','bytes'])&&typeof l.name==='string'&&languagePattern.test(l.name)&&natural(l.bytes)&&l.bytes>0&&!seen.has(l.name),'Invalid language row');seen.add(l.name)}
 guard(snapshot.months.reduce((s,m)=>s+m.releases,0)<=snapshot.projects.reduce((s,p)=>s+p.releases,0),'Monthly releases exceed total');
 return snapshot;
}
export async function collect(request=transport(), day=new Date().toISOString().slice(0,10)){
 const months=monthsFor(day).map(month=>({month,releases:0})),projects=[],languages=new Map();
 const cutoff=new Date(day+'T23:59:59.999Z').getTime();
 // Gate every selected project before requesting subordinate endpoints.
 for(const repo of PROJECTS)verifyRepo(repo,await request(repo));
 for(const repo of PROJECTS){
  const found=new Set();let releases=0,prereleases=0,finished=false;
  for(let page=1;page<=5;page++){
   const rows=await request(repo,'releases',page);
   guard(Array.isArray(rows)&&rows.length<=100,'Invalid release page: '+repo);
   for(const r of rows){
    guard(plain(r)&&natural(r.id)&&r.draft===false&&typeof r.prerelease==='boolean'&&typeof r.published_at==='string','Invalid or nonpublic release: '+repo);
    guard(!found.has(r.id),'Duplicate release: '+repo);found.add(r.id);
    const date=new Date(r.published_at);
    guard(Number.isFinite(date.getTime())&&date.getTime()<=cutoff,'Invalid publication time: '+repo);
    releases++;if(r.prerelease)prereleases++;
    const m=months.find(x=>x.month===date.toISOString().slice(0,7));if(m)m.releases++;
   }
   if(rows.length<100){finished=true;break}
  }
  guard(finished,'Release pagination bound reached: '+repo);
  const bytes=await request(repo,'languages');
  guard(plain(bytes)&&Object.keys(bytes).length<=100,'Invalid language response: '+repo);
  for(const [name,n] of Object.entries(bytes)){
   guard(languagePattern.test(name)&&natural(n),'Invalid language metric: '+repo);
   if(n){const sum=(languages.get(name)||0)+n;guard(natural(sum),'Language overflow');languages.set(name,sum)}
  }
  projects.push({name:repo,stars:0,forks:0,releases,prereleases});
 }
 // Recheck identity/visibility immediately before accepting the snapshot.
 for(const p of projects)Object.assign(p,verifyRepo(p.name,await request(p.name)));
 return validate({schema:1,asOf:day,scope:'selected-public-projects',projects,months,languages:[...languages].map(([name,bytes])=>({name,bytes})).sort((a,b)=>b.bytes-a.bytes||a.name.localeCompare(b.name,'en'))});
}
