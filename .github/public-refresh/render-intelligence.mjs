// P06: deterministic SVG generation from a strict, sanitized public snapshot.
import {validate} from './public-intelligence.mjs';
const palettes={
 dark:{bg:'#101116',panel:'#181b23',line:'#343641',ink:'#f3f1ee',muted:'#b1b2bb',accent:'#f34d5d',soft:'#73313d',dim:'#262a34',cyan:'#70d9bf'},
 light:{bg:'#f3f0e9',panel:'#e9e5dd',line:'#cbc3b8',ink:'#262524',muted:'#625e58',accent:'#bd2437',soft:'#da8e97',dim:'#ded8ce',cyan:'#137c65'}
};
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&apos;'}[c]));
const rect=(x,y,w,h,fill,stroke='none',r=6,extra='')=>'<rect x="'+x+'" y="'+y+'" width="'+w+'" height="'+h+'" rx="'+r+'" fill="'+fill+'" stroke="'+stroke+'" '+extra+'/>';
const tx=(x,y,s,fill,size=12,more='')=>'<text x="'+x+'" y="'+y+'" fill="'+fill+'" font-size="'+size+'" '+more+'>'+esc(s)+'</text>';
const format=n=>Intl.NumberFormat('en-US',{notation:n>=100000?'compact':'standard',maximumFractionDigits:1}).format(n);
const css='text{font-family:Arial,Helvetica,sans-serif}.mono{font-family:Consolas,monospace}.glint{animation:glint 10s ease-in-out infinite}.pulse{animation:pulse 10s ease-in-out infinite}.bar{animation:bar 10s ease-in-out infinite;transform-box:fill-box;transform-origin:center bottom}@keyframes glint{0%,100%{opacity:0;transform:translateX(-22px)}35%{opacity:.55}65%{opacity:0;transform:translateX(80px)}}@keyframes pulse{0%,100%{opacity:.55}50%{opacity:1}}@keyframes bar{0%,100%{opacity:.8}50%{opacity:1}}@media(prefers-reduced-motion:reduce){*{animation:none!important}}';
export function render(snapshot,theme,live){
 const s=validate(snapshot),t=palettes[theme];if(!t)throw Error('Unknown theme');
 const total=k=>s.projects.reduce((sum,p)=>sum+p[k],0);
 const max=Math.max(1,...s.months.map(m=>m.releases));
 const metrics=[['SELECTED REPOS',s.projects.length],['PUBLIC STARS',total('stars')],['PUBLIC FORKS',total('forks')],['PUBLISHED RELEASES',total('releases')]];
 let body=rect(0,0,960,356,t.bg,'none',12)+rect(.5,.5,959,355,'none',t.line,12)+
 tx(934,45,'UTC '+s.asOf,t.muted,12,'text-anchor="end" class="mono"')+
 tx(26,45,'Overview',t.ink,27,'font-weight="700"');
 metrics.forEach(([label,n],i)=>{const x=26+i*230;body+=rect(x,77,218,65,t.panel,t.line,7)+rect(x+11,87,18,2,t.accent,'none',1)+tx(x+11,103,label,t.muted,10,'letter-spacing=".5"')+tx(x+11,131,format(n),t.ink,24,'font-weight="700"')});
 body+=rect(26,154,908,166,t.panel,t.line,8)+tx(40,175,'PUBLISHED RELEASES / LAST 12 MONTHS',t.muted,11,'letter-spacing=".7"');
 const base=282;
 for(let i=0;i<3;i++){const y=base-i*32;body+='<path d="M43 '+y+'H917" stroke="'+t.line+'" stroke-width=".8"/>'}
 s.months.forEach((m,i)=>{const x=53+i*73,h=m.releases?Math.max(3,76*m.releases/max):0;
 body+=rect(x,198,42,84,t.dim,'none',3)+(h?rect(x,base-h,42,h,t.accent,'none',3,'class="bar"'):'')+tx(x+21,base-h-5,m.releases,t.ink,10,'text-anchor="middle"')+tx(x+21,298,m.month.slice(2).replace('-','/'),t.muted,9,'text-anchor="middle"')});
 return '<svg xmlns="http://www.w3.org/2000/svg" width="960" height="356" viewBox="0 0 960 356" role="img" aria-labelledby="title description">\n<title id="title">KenoLabs public intelligence</title><desc id="description">'+esc('Public data for four selected repositories as of '+s.asOf+'. '+total('stars')+' stars, '+total('forks')+' forks, '+total('releases')+' published releases. Activity means release publication, not commits.')+'</desc><style>'+(live?css:'text{font-family:Arial,Helvetica,sans-serif}.mono{font-family:Consolas,monospace}')+'</style>'+body+'</svg>\n';
}

export function renderProjects(snapshot,theme,live){
 const s=validate(snapshot),t=palettes[theme];if(!t)throw Error('Unknown theme');
 const maxStars=Math.max(1,...s.projects.map(p=>p.stars)),maxReleases=Math.max(1,...s.projects.map(p=>p.releases));
 const labels=['Orenvo Pro','StickerGrab','Orenvo PDF','Orderly'];
 const accents=theme==='dark'?['#b69afa','#70d9bf','#e4b779','#90b7ff']:['#6845ae','#137c65','#905b24','#315f9d'];
 let body=rect(0,0,960,270,t.bg,'none',12)+rect(.5,.5,959,269,'none',t.line,12)+

 tx(26,42,'Project metrics',t.ink,25,'font-weight="700"');
 body+=tx(360,80,'STARS',t.muted,10,'letter-spacing="1"')+tx(650,80,'PUBLISHED RELEASES',t.muted,10,'letter-spacing="1"')+tx(910,80,'FORKS',t.muted,10,'text-anchor="end"');
 for(const [i,p] of s.projects.entries()){
  const y=88+i*37,a=accents[i];
  body+=rect(26,y,908,31,t.panel,t.line,5)+rect(35,y+9,4,13,a,'none',2)+tx(49,y+20,labels[i],t.ink,13,'font-weight="700"');
  for(const [x,v,max] of [[360,p.stars,maxStars],[650,p.releases,maxReleases]]){
   body+=rect(x,y+12,140,7,t.dim,'none',3)+(v?rect(x,y+12,140*v/max,7,a,'none',3,'class="bar"'):'')+tx(x+166,y+20,format(v),t.ink,12,'text-anchor="end"');
  }
  body+=tx(910,y+20,format(p.forks),t.ink,12,'text-anchor="end"');
 }

 return '<svg xmlns="http://www.w3.org/2000/svg" width="960" height="270" viewBox="0 0 960 270" role="img" aria-labelledby="title description">\n<title id="title">KenoLabs selected public project metrics</title><desc id="description">'+esc(s.projects.map(p=>p.name+': '+p.stars+' stars, '+p.releases+' published releases, '+p.forks+' forks').join('; '))+'</desc><style>'+(live?css:'text{font-family:Arial,Helvetica,sans-serif}.mono{font-family:Consolas,monospace}')+'</style>'+body+'</svg>\n';
}
