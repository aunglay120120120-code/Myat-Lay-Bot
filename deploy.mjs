import {readFileSync} from 'node:fs';
import {spawnSync} from 'node:child_process';
const c=JSON.parse(readFileSync(new URL('./wrangler.jsonc',import.meta.url),'utf8'));
const db=c.d1_databases?.[0];
if(c.name!=='night-2d-report-bot'||db?.database_name!=='night-2d-report-db'||!/^([0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12})$/i.test(db?.database_id||'')||db.database_id==='fa2c5dd3-824e-4b8c-8178-583e43bf59d0'){
 console.error('Create a NEW D1 named night-2d-report-db and insert its ID in wrangler.jsonc. The original NZ/Night Owl DB must NOT be used.');
 process.exit(1);
}
const npx=process.platform==='win32'?'npx.cmd':'npx';
function wrangler(args,capture=false){
 const r=spawnSync(npx,['wrangler',...args],capture?{encoding:'utf8',shell:process.platform==='win32'}:{stdio:'inherit',shell:process.platform==='win32'});
 if(r.error||r.status!==0){console.error(r.error?.message||r.stderr||'Wrangler command failed');process.exit(r.status||1);}
 return r.stdout;
}
let info;
try{
 const output=wrangler(['d1','list','--json'],true);
 for(const start of [output.indexOf('['),output.indexOf('{')].filter(x=>x>=0).sort((a,b)=>a-b)){
  try{info=JSON.parse(output.slice(start,output.lastIndexOf(output[start]==='['?']':'}')+1));break;}catch{}
 }
 if(!info)throw new Error('No JSON output');
}catch{console.error('Cannot verify D1 identity. Stopping deployment.');process.exit(1);}
const list=Array.isArray(info)?info:info.result??info.databases??[];
const match=Array.isArray(list)&&list.some(x=>(x.name??x.database_name)===db.database_name&&(x.uuid??x.id??x.database_id)===db.database_id);
if(!match){console.error('Existing database name and ID do not match. Stopping deployment.');process.exit(1);}
wrangler(['d1','execute',db.database_name,'--remote','--file=schema.sql','--yes','--config','wrangler.jsonc']);
wrangler(['deploy','--config','wrangler.jsonc']);
