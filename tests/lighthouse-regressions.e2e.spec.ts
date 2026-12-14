import {expect,test} from '@playwright/test';

test('audited mobile palette controls have usable touch targets and do not overlap or overflow',async({page})=>{
  for(const width of [320,390,412,560]){
    await page.setViewportSize({width,height:844});
    for(const path of ['/','/de/','/de/ja-nein-generator/','/de/namensrad/']){
      await page.goto(path);
      const palettes=page.locator('[data-palette]');
      await expect(palettes).toHaveCount(3);
      const bounds=await palettes.evaluateAll(nodes=>nodes.map(node=>{
        const {x,y,width,height}=node.getBoundingClientRect();
        return {x,y,width,height};
      }));
      for(const rect of bounds){
        expect(rect.width).toBeGreaterThanOrEqual(24);
        expect(rect.height).toBeGreaterThanOrEqual(24);
        expect(rect.x).toBeGreaterThanOrEqual(0);
        expect(rect.x+rect.width).toBeLessThanOrEqual(width+1);
      }
      for(let i=1;i<bounds.length;i++)expect(bounds[i]!.x).toBeGreaterThanOrEqual(bounds[i-1]!.x+bounds[i-1]!.width);
      expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(width+1);
      await page.locator('[data-palette=ocean]').click();
      await expect(page.locator('[data-palette=ocean]')).toHaveAttribute('aria-pressed','true');
    }
  }
});

test('homepage audit color pairs exceed WCAG AA text contrast',async({page})=>{
  await page.setViewportSize({width:412,height:823});
  await page.goto('/');
  const pairs=await page.evaluate(()=>{
    const specs=[
      ['.hero-copy p','.hero'],['.hero-points span','.hero'],
      ['.sidebar-kicker','.sidebar'],['.sidebar-intro','.sidebar'],
      ['.sidebar-label','.sidebar'],['.segment button[aria-pressed=false]','.segment'],
      ['.option-help','.sidebar'],['.field label > span','.sidebar'],
      ['.field-hint','.sidebar'],['.copy-block','.copy-block'],
      ['.sidebar-footnote','.sidebar'],['.section-intro','body'],
      ['.tool-card p','.tool-card'],['.tool-card .icon-tile','.icon-tile']
    ];
    const luminance=(color:string)=>{
      const channels=color.match(/[\d.]+/g)?.slice(0,3).map(n=>Number(n)/255);
      if(!channels||channels.length!==3)throw Error('Expected computed RGB: '+color);
      const linear=channels.map(v=>v<=.04045?v/12.92:((v+.055)/1.055)**2.4);
      return .2126*linear[0]!+.7152*linear[1]!+.0722*linear[2]!;
    };
    return specs.flatMap(([selector,bg])=>[...document.querySelectorAll(selector!)].map(el=>{
      const backdrop=el.closest(bg!)||document.querySelector(bg!);
      if(!backdrop)throw Error('Missing background '+bg);
      const foreground=luminance(getComputedStyle(el).color),background=luminance(getComputedStyle(backdrop).backgroundColor);
      return {selector,ratio:(Math.max(foreground,background)+.05)/(Math.min(foreground,background)+.05)};
    }));
  });
  expect(pairs.length).toBeGreaterThan(25);
  for(const pair of pairs)expect(pair.ratio,pair.selector).toBeGreaterThanOrEqual(4.5);
});

test('lazy probability details remain current after opening, editing and reopening',async({page})=>{
  await page.goto('/');
  const panel=page.locator('.probability-panel');
  const rows=panel.locator('li');
  const entries=page.locator('[data-role=entries]');
  await expect(rows).toHaveCount(0);
  await entries.fill('A | 3\nB | 1');
  await entries.dispatchEvent('change');
  await panel.locator('summary').click();
  await expect(rows).toHaveCount(2);
  await expect(rows.nth(0)).toContainText('75.0000%');
  await panel.locator('summary').click();
  await entries.fill('A | 1\nB | 1\nC | 2');
  await entries.dispatchEvent('change');
  await expect(rows).toHaveCount(0);
  await panel.locator('summary').click();
  await expect(rows).toHaveCount(3);
  await expect(rows.nth(2)).toContainText('50.0000%');
});


test('cold wheel initialization does not construct a probability formatter until German details are opened',async({page})=>{
  await page.addInitScript(()=>{
    const state=window as typeof window & {__probabilityFormatterCalls:number};
    state.__probabilityFormatterCalls=0;
    const original=Intl.NumberFormat;
    Intl.NumberFormat=new Proxy(original,{
      construct(target,args,newTarget){
        state.__probabilityFormatterCalls++;
        return Reflect.construct(target,args,newTarget);
      },
      apply(target,thisArg,args){
        state.__probabilityFormatterCalls++;
        return Reflect.apply(target,thisArg,args);
      }
    });
  });
  const calls=()=>page.evaluate(()=>(window as typeof window & {__probabilityFormatterCalls:number}).__probabilityFormatterCalls);
  for(const [path,decimal] of [['/','75.0000%'],['/de/','75,0000%']]){
    await page.goto(path!);
    await expect(page.locator('.wheel-disc .wheel-label').first()).toBeAttached();
    await expect(page.locator('[data-action=pick]')).toBeEnabled();
    expect(await calls()).toBe(0);
    await page.locator('[data-role=entries]').fill('A | 3\\nB | 1'.replace('\\n','\n'));
    await page.locator('[data-role=entries]').dispatchEvent('change');
    const panel=page.locator('.probability-panel');
    await expect(panel.locator('li')).toHaveCount(0);
    expect(await calls()).toBe(0);
    await panel.locator('summary').click();
    await expect(panel.locator('li').first()).toContainText(decimal!);
    expect(await calls()).toBe(path==='/de/'?1:0);
    await panel.locator('summary').click();
    await panel.locator('summary').click();
    await expect(panel.locator('li').first()).toContainText(decimal!);
    expect(await calls()).toBe(path==='/de/'?1:0);
  }
});

test('cold start, saved setup and corrupt shared setup keep their existing behavior',async({page})=>{
  await page.goto('/');
  const entries=page.locator('[data-role=entries]');
  const original=await entries.inputValue();
  await expect(page.locator('.wheel-label').first()).toBeAttached();
  await entries.fill('Saved A\nSaved B');
  await entries.dispatchEvent('change');
  await page.locator('[data-mode=quick]').click();
  await page.locator('[data-action=save]').click();
  await page.reload();
  await expect(entries).toHaveValue('Saved A\nSaved B');
  await expect(page.locator('.wheel-label')).toHaveText(['Saved A','Saved B']);
  await page.locator('[data-action=pick]').click();
  await expect(page.locator('[data-role=result]')).toHaveText(/^Saved [AB]$/);
  await page.goto('/#wheel=not-valid-json');
  // Hash-only navigation does not remount an Astro page; force a new document.
  await page.reload();
  await expect(entries).toHaveValue(original);
  await expect(page.locator('[data-role=feedback]')).toContainText('original defaults restored');
  await expect(page.locator('[data-action=pick]')).toBeEnabled();
});
