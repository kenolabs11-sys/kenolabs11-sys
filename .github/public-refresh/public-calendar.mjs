// Publicly visible calendar only; may include anonymized private activity already visible to visitors.
import {PROJECTS,OWNER} from './public-intelligence.mjs';
import {createRestFetch} from './rate-protection.mjs';
const DAY=86400000,fail=(ok,msg)=>{if(!ok)throw Error(msg)},nat=n=>Number.isSafeInteger(n)&&n>=0,iso=t=>new Date(t).toISOString().slice(0,10);
const exact=(o,k)=>o&&typeof o==='object'&&!Array.isArray(o)&&Object.keys(o).sort().join('|')===k.slice().sort().join('|');
const nameOK=n=>typeof n==='string'&&/^[A-Za-z0-9_.-]{1,100}$/.test(n)&&!['.','..'].includes(n);
function dayNumber(d){fail(typeof d==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(d),'Invalid date');const t=Date.parse(d+'T00:00:00Z');fail(Number.isFinite(t)&&iso(t)===d,'Invalid date');return t}
export function validateCalendar(s){
 fail(exact(s,['schema','scope','days','total','activeDays'])&&s.schema===1&&s.scope==='public-visible-profile-calendar','Calendar schema');
 fail(Array.isArray(s.days)&&s.days.length>=365&&s.days.length<=373,'Incomplete calendar');
 let prev,total=0,active=0;
 for(const d of s.days){fail(exact(d,['date','level','count'])&&nat(d.level)&&d.level<=4&&nat(d.count)&&(d.level===0)===(d.count===0),'Invalid calendar cell');const t=dayNumber(d.date);if(prev!==undefined)fail(t-prev===DAY,'Calendar gap or duplicate');else fail(new Date(t).getUTCDay()===0,'Unexpected calendar alignment');prev=t;total+=d.count;active+=Number(d.count>0)}
 fail(nat(total)&&s.total===total&&s.activeDays===active,'Calendar aggregate mismatch');return s;
}
function attrs(tag){return Object.fromEntries([...tag.matchAll(/\b([a-z][a-z0-9-]*)="([^"]*)"/gi)].map(m=>[m[1],m[2]]))}
export function parseCalendar(html,now=new Date()){
 fail(typeof html==='string'&&html.length<2_000_000,'Calendar response size');
 const cells=new Map(),tips=new Map();
 for(const m of html.matchAll(/<td\b[^>]*>/gi)){const a=attrs(m[0]);if(!a.class?.split(/\s+/).includes('ContributionCalendar-day'))continue;fail(/^contribution-day-component-\d+-\d+$/.test(a.id)&&/^[0-4]$/.test(a['data-level'])&&!cells.has(a.id),'Invalid calendar markup');cells.set(a.id,{date:a['data-date'],level:Number(a['data-level'])})}
 for(const m of html.matchAll(/<tool-tip\b([^>]*)>([^<]*)<\/tool-tip>/gi)){const a=attrs(m[1]);if(!cells.has(a.for))continue;const v=m[2].trim().match(/^(No|[0-9]+(?:,[0-9]{3})*) contributions? on .+\.$/);fail(v&&!tips.has(a.for),'Invalid calendar tooltip');tips.set(a.for,v[1]==='No'?0:Number(v[1].replace(/,/g,'')))}
 fail(cells.size===tips.size,'Missing tooltip');
 const days=[...cells].map(([id,d])=>({...d,count:tips.get(id)})).sort((a,b)=>a.date.localeCompare(b.date));
 const s=validateCalendar({schema:1,scope:'public-visible-profile-calendar',days,total:days.reduce((a,d)=>a+d.count,0),activeDays:days.filter(d=>d.count>0).length});
 const end=dayNumber(days.at(-1).date),today=dayNumber(iso(now));fail(end<=today+DAY&&end>=today-DAY,'Calendar stale or future');return s;
}
const headers={'User-Agent':'KenoLabs-Public-Stats','Accept-Language':'en-US'};
export async function collectCalendar(fetcher=fetch){const r=await fetcher('https://github.com/users/'+OWNER+'/contributions',{headers,redirect:'error',signal:AbortSignal.timeout(20000)});fail(r.ok,'Calendar HTTP '+r.status);return parseCalendar(await r.text())}
export function validateDiscovery(s){
 fail(exact(s,['schema','scope','repositories'])&&s.schema===1&&s.scope==='public-repository-discovery'&&Array.isArray(s.repositories)&&s.repositories.length<=500,'Discovery schema');
 const seen=new Set();for(const r of s.repositories){fail(exact(r,['name','fork','status'])&&nameOK(r.name)&&typeof r.fork==='boolean'&&!seen.has(r.name.toLowerCase()),'Discovery row');seen.add(r.name.toLowerCase());fail(r.status===(PROJECTS.includes(r.name)?'selected':r.fork?'fork-excluded':'pending-review'),'Discovery status')};return s
}
export async function discover(fetcher=createRestFetch({budget:5})){
 const repositories=[];let complete=false;
 for(let page=1;page<=5;page++){const r=await fetcher('https://api.github.com/users/'+OWNER+'/repos?type=owner&per_page=100&page='+page,{headers:{...headers,Accept:'application/vnd.github+json'},redirect:'error',signal:AbortSignal.timeout(20000)});fail(r.ok,'Discovery HTTP '+r.status);const rows=await r.json();fail(Array.isArray(rows)&&rows.length<=100,'Discovery response');
 for(const p of rows){fail(nameOK(p.name)&&p.full_name===OWNER+'/'+p.name&&p.owner?.login===OWNER&&p.private===false&&p.visibility==='public'&&typeof p.fork==='boolean','Discovery visibility or identity');repositories.push({name:p.name,fork:p.fork,status:PROJECTS.includes(p.name)?'selected':p.fork?'fork-excluded':'pending-review'})}
 if(rows.length<100){complete=true;break}}
 fail(complete,'Discovery pagination bound');return validateDiscovery({schema:1,scope:'public-repository-discovery',repositories:repositories.sort((a,b)=>a.name.localeCompare(b.name,'en'))})
}
