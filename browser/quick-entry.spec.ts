import {test,expect} from './test.ts';
import {typeEntryTime,expectEntryTime} from './entry-time-helpers.ts';

test.beforeEach(async({page,request})=>{
 for(const entry of await (await request.get('/api/entries')).json())await request.delete('/api/entries/'+entry.id,{data:{version:entry.version}});
 await page.clock.setFixedTime(new Date('2026-12-13T15:24:00Z'));
 await page.goto('/');
 await expect(page.getByRole('region',{name:'Latest Care'})).toBeVisible();
});

test('a fresh feed starts at the tap after idle and keeps exact seconds',async({page,request})=>{
 const instant='2026-12-13T16:01:13.123Z';
 await page.clock.setFixedTime(new Date(instant));
 await page.getByRole('button',{name:'Add feeding',exact:true}).click();
 await expect(page.getByRole('button',{name:'Change start time'})).toHaveCount(0);
 await expect(page.getByRole('listbox',{name:'Start hour'})).toBeVisible();
 await expect(page.getByRole('listbox',{name:'Start minute'})).toBeVisible();
 await expectEntryTime(page,'start','2026-12-13T17:01');
 await expect(page.getByLabel('Temperature')).toBeHidden();
 await page.getByRole('button',{name:'Right',exact:true}).click();
 await page.getByRole('button',{name:'Start feeding',exact:true}).click();
 await expect(page.getByLabel('Active timers')).toContainText('Right');
 const [entry]=await (await request.get('/api/entries')).json();
 expect(entry.startAt).toBe(instant);
 await page.clock.setFixedTime(new Date('2026-12-13T16:43:13.123Z'));
 await page.evaluate(()=>window.dispatchEvent(new Event('focus')));
 await expect(page.getByLabel('Active timers')).toContainText('42 min');
 await page.getByRole('button',{name:/Edit active Feeding/}).click();
 const end=page.getByRole('button',{name:'End now'});
 await expect(end).toBeDisabled();
 await page.getByRole('button',{name:'Hide entry form'}).click();
 await expect(end).toBeDisabled();
 await page.getByRole('button',{name:'Cancel edit'}).click();
 await expect(end).toBeEnabled();
});

test('a hidden overnight draft survives date navigation and an unrelated edit',async({page,request})=>{
 await request.post('/api/entries',{data:{activity:'bath',startAt:'2026-12-12T10:00:00Z'}});
 await page.reload();
 await page.getByRole('button',{name:'Add sleep'}).click();
 await typeEntryTime(page,'start','2026-12-13T23:59');
 await typeEntryTime(page,'end','2026-12-14T00:14');
 await page.getByRole('button',{name:'Hide entry form'}).click();
 await page.getByRole('button',{name:'Previous day'}).click();
 await page.getByRole('button',{name:'Edit Bath at 11:00'}).click();
 await page.getByRole('button',{name:'Cancel edit'}).click();
 await page.getByRole('button',{name:/Resume draft/}).click();
 await expect(page.getByRole('listbox',{name:'Start hour'})).toBeVisible();
 await expectEntryTime(page,'start','2026-12-13T23:59');
 await expectEntryTime(page,'end','2026-12-14T00:14');
 await page.getByRole('button',{name:'Save sleep',exact:true}).click();
 await expect(page.locator('.toast')).toContainText('Entry saved.');
 const records=await (await request.get('/api/entries')).json();
 expect(records).toContainEqual(expect.objectContaining({activity:'sleep',startAt:'2026-12-13T22:59:00.000Z',endAt:'2026-12-13T23:14:00.000Z'}));
});

test('Dashboard Day uses the chosen date and shows details beside a record',async({page,request})=>{
 for(let i=0;i<6;i++)await request.post('/api/entries',{data:{activity:'bath',startAt:'2026-12-10T1'+i+':00:00Z'}});
 await page.goto('/dashboard?view=day&date=2026-12-10');
 await expect(page.locator('.dashboard-entry')).toHaveCount(6);
 const first=page.locator('.dashboard-entry').first();
 await first.click();
 await expect(page.locator('.dashboard-entry.is-open + .entry-inspector').getByRole('button',{name:'Edit in time log'})).toBeInViewport({ratio:1});
 await page.getByRole('button',{name:'Add an entry'}).click();
 await expect(page.getByLabel('Start date',{exact:true})).toHaveValue('2026-12-10');
 await expect(page.getByRole('listbox',{name:'Start minute'})).toBeVisible();
 await expect(page.getByRole('button',{name:'Nappy change',exact:true})).toBeInViewport();
});

test('quick nappy supports keeping and discarding a draft before a fresh save',async({page,request})=>{
 await page.setViewportSize({width:320,height:640});
 const add=page.getByRole('button',{name:'Add nappy change'});
 await add.click();
 const pee=page.getByLabel('Pee',{exact:true}),poo=page.getByLabel('Poo',{exact:true});
 await expect(page.getByLabel('Temperature')).toBeHidden();
 await expect(page.getByRole('listbox',{name:'Start minute'})).toBeVisible();
 const start=(await page.locator('.entry-time-start').boundingBox())!;
 const footer=(await page.locator('.entry-save-footer').boundingBox())!;
 for(const finding of [pee,poo]){
  await expect(finding).toBeInViewport({ratio:1});
  const box=(await finding.boundingBox())!;
  expect(box.y+box.height).toBeLessThanOrEqual(Math.min(start.y,footer.y));
 }
 await pee.check();await poo.check();
 await page.getByRole('button',{name:'Discard draft'}).click();
 await page.getByRole('button',{name:'Keep draft'}).click();
 await expect(pee).toBeChecked();
 await page.getByRole('button',{name:'Sleep',exact:true}).click();
 await expect(poo).toBeVisible();await expect(poo).toBeChecked();
 await page.getByRole('button',{name:'Discard draft'}).click();
 await page.getByRole('button',{name:'Discard',exact:true}).click();
 expect(await (await request.get('/api/entries')).json()).toEqual([]);
 await add.click();
 await expect(pee).not.toBeChecked();await expect(poo).not.toBeChecked();
 await poo.check();
 await page.getByRole('button',{name:'Save nappy',exact:true}).click();
 await expect(page.locator('.timeline-entry')).toHaveCount(1);
 expect(await (await request.get('/api/entries')).json()).toEqual([expect.objectContaining({activity:'nappy',pee:false,poo:true})]);
});

test('quick sleep follows Berlin midnight and respects a selected past day',async({page})=>{
 await page.clock.setFixedTime(new Date('2026-12-13T23:05:11Z'));
 await page.getByRole('button',{name:'Add sleep'}).click();
 const start=page.getByRole('region',{name:'Start time',exact:true});
 await expect(start).toContainText('2026-12-14 at 00:05');
 await page.getByRole('button',{name:'Discard draft'}).click();
 await page.getByRole('button',{name:'Discard',exact:true}).click();
 await page.getByRole('button',{name:'Previous day'}).click();
 await page.getByRole('button',{name:'Add sleep'}).click();
 await expect(start).toContainText('2026-12-13 at 00:05');
});

test('reopening a record and declining a switch preserve the edit',async({page,request})=>{
 for(const hour of ['10','11'])await request.post('/api/entries',{data:{activity:'bath',startAt:'2026-12-13T'+hour+':00:00Z',notes:'Original'}});
 await page.reload();
 const first=page.getByRole('button',{name:'Edit Bath at 11:00'});
 await first.click();
 const notes=page.getByLabel('Notes');
 await notes.fill('Revised');
 await page.getByRole('button',{name:'Hide entry form'}).click();
 const refresh=page.waitForResponse('**/api/entries');
 await page.evaluate(()=>window.dispatchEvent(new Event('focus')));await refresh;
 await first.click();await expect(notes).toHaveValue('Revised');
 page.once('dialog',dialog=>dialog.dismiss());
 await page.getByRole('button',{name:'Edit Bath at 12:00'}).click();
 await expect(notes).toHaveValue('Revised');
 await page.getByRole('button',{name:'Dashboard',exact:true}).click();
 await page.getByRole('button',{name:'Resume edit'}).click();
 await expect(page.getByRole('button',{name:'Hide entry form'})).toBeInViewport();
 await expect(notes).toHaveValue('Revised');
 page.once('dialog',dialog=>dialog.accept());
 await page.getByRole('button',{name:'Edit Bath at 12:00'}).click();
 await expect(page.getByRole('button',{name:'Change start time'})).toContainText('12:00');
 await expect(notes).toHaveValue('Original');
 await notes.fill('Second bath');
 await page.getByRole('button',{name:'Save changes'}).click();
 await expect(page.locator('.toast')).toContainText('Entry saved.');
 const records=await (await request.get('/api/entries')).json();
 expect(records).toEqual(expect.arrayContaining([
  expect.objectContaining({startAt:'2026-12-13T10:00:00.000Z',notes:'Original'}),
  expect.objectContaining({startAt:'2026-12-13T11:00:00.000Z',notes:'Second bath'})
 ]));
});

test('dark mode follows the device and the whole day fits the phone',async({page,request},info)=>{
 await request.post('/api/entries',{data:{activity:'nappy',startAt:'2026-12-12T22:30:00Z',pee:true}});
 await page.reload();
 await page.setViewportSize({width:320,height:700});
 await page.emulateMedia({colorScheme:'light'});
 const root=page.locator('html');
 await expect(root).toHaveCSS('background-color','rgb(247, 247, 251)');
 await page.getByRole('button',{name:'Add feeding'}).click();
 const selected=page.getByRole('button',{name:'Today',exact:true,pressed:true});
 for(const colorScheme of ['light','dark'] as const){
  await page.emulateMedia({colorScheme});
  const contrast=await selected.evaluate(button=>{
   function luminance(rgb:string){
    const [r,g,b]=rgb.match(/\d+/g)!.map(Number).map(n=>n/255).map(v=>v<=0.04045?v/12.92:((v+0.055)/1.055)**2.4);
    return 0.2126*r+0.7152*g+0.0722*b;
   }
   const style=getComputedStyle(button),a=luminance(style.color),b=luminance(style.backgroundColor);
   return (Math.max(a,b)+0.05)/(Math.min(a,b)+0.05);
  });
  expect(contrast).toBeGreaterThanOrEqual(4.5);
 }
 await expect(root).toHaveCSS('background-color','rgb(18, 20, 29)');
 await expect(page.locator('#entry-form')).toHaveCSS('background-color','rgb(27, 29, 41)');
 await page.screenshot({path:info.outputPath('dark-feed.png')});
 await page.getByRole('button',{name:'Dashboard',exact:true}).click();
 const overview=page.getByRole('region',{name:'Care timeline',exact:true});
 await expect(overview).toBeVisible();
 expect(await overview.evaluate(el=>el.scrollWidth<=el.clientWidth)).toBe(true);
 const evening=overview.locator('.pattern-track.nappy .pattern-mark');
 await expect(evening).toHaveCount(1);
 const marker=(await evening.boundingBox())!,chart=(await overview.boundingBox())!;
 expect(marker.x).toBeGreaterThan(chart.x+chart.width*0.9);
 expect(marker.x+marker.width).toBeLessThanOrEqual(chart.x+chart.width);
 await page.getByRole('button',{name:'Resume draft'}).click();
 await expect(page.getByRole('button',{name:'Hide entry form'})).toBeInViewport();
 await expect(page.getByRole('listbox',{name:'Start minute'})).toBeVisible();
});
