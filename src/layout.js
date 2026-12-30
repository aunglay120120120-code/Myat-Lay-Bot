import {IMAGES} from './images.js';
import {myanmarFont, streaks} from './v29-calculations.js';

export const ROUNDS = ['10:00 PM','10:30 PM','11:00 PM','11:30 PM','12:00 AM','12:30 AM'];
export const KINDS = ['calendar','missing','pair_10','pair_11','pair_12','six_times'];
export const LABELS = ['ကလင်ဒါ','ပျောက်ကဒ်','10:00 PM / 10:30 PM','11:00 PM / 11:30 PM','12:00 AM / 12:30 AM','6 TIMES'];
// Calendar uses the first 15 original rows, then joins the original
// bottom frame and decorative lake footer at native pixel scale.
export const CALENDAR_CROP=Object.freeze({width:1030,sourceHeight:1536,topHeight:1074,footerStart:1359});
export const SIZES = Object.freeze({calendar:[CALENDAR_CROP.width,CALENDAR_CROP.topHeight+CALENDAR_CROP.sourceHeight-CALENDAR_CROP.footerStart],missing:[1372,1536],pair_10:[1152,1536],pair_11:[1152,1536],pair_12:[1152,1536],six_times:[1152,1536]});
export const shift=(d,n)=>{const x=new Date(d+'T00:00:00Z');x.setUTCDate(x.getUTCDate()+n);return x.toISOString().slice(0,10);};
export const validDate=d=>typeof d==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(d)&&Number.isFinite(Date.parse(d+'T00:00:00Z'))&&new Date(d+'T00:00:00Z').toISOString().slice(0,10)===d;
export const valid2d=v=>{const s=String(v??'').trim();return /^\d{2}$/.test(s)?s:null;};
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const centers=xs=>xs.slice(0,-1).map((x,i)=>(x+xs[i+1])/2);
const displayDate=d=>d.split('-').reverse().join('-');
// Measured from the user-supplied WebP templates. Calendar removes six extra rows; other reports are unchanged.
const CAL_X=[[9,132,196,258,322,384,446,510],[522,646,708,770,832,894,956,1020]].map(centers);
const CAL_Y=centers([340,392,442,494,544,594,645,695,745,794,842,890,938,986,1034,1081]);
const GRID={
 pair_10:{x:[144,234,320,408,496],y:[192,270,346,422,500,576,654,730,806,883,960,1036,1114,1190,1268,1344,1422]},
 pair_11:{x:[144,232,320,406,495],y:[193,270,346,422,500,576,652,730,806,882,960,1036,1113,1190,1266,1342,1422]},
 pair_12:{x:[144,234,324,414,502],y:[193,268,346,422,498,576,653,730,806,882,960,1036,1114,1190,1266,1344,1422]},
 six_times:{x:[142,232,320,408,494],y:[178,252,328,406,484,562,642,720,799,880,958,1036,1116,1194,1274,1354,1437]},
};
const PAIR_START={pair_10:0,pair_11:2,pair_12:4};
const pickDates=(last,n)=>Array.from({length:n},(_,i)=>shift(last,i-n+1));
function monthDays(month){
 const last=new Date(Date.UTC(+month.slice(0,4),+month.slice(5,7),0)).getUTCDate();
 return Array.from({length:last},(_,i)=>month+'-'+String(i+1).padStart(2,'0'));
}
export function calendarDates(date){
 const month=date.slice(0,7),curr=monthDays(month);
 if(+date.slice(8)<16){
  const prev=monthDays(shift(month+'-01',-1).slice(0,7));
  return [prev.slice(prev.length===31?16:15),curr.slice(0,15)];
 }
 // Exact original Night Owl V29 15-row calendar rule.
 // A 31-day month displays 2–16 and 17–31 in its second-half report.
 return curr.length===31?[curr.slice(1,16),curr.slice(16)]:[curr.slice(0,15),curr.slice(15)];
}
function resultMap(rows,date){
 return new Map(rows.filter(r=>validDate(r.date)&&r.date<=date&&ROUNDS.includes(r.time)&&valid2d(r.result)).map(r=>[r.date+' '+r.time,r.result]));
}
function textCell(x,y,value,size,fill='#171717',cls='',data={},font='Arial,sans-serif'){
 if(value===''||value==null)return '';
 const extra=Object.entries(data).map(([k,v])=>' data-'+k+'="'+esc(v)+'"').join('');
 return '<text class="'+cls+'" x="'+x+'" y="'+y+'" text-anchor="middle" dominant-baseline="central" font-family="'+font+'" font-weight="700" font-size="'+size+'" fill="'+fill+'"'+extra+'>'+esc(value)+'</text>';
}
function gridDigits(values,x,y,data){
 return values.flatMap(n=>n?[n[0],n[1]]:['','']).map((n,i)=>textCell(x[i],y,n,53,'#171717','digit',{...data,column:i})).join('');
}
export function overlaySvg(kind,rows,date){
 if(!KINDS.includes(kind)||kind==='missing'||!validDate(date))throw new Error('Invalid report selection/date');
 const [w,h]=SIZES[kind],map=resultMap(rows,date);
 const result=(d,t)=>map.get(d+' '+t)||'';
 let out='<svg class="overlay" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 '+w+' '+h+'" width="'+w+'" height="'+h+'">';
 if(kind==='calendar'){
  calendarDates(date).forEach((ds,side)=>{
   out+=textCell(CAL_X[side][0],311,ds[0]?.slice(0,7)||'',20,'#24110d','calendar-month',{side});
   ds.forEach((d,i)=>{
    const [dateX,...roundX]=CAL_X[side],y=CAL_Y[i];
    out+=textCell(dateX,y,displayDate(d),20,'#fff','calendar-date',{date:d,side});
    ROUNDS.forEach((t,j)=>{out+=textCell(roundX[j],y,result(d,t),32,'#102354','calendar-result',{date:d,time:t,side});});
   });
  });
 }else{
  const x=centers(GRID[kind].x),y=centers(GRID[kind].y);
  if(kind==='six_times'){
   const end=ROUNDS.some(t=>result(date,t))?date:shift(date,-1);
   pickDates(end,4).forEach((d,i)=>{for(let j=0;j<3;j++){
    const slots=ROUNDS.slice(j*2,j*2+2);
    out+=gridDigits(slots.map(t=>result(d,t)),x,y[i*3+j],{date:d,row:i*3+j,roundpair:j});
   }});
   // Same four-day rolling window as V29. 12 filled rows, four spare rows.
  }else{
   const slots=ROUNDS.slice(PAIR_START[kind],PAIR_START[kind]+2);
   const end=slots.some(t=>result(date,t))?date:shift(date,-1);
   pickDates(end,14).forEach((d,i)=>{out+=gridDigits(slots.map(t=>result(d,t)),x,y[i],{date:d,row:i});});
   // Last two rows remain blank, matching V29.
  }
 }
 return out+'</svg>';
}
export function missingStats(rows,date){
 return streaks(rows.filter(r=>validDate(r.date)&&valid2d(r.result)).map(r=>({result_date:r.date,round_time:r.time,result:r.result})),date,ROUNDS);
}
// Group equal durations and hide zero-day categories as in V29.
export function groupMissing(items,prefix=''){
 const by=new Map();
 for(const [label,value] of items){
  if(value===0)continue;
  const name=prefix&&label.startsWith(prefix+' ')?label.slice(prefix.length+1):label;
  if(!by.has(value))by.set(value,[]);
  by.get(value).push(name);
 }
 const rank=v=>v==='—'?-1:Number(String(v).replace('≥',''))||0;
 return [...by.entries()].sort((a,b)=>rank(b[0])-rank(a[0])).map(([value,names])=>({value,names}));
}
const myDigits=s=>String(s).replace(/[0-9]/g,n=>'၀၁၂၃၄၅၆၇၈၉'[+n]);
function missingLines(groups,suffix,cap){
 if(!groups.length)return ['မရှိ'];
 const out=[];
 for(const {names,value} of groups)for(let i=0;i<names.length;i+=cap){
  const name=myDigits(names.slice(i,i+cap).join('/'))+suffix;
  const duration=value==='—'?'မသိရသေး':myDigits(value)+'ရက်မြောက်';
  out.push(name+' '+duration);
 }
 return out;
}
export function missingSections(rows,date){
 const stats=missingStats(rows,date);
 return [
  {heading:'ပတ်သီး',lines:missingLines(groupMissing(stats.slice(0,10),'ပျောက်သီး'),'ပတ်သီး',5)},
  {heading:'ဘရိတ်',lines:missingLines(groupMissing(stats.slice(10,20),'ပျောက်ဘရိတ်'),'ဘရိတ်',5)},
  {heading:'စုံမ/မစုံ',lines:missingLines(groupMissing(stats.slice(24,28)),'',2)},
  {heading:'အခြား',lines:missingLines(groupMissing(stats.slice(20,24)),'',2)}
 ];
}
const PANELS=[{cx:342,top:330,bottom:790},{cx:1028,top:330,bottom:790},{cx:342,top:950,bottom:1416},{cx:1028,top:950,bottom:1416}];
export function missingSvg(rows,date){
 if(!validDate(date))throw new Error('Invalid report date');
 const [w,h]=SIZES.missing;
 const sections=missingSections(rows,date);
 let out='<svg class="overlay" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 '+w+' '+h+'" width="'+w+'" height="'+h+'">';
 sections.forEach((section,i)=>{
  const {cx,top,bottom}=PANELS[i],n=section.lines.length;
  const pitch=Math.min(94,(bottom-top)/n);
  const font='Myanmar, Noto Sans Myanmar, Arial, sans-serif';
  const base=Math.min(n===1?48:44,pitch*(n>=7?.54:.66));
  for(const [j,line] of section.lines.entries()){
   const len=[...line.replace(/\p{Mark}/gu,'')].length;
   const size=Math.min(base,594/Math.max(1,len*.82));
   out+=textCell(cx,top+pitch*(j+.5),line,Math.floor(size),'#171717','missing-line',{panel:i,row:j},font);
  }
 });
 const valid=rows.filter(r=>validDate(r.date)&&r.date<=date&&ROUNDS.includes(r.time)&&valid2d(r.result));
 const first=valid.reduce((a,r)=>r.date<a?r.date:a,date);
 // Notes below the four original panels, only in an existing empty purple footer.
 out+=textCell(w/2,1476,valid.length?'မှတ်တမ်း '+displayDate(first)+' မှ '+displayDate(date)+' အထိ':'ရရှိသော မှတ်တမ်း မရှိသေးပါ',25,'#fff','missing-history',{},'Myanmar, Arial, sans-serif');
 if(sections.some(s=>s.lines.some(line=>line.includes('≥'))))out+=textCell(w/2,1507,'≥ = အနည်းဆုံး သိရှိရက်',23,'#fff','missing-legend',{},'Myanmar, Arial, sans-serif');
 return out+'</svg>';
}
export function calendarArtworkHtml(){
 const {width,sourceHeight,topHeight,footerStart}=CALENDAR_CROP;
 const src='data:image/webp;base64,'+IMAGES.calendar;
 // Both HTML images are decoded by the existing Browser Rendering function.
 // The bands are clipped, not stretched or resized; their pixels retain the source scale.
 const img=(top)=>'<img alt="" style="position:absolute;left:0;top:'+top+'px;width:'+width+'px;height:'+sourceHeight+'px" src="'+src+'">';
 const band=(cls,y,h,offset)=>'<div class="calendar-band '+cls+'" style="position:absolute;left:0;top:'+y+'px;width:'+width+'px;height:'+h+'px;overflow:hidden">'+img(offset)+'</div>';
 return band('calendar-top',0,topHeight,0)+band('calendar-footer',topHeight,sourceHeight-footerStart,-footerStart);
}
export function reportHtml(kind,rows,date){
 if(!KINDS.includes(kind)||!validDate(date))throw new Error('Invalid report type/date');
 const [w,h]=SIZES[kind];
 const art=kind==='calendar'?calendarArtworkHtml():'<img class="template" alt="" src="data:image/webp;base64,'+IMAGES[kind]+'">';
 return '<!doctype html><html lang="my"><head><meta charset="utf-8"><style>'+
 "@font-face{font-family:Myanmar;src:url('"+myanmarFont+"') format('truetype');font-display:block}"+
 '*{box-sizing:border-box;margin:0;padding:0}html,body{width:'+w+'px;height:'+h+'px;overflow:hidden;background:#fff}.template,.overlay{position:absolute;inset:0;width:'+w+'px;height:'+h+'px}</style></head><body>'+
 art+(kind==='missing'?missingSvg(rows,date):overlaySvg(kind,rows,date))+'</body></html>';
}
