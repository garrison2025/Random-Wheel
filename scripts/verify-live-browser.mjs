/** Production-only browser smoke, isolated browser profiles and dummy entries.
 * No persistent server mutations; run after the expected deployment is confirmed.
 */
import assert from 'node:assert/strict';
import {mkdir,writeFile} from 'node:fs/promises';
import {chromium,devices} from '@playwright/test';
const origin='https://numberspinner.com';
const browser=await chromium.launch({headless:true});
const observations=[];
await mkdir('live-browser-evidence',{recursive:true});
try{
 for(const [profile,settings] of [['desktop',{viewport:{width:1440,height:900}}],['mobile',{...devices['iPhone 13'],defaultBrowserType:undefined}]]){
  const context=await browser.newContext({...settings,reducedMotion:'reduce',locale:'en-US'});
  const page=await context.newPage();
  const errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  const load=async(path)=>{
   errors.length=0;
   const response=await page.goto(origin+path,{waitUntil:'domcontentloaded',timeout:30000});
   assert.equal(response?.status(),200,path);
   assert.equal(new URL(page.url()).pathname,path);
   const sha=await page.locator('meta[name=number-spinner-deployment]').getAttribute('content');
   if(process.env.GITHUB_EVENT_NAME==='push')assert.equal(sha,process.env.GITHUB_SHA,'production revision mismatch');
   await page.locator('[data-wheel-app]').waitFor({state:'visible'});
   await page.evaluate(()=>document.fonts.ready);
   assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=document.documentElement.clientWidth+1),'horizontal overflow '+path);
   assert.equal(await page.locator('html').getAttribute('lang'),path.startsWith('/de/')?'de':'en');
   return sha;
  };
  for(const path of ['/','/de/','/de/namensrad/']){
   const revision=await load(path);
   const entries=page.locator('[data-role=entries]');
   await entries.fill('Audit Alpha\nAudit Beta');await entries.dispatchEvent('change');
   await page.locator('[data-role=remove]').check();
   await page.locator('[data-action=pick]').click();
   const result=page.locator('[data-role=result]');
   const first=await result.textContent();
   assert.ok(['Audit Alpha','Audit Beta'].includes(first),path+' first pick');
   const disc=page.locator('[data-role=wheel-disc]');
   const transform=await disc.evaluate(el=>el.style.transform);
   await page.locator('[data-palette=ocean]').click();
   assert.deepEqual(await disc.locator('.wheel-label').allTextContents(),['Audit Alpha','Audit Beta']);
   assert.equal(await disc.evaluate(el=>el.style.transform),transform);
   await page.locator('[data-action=pick]').click();
   const second=await result.textContent();
   assert.ok(['Audit Alpha','Audit Beta'].includes(second)&&second!==first,path+' second pick');
   await page.screenshot({path:'live-browser-evidence/'+profile+'-'+(path==='/'?'home':path.replaceAll('/','_'))+'.png'});
   assert.deepEqual(errors,[]);
   observations.push({profile,path,revision,check:'unique draws, recolor, mobile width, no JS errors'});
  }
  {
   const path='/de/ja-nein-generator/',revision=await load(path);
   await page.locator('[data-mode=quick]').click();await page.locator('[data-role=remove]').check();
   const result=page.locator('[data-role=result]');
   await page.locator('[data-action=pick]').click();const first=await result.textContent();
   assert.match(first,/^(Ja|Nein)$/);
   assert.match(await page.locator('[data-role=round-status]').textContent(),/Ohne Wiederholung/);
   await page.locator('[data-action=pick]').click();assert.notEqual(await result.textContent(),first);
   assert.match(await page.locator('[data-role=round-status]').textContent(),/Starte eine neue Runde/);
   await page.screenshot({path:'live-browser-evidence/'+profile+'-de-yesno.png'});
   assert.deepEqual(errors,[]);
   observations.push({profile,path,revision,check:'localized no-repeat status, unique results, mobile width'});
  }
  {
   const path='/random-number-wheel/1-100/',revision=await load(path);
   // The extra instant panel is deliberately mobile-only; exercise each visible UI.
   await page.locator(profile==='mobile'?'[data-action=instant-pick]':'[data-action=pick]').click();
   const number=Number(await page.locator(profile==='mobile'?'[data-role=instant-result]':'[data-role=result]').textContent());
   assert.ok(Number.isInteger(number)&&number>=1&&number<=100);
   assert.deepEqual(errors,[]);
   observations.push({profile,path,revision,check:'instant number, mobile width, no JS errors'});
  }
  await context.close();
 }
}finally{
 await browser.close();
 await writeFile('live-browser-evidence/results.json',JSON.stringify(observations,null,2)+'\n');
 console.log(JSON.stringify(observations,null,2));
}
console.log('Production browser smoke: '+observations.length+' scenarios passed.');
