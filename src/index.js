import {tg,ensureNightSchema,night2dMessage,night2dCallback,runNight2dScheduled} from './bot.js';

const clean=(env,e)=>String(e?.message||e||'Error').split(String(env.BOT_TOKEN||'__none__')).join('[REDACTED]').slice(0,500);
export async function handleUpdate(env,update){
 if(update?.callback_query)return night2dCallback(env,update.callback_query);
 const msg=update?.message;
 if(!msg||!msg.chat||typeof msg.text!=='string')return;
 const command=msg.text.trim().split(/\s+/)[0].split('@')[0].toLowerCase();
 if(command==='/myid'&&msg.chat.type==='private')return tg(env,'sendMessage',{chat_id:msg.chat.id,text:'Telegram ID: '+msg.from.id});
 if(command==='/start'&&msg.chat.type==='private'&&String(msg.from?.id)!==String(env.ADMIN_USER_ID||'')){
  return tg(env,'sendMessage',{chat_id:msg.chat.id,text:'🌙 Night 2D Report Bot\nAdmin အတွက် သီးသန့် Report Bot ဖြစ်ပါသည်။'});
 }
 return night2dMessage(env,msg);
}
async function setupWebhook(env,origin){
 await ensureNightSchema(env);
 await tg(env,'setWebhook',{url:origin+'/webhook',secret_token:env.WEBHOOK_SECRET,allowed_updates:['message','callback_query'],drop_pending_updates:false});
 await tg(env,'setMyCommands',{commands:[
  {command:'start',description:'Report Menu'},
  {command:'night2d',description:'Night 2D Admin Menu'},
  {command:'night2dtest',description:'Test all six reports'},
  {command:'night2dapi',description:'Check history API'},
  {command:'night2dgroup',description:'Set group ID'},
  {command:'night2dchannel',description:'Set channel ID'},
  {command:'night2dclear',description:'Clear destination'},
  {command:'myid',description:'My Telegram ID'}
 ]});
 return {ok:true,webhook:origin+'/webhook'};
}
export default {
 async fetch(request,env,ctx){
  const url=new URL(request.url);
  if(request.method==='GET'&&url.pathname==='/health')return Response.json({ok:true,service:'Night 2D Report Bot',databaseBound:!!env.DB,browserBound:!!env.BROWSER,botConfigured:!!env.BOT_TOKEN,webhookConfigured:!!env.WEBHOOK_SECRET,adminConfigured:!!env.ADMIN_USER_ID});
  if(request.method==='GET'&&url.pathname==='/')return new Response('Night 2D Report Bot is running');
  if(!env.BOT_TOKEN||!env.WEBHOOK_SECRET)return new Response('Bot configuration missing',{status:503});
  if(request.method==='GET'&&url.pathname==='/setup-webhook'){
   if(!env.SETUP_KEY||url.searchParams.get('key')!==env.SETUP_KEY)return new Response('Unauthorized',{status:401});
   try{return Response.json(await setupWebhook(env,url.origin),{headers:{'cache-control':'no-store'}});}
   catch(e){return Response.json({ok:false,error:clean(env,e)},{status:500,headers:{'cache-control':'no-store'}});}
  }
  if(request.method==='POST'&&url.pathname==='/webhook'){
   if(request.headers.get('X-Telegram-Bot-Api-Secret-Token')!==env.WEBHOOK_SECRET)return new Response('Unauthorized',{status:401});
   let update;try{update=await request.json();}catch{return new Response('Invalid JSON',{status:400});}
   ctx.waitUntil(handleUpdate(env,update).catch(e=>console.error('Webhook error',clean(env,e))));
   return new Response('OK');
  }
  return new Response('Not found',{status:404});
 },
 async scheduled(controller,env,ctx){
  const now=new Date(controller?.scheduledTime??Date.now());
  try{const status=await runNight2dScheduled(env,now);if(status.status!=='inactive')console.log('Night 2D scheduled',status);}
  catch(e){console.error('Night 2D scheduled error',clean(env,e));throw e;}
 }
};
