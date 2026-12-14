import { chromium } from '@playwright/test';
import { mkdir, writeFile } from 'node:fs/promises';
import { join } from 'node:path';

const origin=process.env.OURO_URL??'http://127.0.0.1:4173';
const output=process.env.OURO_AUDIT_OUT;
const viewports=[[320,568],[360,640],[390,844],[430,932],[667,375],[844,390],[768,1024],[1024,768],[1280,800],[1440,900]];
const browser=await chromium.launch({executablePath:process.env.PW_CHROMIUM_EXECUTABLE});
const results=[];
const errors=[];
const timeout=12000;
if(output) await mkdir(output,{recursive:true});

try {
  for(const [width,height] of viewports){
    const context=await browser.newContext({viewport:{width,height},reducedMotion:'reduce',hasTouch:width<=430,isMobile:width<=430});
    const page=await context.newPage();
    const device=width+'x'+height;
    page.on('pageerror',e=>errors.push({device,issue:e.message}));
    page.on('response',r=>{if(r.status()>=400)errors.push({device,issue:r.status()+' '+r.url()})});
    const el=selector=>page.locator(selector);
    async function check(name,run,requireSelector,{aboveFold=false}={}){
      const entry={device,name,ok:false,findings:[]};
      results.push(entry);
      try {
        await run();
        const required=el(requireSelector).first();
        await required.waitFor({state:'visible',timeout});
        const layout=await required.evaluate(node=>{
          const target=node instanceof HTMLInputElement && node.type==='checkbox' ? node.labels?.[0]??node : node;
          const r=target.getBoundingClientRect();
          const isControl=node.matches('button,a[href],input,select');
          return {overflows:document.documentElement.scrollWidth>innerWidth+1,
            aboveFold:r.top>=-1 && r.bottom<=innerHeight+1 && r.left>=-1 && r.right<=innerWidth+1,
            height:Math.round(r.height),isControl};
        });
        if(layout.overflows)entry.findings.push('horizontal overflow');
        if(aboveFold&&!layout.aboveFold)entry.findings.push('primary control not fully visible at rest');
        if(layout.isControl&&layout.height<24)entry.findings.push('tiny control: '+layout.height+'px');
        if(output&&[320,390,667,1280].includes(width)&&['title','board','nudge','shop','codex'].includes(name)){
          await page.evaluate(()=>document.fonts.ready);
          await page.screenshot({path:join(output,device+'-'+name+'.png'),fullPage:true});
        }
        entry.ok=entry.findings.length===0;
      }catch(e){entry.findings.push(String(e.message??e).split('\n')[0])}
    }
    const navigate=async path=>{await page.goto(new URL(path,origin).toString());};
    const close=async()=>{if(await el('#dialog').isVisible())await page.keyboard.press('Escape');};
    const panel=id=>async()=>{await close();await el(id).click({timeout});};
    await check('title',()=>navigate('/'),'#menu-start',{aboveFold:true});
    await check('help',panel('#menu-help'),'#dialog-title');
    await check('settings',panel('#menu-options'),'#reduced');
    await check('records',panel('#menu-records'),'.trophies li');
    await check('custom',panel('#menu-new'),'#new-game select');
    await check('daily',panel('#menu-daily'),'#new-game .primary');
    await check('codex',async()=>{await close();await navigate('/codex.html')},'#query');
    await check('board',async()=>{await navigate('/');await el('#menu-start').click({timeout});},'#roll',{aboveFold:height<=400});
    await check('nudge',async()=>await el('#roll').click({timeout}),'#keep',{aboveFold:height<=400});
    await check('shop',async()=>{
      await el('#keep').click({timeout});
      await page.waitForFunction(()=>document.getElementById('total')?.textContent==='286',null,{timeout});
      for(let index=0;index<5;index++){
        if(await el('#next').isVisible())break;
        await el('#roll').click({timeout});
        await el('#keep').click({timeout});
      }
    },'#next');
    await context.close();
  }
}finally{await browser.close();}
const summary={checks:results.length,passed:results.filter(r=>r.ok).length,findings:results.filter(r=>!r.ok),errors};
if(output) await writeFile(join(output,'report.json'),JSON.stringify({summary,results},null,2)+'\n');
console.log(JSON.stringify(summary,null,2));
if(summary.findings.length||errors.length)process.exitCode=1;
