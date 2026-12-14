import {test,expect} from '@playwright/test';
const routes=['/de/','/de/ja-nein-generator/','/de/namensrad/'];
test('German routes have consistent navigation, localized workbench, and usable language entry at desktop and mobile widths',async({page})=>{
  for(const width of [320,390,430,768,1440]){
    await page.setViewportSize({width,height:900});
    for(const path of routes){
      await page.goto(path);
      await expect(page.locator('html')).toHaveAttribute('lang','de');
      await expect(page.locator('h1')).toHaveCount(1);
      await expect(page.locator('header .nav-links a')).toHaveCount(3);
      await expect(page.locator('header .nav-links a[aria-current="page"]')).toHaveAttribute('href',path);
      const choice=page.locator('#language-nav a');
      await expect(choice).toBeVisible();
      const bounds=await choice.boundingBox();
      expect(bounds).not.toBeNull();
      expect(bounds!.x).toBeGreaterThanOrEqual(0);
      expect(bounds!.x+bounds!.width).toBeLessThanOrEqual(width+1);
      expect(bounds!.y+bounds!.height).toBeLessThan(150);
      const hit=await choice.evaluate(el=>{const r=el.getBoundingClientRect();return el.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2))});
      expect(hit).toBe(true);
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
  await expect(page.locator('[data-role=round-status]')).toContainText('1 Ziehungen');
  const tally=await page.locator('[data-tally]').allTextContents();
  expect(tally.reduce((sum,n)=>sum+Number(n),0)).toBe(1);
  await page.locator('[data-role=decision-mode]').selectOption('yesnomaybe');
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
  await expect(page).toHaveURL(/\/$/);
  await page.goto('/random-number-wheel/');
  await expect(page.locator('#language-notice')).toHaveCount(0);
  await expect(page.locator('#language-nav a')).toHaveAttribute('href','/de/');
  await context.close();
});
