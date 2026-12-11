
import {expect,test} from '@playwright/test';

test('a horizontal touch swipe spins exactly once; vertical scrolling does not draw',async({page})=>{
  await page.goto('/');
  await page.locator('[data-mode=quick]').click();
  const wheel=page.locator('[data-role=wheel-wrap]');
  await wheel.dispatchEvent('pointerdown',{pointerId:11,pointerType:'touch',isPrimary:true,clientX:80,clientY:170});
  await wheel.dispatchEvent('pointerup',{pointerId:11,pointerType:'touch',isPrimary:true,clientX:180,clientY:180});
  await expect(page.locator('[data-role=history] .history-chip')).toHaveCount(1);
  await wheel.dispatchEvent('pointerdown',{pointerId:12,pointerType:'touch',isPrimary:true,clientX:80,clientY:90});
  await wheel.dispatchEvent('pointerup',{pointerId:12,pointerType:'touch',isPrimary:true,clientX:90,clientY:220});
  await expect(page.locator('[data-role=history] .history-chip')).toHaveCount(1);
});

test('animated draw hides previous winner until the new draw has finished',async({page})=>{
  await page.goto('/');
  await page.locator('[data-mode=quick]').click();
  await page.locator('[data-action=pick]').click();
  await expect(page.locator('[data-role=result]')).not.toHaveText('Ready when you are');
  await page.locator('[data-mode=spin]').click();
  await page.locator('[data-action=pick]').click();
  await expect(page.locator('[data-role=result]')).toHaveText('Spinning…');
  await expect(page.locator('[data-action=pick]')).toBeDisabled();
  await expect(page.locator('[data-role=result]')).toContainText(/Alex|Jordan|Taylor|Morgan|Casey|Sam/,{timeout:7000});
  await expect(page.locator('[data-role=history] .history-chip')).toHaveCount(2);
});

test('reduced motion completes immediately and omits spark animations',async({page})=>{
  await page.emulateMedia({reducedMotion:'reduce'});
  await page.goto('/');
  await page.locator('[data-action=pick]').click();
  await expect(page.locator('[data-role=result]')).not.toHaveText('Spinning…');
  await expect(page.locator('.winner-spark')).toHaveCount(0);
});

test('large range quick drawing stays responsive under a conservative lab budget',async({page})=>{
  await page.goto('/random-number-wheel/1-100/');
  await page.locator('[data-role=max]').fill('10000');
  await page.locator('[data-role=max]').dispatchEvent('change');
  await expect(page.locator('[data-role=candidate-count]')).toContainText('10000 active');
  const time=await page.evaluate(()=>{
    const before=performance.now();
    const el=document.querySelector<HTMLButtonElement>('[data-action=pick]')!;
    el.click();
    return performance.now()-before;
  });
  expect(time).toBeLessThan(2000);
  const result=Number(await page.locator('[data-role=result]').innerText());
  expect(result).toBeGreaterThanOrEqual(1);
  expect(result).toBeLessThanOrEqual(10000);
});

test('mid-spin reduced motion settles the sampled sector exactly once and restores animation',async({page})=>{
  await page.emulateMedia({reducedMotion:'no-preference'});
  await page.goto('/');
  await page.locator('[data-role=entries]').fill('Alpha\nBeta\nGamma');
  await page.locator('[data-role=remove]').check();
  await page.locator('[data-mode=spin]').click();
  await page.locator('[data-role=speed]').selectOption('fast');
  await page.locator('[data-action=pick]').click();
  await expect(page.locator('[data-role=result]')).toHaveText('Spinning…');
  const landing=await page.locator('.wheel-label').first().evaluate(e=>(e.parentElement as HTMLElement).style.transform);
  const angle=Number(landing.match(/rotate\(([-.\d]+)deg\)/)?.[1]);
  expect(Number.isFinite(angle)).toBeTruthy();
  const target=['Alpha','Beta','Gamma'][Math.floor(((360-angle%360)%360)/120)];
  await page.emulateMedia({reducedMotion:'reduce'});
  await expect(page.locator('[data-role=result]')).toHaveText(target!,{timeout:1000});
  await expect(page.locator('.history-chip')).toHaveCount(1);
  await expect(page.locator('.winner-spark')).toHaveCount(0);
  await page.waitForTimeout(1750);
  await expect(page.locator('.history-chip')).toHaveCount(1);
  await page.locator('[data-action=pick]').click();
  await expect(page.locator('.history-chip')).toHaveCount(2);
  expect(new Set(await page.locator('.history-chip').allTextContents()).size).toBe(2);
  await page.emulateMedia({reducedMotion:'no-preference'});
  await page.locator('[data-action=pick]').click();
  await expect(page.locator('[data-role=result]')).toHaveText('Spinning…');
  const duration=await page.locator('.wheel-label').first().evaluate(e=>getComputedStyle(e.parentElement!).transitionDuration);
  expect(parseFloat(duration)).toBeGreaterThan(0);
  await expect(page.locator('.history-chip')).toHaveCount(3,{timeout:3500});
  expect(new Set(await page.locator('.history-chip').allTextContents()).size).toBe(3);
});

test('repeat-enabled wheel resumes visual rotation after reduced-motion pick',async({page})=>{
  await page.emulateMedia({reducedMotion:'reduce'});
  await page.goto('/');
  await page.locator('[data-role=remove]').uncheck();
  await page.locator('[data-mode=spin]').click();
  await page.locator('[data-role=speed]').selectOption('fast');
  await page.locator('[data-action=pick]').click();
  await expect(page.locator('.history-chip')).toHaveCount(1);
  await page.emulateMedia({reducedMotion:'no-preference'});
  await page.locator('[data-action=pick]').click();
  await expect(page.locator('[data-role=result]')).toHaveText('Spinning…');
  const duration=await page.locator('.wheel-label').first().evaluate(e=>getComputedStyle(e.parentElement!).transitionDuration);
  expect(parseFloat(duration)).toBeGreaterThan(0);
  await expect(page.locator('.history-chip')).toHaveCount(2,{timeout:3500});
});
