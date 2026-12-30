/* Local preview utility: node preview-local.mjs <history.json> <date> <output-folder>
   Optional dependency: sharp (npm install --no-save sharp).
   Production renderer is Cloudflare Browser Rendering in src/bot.js. */
import {readFile,mkdir,writeFile} from 'node:fs/promises';
import {join} from 'node:path';
import {createRequire} from 'node:module';
const sharp=createRequire(import.meta.url)('sharp');
import {KINDS,CALENDAR_CROP,SIZES,missingSvg,overlaySvg,reportHtml,validDate} from './src/layout.js';
import {normalizeApiRows} from './src/bot.js';
const [file,date,out]=process.argv.slice(2);
if(!file||!validDate(date)||!out)throw Error('Usage: node preview-local.mjs history.json YYYY-MM-DD output-folder');
await mkdir(out,{recursive:true});
const raw=JSON.parse(await readFile(file,'utf8')),rows=normalizeApiRows(raw,date);
if(!rows.length)throw Error('No valid historical rows for preview date');
for(const k of KINDS){
 const svg=k==='missing'?missingSvg(rows,date):overlaySvg(k,rows,date);
 // Local librsvg uses system font. Cloudflare HTML embeds the original V29 font.
 const overlay=svg.replaceAll('Myanmar, Noto Sans Myanmar','Noto Sans Myanmar').replaceAll('Myanmar, Arial','Noto Sans Myanmar, Arial');
 const template=new URL('./templates/'+k+'.webp',import.meta.url).pathname;
 let background=sharp(template);
 if(k==='calendar'){
  const {width,sourceHeight,topHeight,footerStart}=CALENDAR_CROP;
  const top=await sharp(template).extract({left:0,top:0,width,height:topHeight}).png().toBuffer();
  const footer=await sharp(template).extract({left:0,top:footerStart,width,height:sourceHeight-footerStart}).png().toBuffer();
  const combined=await sharp({create:{width,height:SIZES.calendar[1],channels:3,background:'#fff'}})
   .composite([{input:top,top:0,left:0},{input:footer,top:topHeight,left:0}]).png().toBuffer();
  background=sharp(combined);
 }
 await background.composite([{input:Buffer.from(overlay)}]).png().toFile(join(out,k+'.png'));
 await writeFile(join(out,k+'.html'),reportHtml(k,rows,date));
}
