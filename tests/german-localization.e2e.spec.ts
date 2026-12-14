import {test,expect,type Locator,type Page} from '@playwright/test';
const routes=['/de/','/de/ja-nein-generator/','/de/namensrad/'];
const englishRoutes=['/','/random-number-wheel/',...[2,3,4,5,6,7,8,10,15,20,30,50,100,200,1000,10000].map(n=>'/random-number-wheel/1-'+n+'/'),'/random-letter-wheel/','/random-word-wheel/','/yes-or-no-wheel/','/tools/','/about/','/privacy/','/terms/','/contact/'];
const englishMenu=['/random-number-wheel/','/tools/','/#start'];
const germanMenu=routes;
const expectedLanguage=(path:string)=>path==='/'?'/de/':path==='/de/'?'/':path==='/de/ja-nein-generator/'?'/yes-or-no-wheel/':path==='/yes-or-no-wheel/'?'/de/ja-nein-generator/':path==='/de/namensrad/'?'/tools/':'/de/';
async function usable(link:Locator,width:number){
  await expect(link).toBeVisible();
  const bounds=await link.boundingBox();
  expect(bounds).not.toBeNull();
  expect(bounds!.x).toBeGreaterThanOrEqual(0);
  expect(bounds!.x+bounds!.width).toBeLessThanOrEqual(width+1);
  expect(bounds!.y+bounds!.height).toBeLessThan(160);
  expect(bounds!.height).toBeGreaterThanOrEqual(44);
  expect(await link.evaluate(el=>{const r=el.getBoundingClientRect();return el.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2))})).toBe(true);
}
async function verifyNavigation(page:Page,path:string,width:number){
  const de=path.startsWith('/de/');
  const menu=page.locator('header .nav-links a');
  expect(await menu.evaluateAll(links=>links.map(a=>a.getAttribute('href')))).toEqual(de?germanMenu:englishMenu);
  const current=page.locator('header .nav-links a[aria-current="page"]');
  if(de||path==='/random-number-wheel/'||path==='/tools/')await expect(current).toHaveAttribute('href',path);
  else await expect(current).toHaveCount(0);
  if(path.startsWith('/random-number-wheel/'))await expect(menu.first()).toHaveAttribute('data-current-section','true');
  const choice=page.locator('#language-nav a');
  await expect(choice).toHaveAttribute('href',expectedLanguage(path));
  await expect(choice).toHaveAttribute('lang',de?'en':'de');
  await expect(choice.locator('.locale-label>span')).toHaveText(de?'English':'Deutsch');
  await expect(choice).toHaveAttribute('data-language-destination',path==='/'||path==='/de/'?'alternate':path==='/yes-or-no-wheel/'||path==='/de/ja-nein-generator/'?'manual-tool':'directory');
  await expect(page.locator('header .brand')).toHaveAttribute('href',de?'/de/':'/');
  await expect(page.locator('footer .brand')).toHaveAttribute('href',de?'/de/':'/');
  for(const link of await menu.all())await usable(link,width);
  await usable(choice,width);
}
test('German routes have consistent navigation, localized workbench, and usable language entry at desktop and mobile widths',async({page},testInfo)=>{
  test.setTimeout(90000);
  for(const width of [320,390,430,768,900,1440]){
    await page.setViewportSize({width,height:900});
    for(const path of routes){
      await page.goto(path);
      await expect(page.locator('html')).toHaveAttribute('lang','de');
      await expect(page.locator('h1')).toHaveCount(1);
      await verifyNavigation(page,path,width);
      if(width===390||width===1440)await page.screenshot({path:testInfo.outputPath('de-nav-'+(path==='/de/'?'home':path.split('/')[2])+'-'+width+'.png'),animations:'disabled'});
      await expect(page.locator('[data-wheel-app]')).toHaveAttribute('data-locale','de');
      await expect(page.locator('[data-action=pick]')).toContainText('Rad drehen');
    }
  }
});
test('German name draws and no-repeat share the secure engine without translating user data',async({page})=>{
  await page.goto('/de/namensrad/');
  await page.locator('[data-role=entries]').fill('Anna\nBen');
  await page.locator('[data-mode=quick]').click();
  await page.locator('[data-role=remove]').check();
  const pick=page.locator('[data-action=pick]');
  await pick.click();
  const result=page.locator('[data-role=result]');
  await expect(result).toHaveText(/^(Anna|Ben)$/);
  const first=await result.textContent();
  await pick.click();
  await expect(result).toHaveText(first==='Anna'?'Ben':'Anna');
  await expect(page.locator('[data-role=candidate-count]')).toContainText('0');
  await expect(page.locator('[data-role=feedback]')).toContainText('Ziehung');
  await page.locator('[data-action=share]').click();
  await expect(page.locator('[data-role=share-preview]')).toBeVisible();
  await expect(page.locator('[data-role=share-preview-warning]')).toContainText('vertraulichen');
});
test('German yes/no results, question and round status are localized while stable tally keys still work',async({page})=>{
  await page.goto('/de/ja-nein-generator/');
  await page.locator('[data-role=question]').fill('Brettspiel?');
  await expect(page.locator('[data-role=question-display]')).toHaveText('Frage: Brettspiel?');
  await page.locator('[data-mode=quick]').click();
  await page.locator('[data-action=pick]').click();
  await expect(page.locator('[data-role=result]')).toHaveText(/^(Ja|Nein)$/);
  await expect(page.locator('[data-role=round-status]')).toContainText('1 Ziehung');
  const tally=await page.locator('[data-tally]').allTextContents();
  expect(tally.reduce((sum,n)=>sum+Number(n),0)).toBe(1);
  await page.locator('[data-role=decision-mode]').selectOption('yesnomaybe');
  await page.locator('.probability-panel summary').click();
  await expect(page.locator('[data-role=probability-list]')).toContainText('Vielleicht');
});
test('German browser preference is advisory; real links, dismissal, and fallback preserve the requested URL',async({browser})=>{
  const context=await browser.newContext({locale:'de-DE',viewport:{width:390,height:844}});
  const page=await context.newPage();
  await page.goto('/');
  await expect(page.locator('#language-notice')).toBeVisible();
  await expect(page).toHaveURL(/\/$/);
  await page.locator('[data-locale-dismiss]').click();
  await page.reload();
  await expect(page.locator('#language-notice')).toBeHidden();
  await page.locator('#language-nav a').click();
  await expect(page).toHaveURL(/\/de\/$/);
  await expect(page.locator('html')).toHaveAttribute('lang','de');
  await page.goto('/de/namensrad/');
  await page.locator('#language-nav a').click();
  await expect(page).toHaveURL(/\/tools\/$/);
  await page.goto('/random-number-wheel/');
  await expect(page.locator('#language-notice')).toHaveCount(0);
  await expect(page.locator('#language-nav a')).toHaveAttribute('href','/de/');
  await context.close();
});

for(let offset=0;offset<englishRoutes.length;offset+=5){
  const batch=englishRoutes.slice(offset,offset+5);
  test('English navigation stays consistent across public routes '+(offset+1)+'–'+(offset+batch.length),async({page})=>{
    test.setTimeout(90000);
    for(const width of [320,1440]){
      await page.setViewportSize({width,height:900});
      for(const path of batch){
        const response=await page.goto(path);
        expect(response?.status()).toBe(200);
        await expect(page.locator('html')).toHaveAttribute('lang','en');
        await verifyNavigation(page,path,width);
      }
    }
  });
}
test('Every German menu and language link opens the intended route; footer brand retains language',async({page})=>{
  test.setTimeout(90000);
  for(const path of routes){
    for(const target of routes){
      await page.goto(path);
      await page.locator('header .nav-links a[href="'+target+'"]').click();
      await expect(page).toHaveURL(new URL(target,page.url()).href);
      await expect(page.locator('html')).toHaveAttribute('lang','de');
    }
    await page.goto(path);
    await page.locator('#language-nav a').click();
    await expect(page).toHaveURL(new URL(expectedLanguage(path),page.url()).href);
    await expect(page.locator('html')).toHaveAttribute('lang','en');
    await page.goto(path);
    await page.locator('footer .brand').click();
    await expect(page).toHaveURL(new URL('/de/',page.url()).href);
  }
  await page.goto('/yes-or-no-wheel/');
  await page.locator('#language-nav a').click();
  await expect(page).toHaveURL(new URL('/de/ja-nein-generator/',page.url()).href);
});

test('Language navigation remains usable without JavaScript',async({browser})=>{
  const context=await browser.newContext({javaScriptEnabled:false,viewport:{width:320,height:850}});
  const page=await context.newPage();
  await page.goto('/');
  await expect(page.locator('#language-notice')).toBeHidden();
  await page.locator('#language-nav a').click();
  await expect(page.locator('html')).toHaveAttribute('lang','de');
  await page.locator('header .nav-links a[href="/de/namensrad/"]').click();
  await expect(page).toHaveURL(new URL('/de/namensrad/',page.url()).href);
  await page.locator('#language-nav a').click();
  await expect(page).toHaveURL(new URL('/tools/',page.url()).href);
  await context.close();
});
