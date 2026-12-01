// Mobile editions of the three wide profile panels. Same public snapshot, no additional data.
import {validate} from './public-intelligence.mjs';
const palettes={
 dark:{bg:'#101116',panel:'#181b23',line:'#343641',ink:'#f3f1ee',muted:'#b1b2bb',accent:'#f34d5d',dim:'#262a34',cyan:'#70d9bf'},
 light:{bg:'#f3f0e9',panel:'#e9e5dd',line:'#cbc3b8',ink:'#262524',muted:'#625e58',accent:'#bd2437',dim:'#ded8ce',cyan:'#137c65'}
};
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&apos;'}[c]));
const r=(x,y,w,h,fill,stroke='none',radius=6,extra='')=>'<rect x="'+x+'" y="'+y+'" width="'+w+'" height="'+h+'" rx="'+radius+'" fill="'+fill+'" stroke="'+stroke+'" '+extra+'/>';
const tx=(x,y,s,fill,size=13,more='')=>'<text x="'+x+'" y="'+y+'" fill="'+fill+'" font-size="'+size+'" '+more+'>'+esc(s)+'</text>';
const format=n=>Intl.NumberFormat('en-US',{notation:n>=100000?'compact':'standard',maximumFractionDigits:1}).format(n);
const staticCss='text{font-family:Arial,Helvetica,sans-serif}.mono{font-family:Consolas,monospace}';
const motionCss=staticCss+'.pulse{animation:pulse 10s ease-in-out infinite}.orbit{animation:orbit 16s linear infinite;transform-origin:0 0}.rule{animation:rule 16s ease-in-out infinite;transform-origin:18px 173px}@keyframes pulse{0%,100%{opacity:.78}50%{opacity:1}}@keyframes orbit{to{transform:rotate(360deg)}}@keyframes rule{0%,100%{transform:scaleX(.25)}35%,72%{transform:scaleX(1)}}@media(prefers-reduced-motion:reduce){*{animation:none!important}}';
export const mobileBases=['assets/motion/hybrid','assets/intelligence/public','assets/intelligence/projects'];
function frame(h,t,title,desc,body,live){
 return '<svg xmlns="http://www.w3.org/2000/svg" width="448" height="'+h+'" viewBox="0 0 448 '+h+'" role="img" aria-labelledby="title description">\n<title id="title">'+esc(title)+'</title><desc id="description">'+esc(desc)+'</desc><style>'+(live?motionCss:staticCss)+'</style>'+r(.5,.5,447,h-1,t.bg,t.line,10)+body+'</svg>\n';
}
export function renderMobile(base,snapshot,theme,live){
 const s=validate(snapshot),t=palettes[theme];if(!t)throw Error('Unknown theme');
 if(base===mobileBases[0]){
  let body=
  tx(18,65,'INDEPENDENT BY DESIGN',t.accent,11,'font-weight="700" letter-spacing="1.3"')+tx(16,111,'KenoLabs.',t.ink,40,'font-weight="700" letter-spacing="-1"')+
  tx(18,137,'Independent software studio.',t.ink,15)+tx(18,158,'Software / Media / Tools',t.muted,13)+
  '<path d="M18 173H264" stroke="'+t.line+'"/><path class="rule" d="M18 173H146" stroke="'+t.accent+'" stroke-width="2.5"/>'+
  r(292,49,138,128,t.panel,t.line,7)+'<g fill="none" stroke="'+t.muted+'" opacity=".27"><circle cx="361" cy="111" r="52" stroke-dasharray="2 5"/><path d="M301 111H421M361 55V167"/></g>'+
  '<g transform="translate(361 111)"><g class="orbit"><circle cx="52" cy="0" r="2" fill="'+t.accent+'"/></g></g><g transform="translate(312 89) scale(.54)"><path d="M0 0H20V37L57 0H83L43 44L85 86H58L20 48V86H0Z M89 0H109V66H145L128 86H89Z" fill="'+t.ink+'"/><path d="M139 86L158 66H181L162 86Z" fill="'+t.accent+'"/></g>';
  return frame(206,t,'KenoLabs / mobile identity','Independent software studio. Mobile edition of the provisional KL mark.',body,live);
 }
 const total=k=>s.projects.reduce((a,p)=>a+p[k],0);
 if(base===mobileBases[1]){
  let body=tx(430,23,'UTC '+s.asOf,t.muted,10,'text-anchor="end" class="mono"')+tx(18,43,'Overview',t.ink,22,'font-weight="700"');
  const metrics=[['SELECTED REPOS',s.projects.length],['PUBLIC STARS',total('stars')],['PUBLIC FORKS',total('forks')],['PUBLISHED RELEASES',total('releases')]];
  metrics.forEach(([label,n],i)=>{const x=18+(i%2)*210,y=62+Math.floor(i/2)*58;body+=r(x,y,202,52,t.panel,t.line)+tx(x+10,y+16,label,t.muted,10,'letter-spacing=".5"')+tx(x+10,y+40,format(n),t.ink,22,'font-weight="700"')});
  body+=r(18,184,412,135,t.panel,t.line)+tx(30,204,'PUBLISHED RELEASES / 12 MONTHS',t.muted,11,'letter-spacing=".4"');
  const max=Math.max(1,...s.months.map(m=>m.releases));
  s.months.forEach((m,i)=>{const x=33+i*32.5,h=m.releases?Math.max(3,60*m.releases/max):0;
   body+=r(x,223,20,66,t.dim,'none',3)+(h?r(x,289-h,20,h,t.accent,'none',3,'class="pulse"'):'')+tx(x+10,284-h,m.releases,t.ink,10,'text-anchor="middle"')+tx(x+10,305,m.month.slice(5),t.muted,10,'text-anchor="middle"');
  });
  return frame(337,t,'KenoLabs public intelligence mobile',s.projects.length+' selected public projects, '+total('stars')+' stars, '+total('releases')+' releases, '+total('forks')+' forks. Release dates, not commits.',body,live);
 }
 if(base!==mobileBases[2])throw Error('Unknown mobile panel');
 const labels=['Orenvo Pro','StickerGrab','Orenvo PDF','Orderly'],accents=theme==='dark'?['#b69afa','#70d9bf','#e4b779','#90b7ff']:['#6845ae','#137c65','#905b24','#315f9d'];
 let body=tx(18,40,'Project metrics',t.ink,22,'font-weight="700"');
 const maxStars=Math.max(1,...s.projects.map(p=>p.stars)),maxReleases=Math.max(1,...s.projects.map(p=>p.releases));
 s.projects.forEach((p,i)=>{const y=62+i*71,a=accents[i];body+=r(18,y,412,64,t.panel,t.line)+r(28,y+9,4,14,a,'none',2)+tx(40,y+21,labels[i],t.ink,14,'font-weight="700"')+tx(418,y+21,format(p.forks)+' forks',t.muted,11,'text-anchor="end"');
 for(const [x,label,v,max] of [[30,'Stars',p.stars,maxStars],[230,'Releases',p.releases,maxReleases]]){body+=tx(x,y+39,label+' / '+format(v),t.muted,11)+r(x,y+47,182,6,t.dim,'none',3)+(v?r(x,y+47,182*v/max,6,a,'none',3,'class="pulse"'):'')}
 });

 return frame(354,t,'KenoLabs public project metrics mobile',s.projects.map(p=>p.name+': '+p.stars+' stars, '+p.releases+' releases, '+p.forks+' forks').join('; '),body,live);
}
