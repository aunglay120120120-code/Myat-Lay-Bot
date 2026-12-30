// Read-only history merge: never trigger result notifications or modify D1.
export async function loadReportHistory({date, localRows, apiUrl, normalizeTime, validResult, times, displayDate=date, fetcher=fetch}) {
  const shift=(d,n)=>new Date(Date.parse(d+'T00:00:00Z')+n*86400000).toISOString().slice(0,10);
  const start=shift(displayDate.slice(0,7)+'-01',-16);
  const dates=[]; for(let d=start;d<=date;d=shift(d,1)) dates.push(d);
  const map=new Map();
  const add=(d,t,n)=>{t=normalizeTime(t);n=validResult(n);if(d<=date&&times.includes(t)&&n!==null)map.set(d+' '+t,{result_date:d,round_time:t,result:n});};
  for(const r of localRows) add(r.result_date,r.round_time,r.result);
  for(let i=0;i<dates.length;i+=5) await Promise.all(dates.slice(i,i+5).map(async d=>{
    const url=new URL('/api/history',apiUrl);url.searchParams.set('date',d);
    const response=await fetcher(url,{headers:{Accept:'application/json','Cache-Control':'no-cache'},cf:{cacheTtl:0},signal:AbortSignal.timeout(12000)});
    if(!response.ok)throw new Error('History API '+d+': HTTP '+response.status);
    const body=await response.json();if(body.success===false||!Array.isArray(body.items))throw new Error('Invalid History API response: '+d);
    for(const item of body.items) add(d,item.time,item.result);
  }));
  return [...map.values()].sort((a,b)=>a.result_date.localeCompare(b.result_date));
}
