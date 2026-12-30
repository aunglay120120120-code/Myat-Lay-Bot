# Night 2D Report Bot — Calendar Update V2

Standalone Telegram report bot (Cloudflare Worker + D1 + Browser Rendering).
Original source: Night-Owl-2D-Bot-v29. This is a separate new bot; do NOT replace the original New Zealand/Night Owl repository, database or Telegram bot.

## လုပ်ဆောင်ချက်များ

- Night 2D API မှ published history ရယူပြီး ကလင်ဒါ၊ ပျောက်ကဒ်၊ လက်တွက်ဆိုဒ် ၃ ပုံနှင့် 6 TIMES ပုံ — စုစုပေါင်း ၆ ပုံ ထုတ်ပေးသည်။
- အချိန်များ: 10:00 PM / 10:30 PM / 11:00 PM / 11:30 PM / 12:00 AM / 12:30 AM။
- Owner ပေးထားသော WebP template ၆ ပုံကို သုံး၍ ရက်စွဲနှင့် ဂဏန်းများကို overlay ဖြည့်သည်။ ကလင်ဒါတွင် မလိုအပ်သော အောက်ဆုံး ၆ row ကိုသာ ဖြတ်ကာ မူလအောက်ခြေ artwork ပြန်ချိတ်ထားသည်။ 6 TIMES ပုံထဲရှိ Night Owl 2D 95Z အမည်အပါအဝင် မူလ artwork မပြောင်းထားပါ။
- V29 မှ categories, streaks တွက်ချက်မှုနှင့် embedded Noto Sans Myanmar font ကို အတိအကျ ယူထားသည်။ ပတ်သီး၊ ဘရိတ်၊ စုံစုံ/မမ/စုံမ/မစုံ၊ နတ်ခတ်/ပါဝါ/ညီကို/အပူး တို့ကို သက်ဆိုင်ရာ box မှာ ပြသည်။ 0 ရက် ပျောက်အုပ်စုကို မပြ၊ ရက်တူများကို group လုပ်သည်။
- ကလင်ဒါ: ၁ ရက်မှ ၁၅ ရက်အတွင်း ယခင်လ ဒုတိယပိုင်း + ယခုလ ပထမပိုင်း၊ ၁၆ ရက်မှစ ယခုလ နှစ်ပိုင်း။ V29 အတိုင်း တစ်ဖက်စီ ၁၅ row သတ်မှတ်ထားသည်။ 31-day month တွင် ဒုတိယပိုင်း report ၌ ၂–၁၆ နှင့် ၁၇–၃၁ ပြသည်။ မထွက်သေးသော ဂဏန်းကွက်များ ဗလာထားသည်။
- လက်တွက်ဆိုဒ်တစ်ပုံစီတွင် ရက် ၁၄ ရက်၊ နောက်ဆုံး ၂ row ဗလာ။ 6 TIMES: V29 ၏ ၄ ရက် rolling window ကို သုံး၍ တစ်ရက် ၃ row၊ ၁၂ row ဖြည့်ပြီး ကျန် ၄ row ဗလာထားသည်။
- Group/Channel အတွက် အလိုအလျောက် ပို့ချိန်: မြန်မာစံတော်ချိန် 02:00 AM (ယခင် session date); Result ၆ ကြိမ်လုံးရှိမှ ပို့မည်။ မပြည့်သေးလျှင် 02:59 AM အထိ တစ်မိနစ်တစ်ကြိမ် ပြန်စစ်မည်။ ပို့ပြီးသော destination ကို ထပ်မပို့ရန် D1 မှတ်တမ်းစစ်သည်။
- Test All / Test one / Test Group / Test Channel / Check API / Auto Report Status ပါသည်။
- မှတ်တမ်းအခြေခံ သတင်းအချက်အလက်သာဖြစ်ပြီး အနာဂတ်ရလဒ်ကို မခန့်မှန်းပါ။

## API

Origin:
https://night-2d-new.yehtetaung7655.workers.dev/

Read-only history:
GET /api/history

On 2026-12-30 this endpoint was inspected successfully: it returned an array of 300 records with fields id, result_date, round_time, result, set_value, market_value, updated_at. The history page itself groups records by result_date. This new bot does the same: midnight records use the API's session date as published, not the old Night Owl API's special re-dating logic. For example, if the API marks midnight under a particular date, the bot reproduces that date. The bot does not use the changing main_result from /api/live as an official draw.

The API only supplied the most recent 300 rows at inspection. D1 retains older observed records as later rows arrive. Any data before the first observed date is unknown; missing-day values with ≥ indicate a minimum observed duration. Corrections and removals in covered recent history are reflected on sync. The earliest returned day may be truncated by the API limit; its already cached rows are retained.

## 1. Bot အသစ်ဖွင့်ပါ

Telegram @BotFather → /newbot → Name/Username သတ်မှတ်ပါ။
ရရှိလာသော BOT_TOKEN ကို ကိုယ်တိုင် Cloudflare Secret ထဲတွင် ထည့်ပါ။ အဟောင်း Bot token ကို မသုံးပါနှင့်။ Token/secret များကို Github သို့မဟုတ် public link ထဲ မထည့်ပါနှင့်။

## 2. Cloudflare D1 အသစ်ဖန်တီးပါ

Node.js 24 recommended. ZIP ဖြည်ပြီး ဖိုင်/ဖိုလ်ဒါအားလုံး (hidden .github ပါ) ကို သီးသန့် GitHub repository ၏ root တွင် ထည့်ပါ။ အဟောင်း repo ထဲမထည့်ပါနှင့်။

Terminal/Codespaces တွင်:

```sh
npm install
npx wrangler login
npx wrangler d1 create night-2d-report-db
```

ထွက်လာသော database_id ကို wrangler.jsonc → d1_databases[0].database_id ထဲရှိ REPLACE_WITH_NEW_D1_DATABASE_ID နေရာမှာ အစားထိုးပါ။ Worker name `night-2d-report-bot` ကို မူလ result website Worker `night-2d-new` နဲ့ မရောပါနှင့်။

```sh
npm run check
npm test
npm run deploy
```

Deploy script သည် အမည်/ID မကိုက်လျှင် ရပ်တန့်မည်။ Schema အသစ်ကို သီးသန့် D1 ထဲ apply လုပ်ပြီး Worker deploy လုပ်သည်။ Cloudflare account တွင် Browser Rendering အသုံးပြုခွင့် လိုအပ်သည်။

## 3. Worker secrets

Cloudflare Worker → Settings → Variables and Secrets သို့မဟုတ် terminal:

```sh
npx wrangler secret put BOT_TOKEN
npx wrangler secret put WEBHOOK_SECRET
npx wrangler secret put SETUP_KEY
npx wrangler secret put ADMIN_USER_ID
```

- BOT_TOKEN: BotFather မှ Bot အသစ် token။
- WEBHOOK_SECRET: ရှည်လျားသောရွေးချယ်ထားသည့် a-z A-Z 0-9 _ - စာလုံးများ (1–256 characters)။
- SETUP_KEY: သီးသန့် random setup key (URL-safe random characters ကိုသုံးပါ)။
- ADMIN_USER_ID: မိမိ Telegram user ID (ဂဏန်း)။

GitHub Actions သုံးလျှင် Repository → Settings → Secrets and variables → Actions မှာ CLOUDFLARE_API_TOKEN နှင့် CLOUDFLARE_ACCOUNT_ID ထည့်ပါ။ Worker deployment, D1 management ခွင့်ပါသော token လိုသည်။ Worker secrets ကို Cloudflare ထဲမှာပဲထားပါ။ GitHub repo secrets များကို source code ထဲ မထည့်ပါနှင့်။

## 4. Webhook ချိတ်ပါ

Deploy မှထွက်လာသည့် **Bot အသစ်၏** workers.dev URL ကို ဖွင့်ပါ။ API website URL မဟုတ်ပါ။

- `https://YOUR-NEW-BOT-WORKER/health` မှ တပ်ဆင်မှုအခြေအနေ ကြည့်ပါ။
- `https://YOUR-NEW-BOT-WORKER/setup-webhook?key=YOUR_SETUP_KEY` ကို မိမိတစ်ယောက်တည်းသိမ်း၍ ဖွင့်ပါ။
- `{"ok":true,...}` ပြန်လာလျှင် Telegram သို့သွားပါ။ Setup URL/key ကို မမျှဝေပါနှင့်။

## 5. Telegram ထဲတွင်အသုံးပြုရန်

Private admin chat:

| Command | လုပ်ဆောင်ချက် |
| --- | --- |
| /start /night2d | Night 2D menu |
| /myid | ကိုယ်ပိုင် Telegram ID |
| /night2dapi | API check, ယခင် session |
| /night2dapi YYYY-MM-DD | ရက်စွဲသတ်မှတ်၍ API check |
| /night2dtest | ပုံ ၆ ပုံ Test album |
| /night2dtest YYYY-MM-DD | သတ်မှတ်ထားသော session မှ ပုံ ၆ ပုံ |
| /night2dgroup -100... | Group ID သတ်မှတ်ရန် |
| /night2dchannel -100... | Channel ID သတ်မှတ်ရန် |
| /night2dclear group | Group ပို့မည့်အရာဖယ်ရန် |
| /night2dclear channel | Channel ပို့မည့်အရာဖယ်ရန် |

Bot အသစ်ကို Group/Channel ထဲ admin ပေးပါ; channel တွင် Post Messages permission လိုသည်။ Group ထဲ Admin က /night2d ရိုက်ခြင်းဖြင့်လည်း group သတ်မှတ်နိုင်ပါသည်။ Private menu မှ Test Group/Channel နှိပ်ပြီး စမ်းပါ။ Test မှတ်တမ်းသည် auto report အဖြစ် မမှတ်ပါ။ Auto report အတွက် destination သတ်မှတ်လျှင် 02:00 AM စောင့်နိုင်သည်။

## Local verification and limitations

- Source syntax and 11 local tests passed: API array parsing, six round labels, month/leap-year boundary, original template size/base64 identity, rolling rows, exact V29 streak calculations, SQLite/D1-style cache updates, scheduled incomplete-result gating, destination retry without duplicates, test mode, and webhook authentication.
- Actual public API history was inspected 2026-12-30. Local preview images were rendered for the 2026-12-29 session, including all six reports; preview uses system Noto Sans Myanmar; production HTML embeds the original font. A dense missing-card sample was also checked using synthetic rows (not used by production).
- Actual Cloudflare Browser Rendering, remote D1 deployment and live Telegram permissions/delivery have not been tested because this is a new unconfigured Bot. Run the private Test All and Test Group/Channel before depending on scheduled delivery.
- The Worker only generates reports for published historical results. It does not submit bets or publish new results to the source API.
- Reports are saved against the API's date labels. If the source assigns a wrong session date, fix the API data at its source; the bot does not silently guess a replacement result or date.
- In the rare event Telegram accepts a message and the Worker stops before D1 records the success, a retry can duplicate the album. Test sends are intentionally not deduplicated.
- 6 TIMES retains the provided original artwork text "Night Owl 2D 95Z".

Optional local preview utility: install sharp separately with `npm install --no-save sharp`, save the source API's public JSON array to a local file, then use `node preview-local.mjs history.json YYYY-MM-DD output-folder`. Local librsvg and system font may differ slightly from Cloudflare's browser rendering.

## Calendar Update V2
Replace only src/layout.js, test/bot.test.mjs, preview-local.mjs and this README. Database ID, Worker name, secrets and API remain unchanged. Calendar artwork is cropped to 1030×1251 with original footer; all five other report outputs are unchanged. Local tests: 11/11 passed; production redeploy required.

## Multiple administrators
Set ADMIN_USER_ID to comma-separated Telegram user IDs, e.g. `123456789,987654321`. All listed admins have equal permissions and share the same group/channel settings. Existing single IDs still work.
