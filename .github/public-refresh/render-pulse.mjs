import {validateCalendar} from './public-calendar.mjs';
const themes={dark:{bg:'#101116',line:'#343641',ink:'#f3f1ee',muted:'#b1b2bb',colors:['#252832','#512631','#8e303e','#cc4354','#ff6876'],pulse:'#ffd1d5',accent:'#f34d5d'},light:{bg:'#f3f0e9',line:'#cbc3b8',ink:'#262524',muted:'#625e58',colors:['#ded8ce','#eab5bc','#d97a88','#c34b5b','#9d263c'],pulse:'#70162a',accent:'#bd2437'}};
const txt=(x,y,v,c,size=12,more='')=>'<text x="'+x+'" y="'+y+'" fill="'+c+'" font-size="'+size+'" '+more+'>'+v+'</text>';
const rect=(x,y,w,h,fill,more='')=>'<rect x="'+x+'" y="'+y+'" width="'+w+'" height="'+h+'" rx="2" fill="'+fill+'" '+more+'/>';
const shape=(x,y,n)=>'M'+x+' '+y+'h'+n+'v'+n+'h-'+n+'z';
const months=['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
export function renderPulse(snapshot,theme,mobile,live){
 const s=validateCalendar(snapshot),t=themes[theme];if(!t)throw Error('Theme');
 const w=mobile?448:960,h=mobile?370:250,step=mobile?15:16,cell=step-3,cols=mobile?27:54;
 const n=s.days.length,weeks=Math.ceil(n/7),gridX=mobile?19:48,gridY=mobile?92:100,rowGap=mobile?128:0;
 const levels=Array.from({length:5},()=>[]),overlays=new Map();let body='';
 const num=new Intl.NumberFormat('en-US').format(s.total);
 body+=txt(20,40,num,t.ink,mobile?30:36,'font-weight="700"')+txt(20,61,'Contributions in the last year',t.muted,mobile?12:14);
 body+=txt(w-20,39,s.activeDays,t.ink,21,'text-anchor="end" font-weight="700"')+txt(w-20,59,'Active days',t.muted,12,'text-anchor="end"');
 let lastMonth='',lastBlock=-1,lastLabelCol=-10;
 for(let i=0;i<n;i++){const d=s.days[i],week=Math.floor(i/7),block=Math.floor(week/cols),col=week%cols,x=gridX+col*step,y=gridY+block*rowGap+i%7*step;
  levels[d.level].push(shape(x,y,cell));
  if(d.count){if(!overlays.has(week))overlays.set(week,[]);overlays.get(week).push(shape(x,y,cell))}
  const month=d.date.slice(0,7);if(block!==lastBlock){lastMonth='';lastLabelCol=-10;lastBlock=block}
  if(month!==lastMonth&&col-lastLabelCol>=2){body+=txt(x,gridY-9+block*rowGap,months[Number(month.slice(5))-1],t.muted,10);lastMonth=month;lastLabelCol=col}
 }
 for(let i=0;i<5;i++)if(levels[i].length)body+='<path d="'+levels[i].join('')+'" fill="'+t.colors[i]+'"/>';
 if(live)for(const [week,shapes] of overlays)body+='<path class="pulse" style="animation-delay:'+((week/weeks*7).toFixed(3))+'s" d="'+shapes.join('')+'" fill="'+t.pulse+'" opacity="0"/>';
 const y=h-18;body+=txt(20,y,'Less',t.muted,11);for(let i=0;i<5;i++)body+=rect(53+i*15,y-10,11,11,t.colors[i]);body+=txt(133,y,'More',t.muted,11)+txt(w-20,y,s.days.at(-1).date,t.muted,11,'text-anchor="end"');
 const css='text{font-family:Arial,Helvetica,sans-serif}'+(live?'.pulse{animation:pulse 10s ease-in-out infinite}@keyframes pulse{0%,100%{opacity:0}10%{opacity:.55}25%,85%{opacity:0}}@media(prefers-reduced-motion:reduce){.pulse{animation:none!important;opacity:0!important}}':'');
 return '<svg xmlns="http://www.w3.org/2000/svg" width="'+w+'" height="'+h+'" viewBox="0 0 '+w+' '+h+'" role="img" aria-labelledby="title description">\n<title id="title">Contribution activity</title><desc id="description">'+num+' publicly visible profile contributions, '+s.activeDays+' active days. Includes activity shown anonymously by GitHub profile settings.</desc><style>'+css+'</style><rect x=".5" y=".5" width="'+(w-1)+'" height="'+(h-1)+'" rx="10" fill="'+t.bg+'" stroke="'+t.line+'"/>'+body+'</svg>\n';
}
