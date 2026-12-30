import assert from 'node:assert/strict';
import {test} from 'node:test';
import {readFileSync} from 'node:fs';
import {DatabaseSync} from 'node:sqlite';
import {createHash} from 'node:crypto';
import {KINDS,ROUNDS,SIZES,CALENDAR_CROP,calendarDates,overlaySvg,missingStats,missingSections,missingSvg,reportHtml,shift,validDate,groupMissing} from '../src/layout.js';
import {categories,streaks} from '../src/v29-calculations.js';
import {isAdmin,normalizeApiRows,apiRows,syncRows,ensureNightSchema,report,runNight2dScheduled,reportDate,albumCaption,sendPhotos} from '../src/bot.js';
import worker,{handleUpdate} from '../src/index.js';
import {IMAGES} from '../src/images.js';

const date='2026-12-29';
const fixture=(d=date)=>ROUNDS.map((round_time,i)=>({id:i,result_date:d,round_time,result:String(i).padStart(2,'0'),set_value:'1234.00',market_value:'999.00',updated_at:d+' 17:30:01'}));
const rawHistory=Array.from({length:45},(_,i)=>fixture(shift(date,i-44)).map((r,j)=>({...r,result:String((i*9+j*11)%100).padStart(2,'0')}))).flat().reverse();
const full=normalizeApiRows(rawHistory,date);
const appFetch=(raw=rawHistory)=>async url=>{
 assert.equal(new URL(url).origin,'https://night-2d-new.yehtetaung7655.workers.dev');
 assert.equal(new URL(url).pathname,'/api/history');
 return Response.json(raw);
};
function mockDb(){
 const sql=new DatabaseSync(':memory:');
 sql.exec(readFileSync(new URL('../schema.sql',import.meta.url),'utf8'));
 const wrap=(query,args=[])=>({
  query,args,
  bind(...next){return wrap(query,next)},
  async run(){const r=sql.prepare(query).run(...args);return {meta:{changes:Number(r.changes)}};},
  async first(){return sql.prepare(query).get(...args)||null;},
  async all(){return {results:sql.prepare(query).all(...args)};}
 });
 return {sql,DB:{prepare:wrap,async batch(items){sql.exec('BEGIN');try{const out=[];for(const i of items)out.push(await i.run());sql.exec('COMMIT');return out;}catch(e){sql.exec('ROLLBACK');throw e;}}}};
}
const makeEnv=()=>{const {DB,sql}=mockDb();return {DB,sql,BOT_TOKEN:'mock-token',WEBHOOK_SECRET:'mock-secret',ADMIN_USER_ID:'123'};};
const mockRenderer=async(env,rows,d,kinds)=>{
 assert.equal(d,date);assert.ok(rows.length);return kinds.map(k=>new Blob([k],{type:'image/png'}));
};
function targets(env){env.sql.prepare('INSERT INTO night2d_settings(key,value) VALUES(?,?)').run('group_id','-1001');env.sql.prepare('INSERT INTO night2d_settings(key,value) VALUES(?,?)').run('channel_id','-1002');}
test('exact six published round labels, including both midnight entries',()=>{
 const data=normalizeApiRows([...fixture(),{...fixture()[4],id:999,result:'88',updated_at:'2026-12-30 11:50:00'},{...fixture()[0],result_date:'2026-02-31'}, {...fixture()[0],result:'--'}, {...fixture()[0],result_date:'2026-12-30'}, {...fixture()[0],round_time:'05:00 PM'}],date);
 assert.equal(data.length,6);assert.equal(data[0].result,'00');assert.equal(data[4].result,'88');assert.equal(data[5].date,date);
 assert.deepEqual(data.map(x=>x.time),ROUNDS);
 assert.equal(reportDate(new Date('2026-12-29T19:30:00Z')),date);
 assert.equal(validDate('2026-02-31'),false);
});
test('read actual observed API shape; reject old envelope and failure',async()=>{
 assert.equal((await apiRows({},date,appFetch(fixture()))).length,6);
 await assert.rejects(apiRows({},date,async()=>Response.json({success:true,results:fixture()})),/format/);
 await assert.rejects(apiRows({},date,async()=>new Response('no',{status:503})),/503/);
});
test('template byte identity and original grid sizes',()=>{
 for(const k of KINDS){
  const a=readFileSync(new URL('../templates/'+k+'.webp',import.meta.url));
  assert.equal(createHash('sha256').update(a).digest('hex'),createHash('sha256').update(Buffer.from(IMAGES[k],'base64')).digest('hex'));
  assert.ok(reportHtml(k,full,date).includes('viewBox="0 0 '+SIZES[k].join(' ')+'"'));
 }
});
test('V29 15-row calendar: crop surplus rows, preserve footer, exact rollover rules',()=>{
 assert.deepEqual(SIZES.calendar,[1030,1251]);
 assert.equal(CALENDAR_CROP.topHeight+CALENDAR_CROP.sourceHeight-CALENDAR_CROP.footerStart,SIZES.calendar[1]);
 assert.deepEqual(calendarDates('2026-12-29').map(x=>[x[0],x.at(-1),x.length]),[['2026-12-02','2026-12-16',15],['2026-12-17','2026-12-31',15]]);
 assert.equal(calendarDates('2027-01-01')[0][0],'2026-12-17');
 assert.equal(calendarDates('2027-01-01')[0].at(-1),'2026-12-31');
 assert.deepEqual(calendarDates('2028-02-20').map(x=>x.length),[15,14]);
 assert.deepEqual(calendarDates('2027-02-20').map(x=>x.length),[15,13]);
 assert.deepEqual(calendarDates('2027-04-20').map(x=>x.length),[15,15]);
 for(const year of [2026,2027,2028])for(let month=1;month<=12;month++)for(const day of ['01','16']){
  const d=year+'-'+String(month).padStart(2,'0')+'-'+day;
  assert.ok(calendarDates(d).every(ds=>ds.length<=15&&ds.every(validDate)));
 }
 const s=overlaySvg('calendar',full,date);
 assert.equal((s.match(/class="calendar-date"/g)||[]).length,30);
 assert.equal((s.match(/class="calendar-result"/g)||[]).length,28*6);
 assert.ok(!s.includes('data-date="2026-12-30" data-time='));
 const html=reportHtml('calendar',full,date);
 assert.ok(html.includes('calendar-top')&&html.includes('calendar-footer')&&html.includes('top:-1359px'));
 assert.ok(!s.includes('NaN'));
 for(const k of KINDS.filter(k=>k!=='calendar'))assert.ok(!reportHtml(k,full,date).includes('calendar-band'));
});
test('pair reports 14 days, last two rows empty; 6 TIMES four days, 12 rows',()=>{
 for(const k of ['pair_10','pair_11','pair_12']){
  const s=overlaySvg(k,full,date);
  assert.equal((s.match(/class="digit"/g)||[]).length,56);
  assert.ok(!s.includes('data-row="14"')&&!s.includes('data-row="15"'));
 }
 const six=overlaySvg('six_times',full,date);
 assert.equal((six.match(/class="digit"/g)||[]).length,48);
 assert.ok(!six.includes('data-row="12"'));
 // A partial day advances only the pair with a result.
 const partial=[...full.filter(r=>r.date<date),{date,time:ROUNDS[0],result:'00'}];
 assert.ok(overlaySvg('pair_10',partial,date).includes('data-date="'+date+'" data-row="13"'));
 assert.ok(!overlaySvg('pair_11',partial,date).includes('data-date="'+date+'"'));
});
test('V29 streak formulas retained for every category, zero hidden and grouped',()=>{
 assert.equal(categories.length,28);
 const rows=[{date,time:ROUNDS[0],result:'00'},{date:shift(date,-1),time:ROUNDS[1],result:'12'}];
 const stats=Object.fromEntries(missingStats(rows,date));
 assert.equal(stats['ပျောက်သီး 0'],0);assert.equal(stats['ပျောက်သီး 1'],1);assert.equal(stats['ပျောက်သီး 9'],'≥2');
 assert.deepEqual(missingStats(full,date),streaks(full.map(r=>({result_date:r.date,round_time:r.time,result:r.result})),date,ROUNDS));
 assert.deepEqual(missingSections(rows,date).map(s=>s.heading),['ပတ်သီး','ဘရိတ်','စုံမ/မစုံ','အခြား']);
 assert.ok(missingSections(rows,date)[0].lines.includes('၁/၂ပတ်သီး ၁ရက်မြောက်'));
 assert.ok(missingSections([],date).every(s=>s.lines.every(l=>l.includes('မသိရသေး'))));
 assert.deepEqual(groupMissing([['ပျောက်သီး 1',2],['ပျောက်သီး 2',2],['ပျောက်သီး 3',0]],'ပျောက်သီး'),[{value:2,names:['1','2']}]);
 for(const data of [[],rows,full])assert.ok(missingSvg(data,date).includes('missing-history'));
});
test('D1 keeps older history and replaces corrected or removed recent rows',async()=>{
 const env=makeEnv();await ensureNightSchema(env);
 env.sql.prepare('INSERT INTO night2d_results(result_date,round_time,result) VALUES(?,?,?)').run('2026-11-01',ROUNDS[0],'66');
 await syncRows(env,date,appFetch(rawHistory));
 const raw=rawHistory.filter(r=>!(r.result_date===date&&r.round_time===ROUNDS[1])).map(r=>r.result_date===date&&r.round_time===ROUNDS[0]?{...r,result:'88'}:r);
 const latest=await syncRows(env,date,appFetch(raw));
 assert.ok(latest.some(r=>r.date==='2026-11-01'&&r.result==='66'));
 assert.equal(latest.find(r=>r.date===date&&r.time===ROUNDS[0]).result,'88');
 assert.ok(!latest.some(r=>r.date===date&&r.time===ROUNDS[1]));
 await assert.rejects(syncRows(env,date,appFetch([])),/မှတ်တမ်း/);
 assert.ok(env.sql.prepare('SELECT COUNT(*) AS n FROM night2d_results').get().n>250);
 env.sql.close();
});
test('daily album waits for six, no duplicate destinations, previews never mark sent',async()=>{
 const env=makeEnv();targets(env);const sends=[];
 const sender=async(env,id,blobs,d,kinds,preview,count)=>{assert.equal(blobs.length,kinds.length);sends.push({id,d,preview,count});};
 let deps={fetcher:appFetch(rawHistory.filter(r=>!(r.result_date===date&&r.round_time===ROUNDS[5]))),renderer:mockRenderer,sender};
 const now=new Date('2026-12-29T19:30:00Z');
 const waiting=await runNight2dScheduled(env,now,deps);assert.equal(waiting.status,'waiting');assert.equal(waiting.count,5);
 deps={...deps,fetcher:appFetch()};
 await report(env,{date,test:true,target:'123',kinds:['missing']},deps);
 assert.equal(env.sql.prepare('SELECT count(*) n FROM night2d_deliveries').get().n,0);
 const complete=await runNight2dScheduled(env,now,deps);assert.equal(complete.sent,2);assert.equal(complete.count,6);
 assert.equal((await runNight2dScheduled(env,now,deps)).status,'already-sent');assert.equal(sends.length,3);
 assert.equal((await runNight2dScheduled(env,new Date('2026-12-29T17:30:00Z'),deps)).status,'inactive');
 env.sql.close();
});
test('if one destination fails, retry sends only the other using same report snapshot',async()=>{
 const env=makeEnv();targets(env);const calls=[];
 const sender=async(env,id,blobs,d,kinds,preview,count)=>{calls.push(id);if(id==='-1002'&&calls.filter(v=>v==='-1002').length===1)throw Error('mock send failure');};
 const deps={fetcher:appFetch(),renderer:mockRenderer,sender};
 await assert.rejects(report(env,{date},deps),/1 sent/);
 const next=await report(env,{date},{...deps,fetcher:async()=>assert.fail('must reuse snapshot')});
 assert.equal(next.sent,1);assert.deepEqual(calls.slice(0,2).sort(),['-1001','-1002']);assert.equal(calls[2],'-1002');env.sql.close();
});
test('album uses actual six PNGs once; one-image test uses sendPhoto',async()=>{
 const env=makeEnv();
 const fake=async(url,opts)=>{const form=opts.body;
  if(url.endsWith('sendMediaGroup')){const media=JSON.parse(form.get('media'));assert.equal(media.length,6);assert.equal(media[0].caption,albumCaption(date,KINDS,false,6));assert.ok(form.get('f5') instanceof Blob);}
  else{assert.ok(url.endsWith('/sendPhoto'));assert.ok(form.get('photo') instanceof Blob);assert.ok(form.get('caption').includes('6/6'));}
  return Response.json({ok:true});
 };
 await sendPhotos(env,'123',KINDS.map(k=>new Blob([k])),date,KINDS,false,6,fake);
 await sendPhotos(env,'123',[new Blob(['missing'])],date,['missing'],true,6,fake);
 env.sql.close();
});
test('unauthorized webhook and setup do not process requests',async()=>{
 const env=makeEnv(),ctx={waitUntil(){assert.fail('unauthorized request processed')}};
 const r=await worker.fetch(new Request('https://example.com/webhook',{method:'POST',body:'{}'}),env,ctx);assert.equal(r.status,401);
 const s=await worker.fetch(new Request('https://example.com/setup-webhook'),env,ctx);assert.equal(s.status,401);
 const health=await worker.fetch(new Request('https://example.com/health'),env,ctx);assert.equal((await health.json()).service,'Night 2D Report Bot');
 env.sql.close();
});

test('multiple admins and exact ID matching',()=>{
 const env={ADMIN_USER_ID:'123, 456'};
 assert.equal(isAdmin(env,123),true);
 assert.equal(isAdmin(env,456),true);
 assert.equal(isAdmin(env,45),false);
 assert.equal(isAdmin(env,undefined),false);
 assert.equal(isAdmin({ADMIN_USER_ID:'123'},123),true);
});


test('caption uses current Myanmar date and updated title without preview prefix',()=>{
 const caption=albumCaption('2026-12-30',KINDS,true,6,new Date('2026-12-30T18:00:00Z'));
 assert.ok(caption.startsWith('🌙 Night 2D 96Z\n📅 31.12.2026\n'));
 assert.ok(!caption.includes('TEST PREVIEW'));
 assert.ok(caption.includes('Published results: 6/6 · Test only'));
});
