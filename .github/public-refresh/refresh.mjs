// Public profile refresh. Fetch and validate all data before modifying any output.
import {collect} from './public-intelligence.mjs';
import {collectCalendar} from './public-calendar.mjs';
import {render,renderProjects} from './render-intelligence.mjs';
import {renderMobile} from './render-profile-mobile.mjs';
import {renderPulse} from './render-pulse.mjs';
import {readFileSync,writeFileSync,lstatSync,renameSync,unlinkSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import {join} from 'node:path';
const root=fileURLToPath(new URL('../../',import.meta.url));
const read=p=>readFileSync(join(root,p),'utf8').replace(/\r\n/g,'\n');
const [s,c]=await Promise.all([collect(),collectCalendar()]);
const total=k=>s.projects.reduce((a,p)=>a+p[k],0);
const outputs=new Map();
for(const theme of ['dark','light'])for(const live of [true,false]){
 const suffix='-'+theme+(live?'':'-static')+'.svg';
 for(const [name,svg] of [['public',render(s,theme,live)],['projects',renderProjects(s,theme,live)],['public-mobile',renderMobile('assets/intelligence/public',s,theme,live)],['projects-mobile',renderMobile('assets/intelligence/projects',s,theme,live)],['contributions',renderPulse(c,theme,false,live)],['contributions-mobile',renderPulse(c,theme,true,live)]])outputs.set('assets/intelligence/'+name+suffix,svg);
}
for(const [p,v] of outputs){
 if(!v.startsWith('<svg xmlns="http://www.w3.org/2000/svg"')||!v.trimEnd().endsWith('</svg>')||/<script|<foreignObject|<image|<!DOCTYPE|<!ENTITY|@import|javascript:|\bon[a-z]+\s*=|https?:\/\/(?!www\.w3\.org\/2000\/svg")|\b(?:xlink:)?href\s*=/i.test(v)||Buffer.byteLength(v)>40000)throw Error('Unsafe SVG '+p);
 for(const m of v.matchAll(/url\s*\(\s*([^)]*)\)/gi))if(!/^#[A-Za-z][A-Za-z0-9_-]*$/.test(m[1]))throw Error('External SVG reference');
}
for(const p of ['README.md','STATIC.md']){
 let md=read(p);
 const replace=(re,v)=>{if(!re.test(md))throw Error('Missing README field '+p);md=md.replace(re,v)};
 replace(/\d+ selected projects \/ \d+ stars \/ \d+ published releases \/ \d+ forks/,s.projects.length+' selected projects / '+total('stars')+' stars / '+total('releases')+' published releases / '+total('forks')+' forks');
 replace(/alt="Four selected public projects:[^"]*"/,'alt="Four selected public projects: '+total('stars')+' stars, '+total('releases')+' published releases, '+total('forks')+' forks. Release history, not commit activity."');
 replace(/alt="OrenvoPro:[^"]*"/,'alt="'+s.projects.map(p=>p.name+': '+p.stars+' stars, '+p.releases+' releases').join('; ')+'"');
 replace(/alt="\d+ publicly visible contributions in the last year, \d+ active days\."/, 'alt="'+c.total+' publicly visible contributions in the last year, '+c.activeDays+' active days."');
 outputs.set(p,md);
}
if(outputs.size!==26)throw Error('Unexpected refresh output count');
for(const [p] of outputs){const f=join(root,p);if(!lstatSync(f).isFile()||lstatSync(f).isSymbolicLink())throw Error('Invalid output '+p)}
for(const [p,v] of outputs){const f=join(root,p),tmp=f+'.tmp';try{writeFileSync(tmp,v,'utf8');renameSync(tmp,f)}finally{try{unlinkSync(tmp)}catch{}}}
console.log('Public-only refresh complete: '+c.total+' contributions; '+outputs.size+' approved outputs.');
