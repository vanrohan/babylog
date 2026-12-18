import {expectEndTime,setWheel,typeEntryTime} from './entry-time-helpers.ts';
import {expect,saveEntry,test} from './test.ts';

test('Note saves text and one editable timestamp',async({page,request},info)=>{
 for(const entry of await (await request.get('/api/entries?day=2026-09-11')).json()){
  expect((await request.delete('/api/entries/'+entry.id,{data:{version:entry.version}})).ok()).toBe(true);
 }
 if(info.project.name.includes('phone'))await page.setViewportSize({width:320,height:844});
 await page.goto('/');
 await page.getByRole('textbox',{name:'Diary date',exact:true}).fill('2026-09-11');
 await page.getByRole('button',{name:'Add an entry',exact:true}).click();
 await page.getByRole('button',{name:'Bath',exact:true}).click();
 await typeEntryTime(page,'start','2026-09-11T09:05');
 await typeEntryTime(page,'end','2026-09-11T09:15');
 await page.locator('.entry-details summary').click();
 await page.getByRole('checkbox',{name:'Pee',exact:true}).check();
 await page.getByRole('textbox',{name:'Temperature',exact:true}).fill('invalid');
 const noteChoice=page.getByRole('button',{name:'Note',exact:true});
 await noteChoice.click();
 await expect(page.getByRole('listbox',{name:'Note minute'})).toBeVisible();
 await expect(noteChoice).toHaveAttribute('aria-pressed','true');
 await expect(page.getByRole('region',{name:'End time',exact:true})).toHaveCount(0);
 await expect(page.getByRole('textbox',{name:'Temperature',exact:true})).toHaveCount(0);
 await page.getByRole('button',{name:'Bath',exact:true}).click();
 await expectEndTime(page,'2026-09-11T09:15');
 await expect(page.getByRole('checkbox',{name:'Pee',exact:true})).toBeChecked();
 await expect(page.getByRole('textbox',{name:'Temperature',exact:true})).toHaveValue('invalid');
 await noteChoice.click();
 const note=page.getByRole('textbox',{name:'Note',exact:true});
 await note.fill('   ');
 await page.locator('.entry-save-footer .save-button').click();
 await expect(note).toBeFocused();
 await expect(page.getByRole('alert')).toHaveText('Enter a note.');
 expect(await (await request.get('/api/entries?day=2026-09-11')).json()).toEqual([]);
 const text='  Settled after a walk.\nLooked at the window.  ';
 await note.fill(text);
 await page.getByRole('button',{name:'Hide entry form',exact:true}).click();
 await page.getByRole('button',{name:'Resume draft',exact:true}).click();
 await expect(note).toHaveValue(text);
 const noteTime=page.getByRole('region',{name:'Note time',exact:true});
 await expect(noteTime).toContainText('2026-09-11 at 09:05');
 await expect(page.getByRole('listbox',{name:'Note hour'})).toBeVisible();
 await setWheel(page,'Note minute',6,59);
 await expect(noteTime).toContainText('2026-09-11 at 09:06');
 expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
 await page.locator('#entry-form').screenshot({path:info.outputPath('note-form.png')});
 await saveEntry(page);

 await page.getByLabel('Filter activities').selectOption('note');
 const edit=page.getByRole('button',{name:'Edit Note at 09:06',exact:true});
 await edit.click();
 await expect(note).toHaveValue(text);
 await expect(page.getByRole('button',{name:'Change note time'})).toHaveAttribute('aria-expanded','false');
 await page.getByRole('button',{name:'Change note time'}).click();
 await expect(page.getByRole('listbox',{name:'Note minute'})).toHaveAttribute('aria-activedescendant','Note-minute-6');
 await note.fill('Updated observation.');
 await saveEntry(page,'Save changes');
 await edit.click();
 await page.locator('#entry-form summary').getByText('Undo last edit',{exact:true}).click();
 await page.getByRole('button',{name:'Restore previous entry',exact:true}).click();
 await expect(page.locator('#entry-toggle')).toHaveAttribute('aria-expanded','false');
 const exported=await (await request.get('/api/export')).json();
 expect(exported.entries).toEqual(expect.arrayContaining([expect.objectContaining({
  activity:'note',startAt:'2026-09-11T07:06:00.000Z',endAt:null,status:'completed',notes:text,
  pee:false,poo:false,temperature:null
 })]));

 await page.getByRole('button',{name:'Dashboard',exact:true}).click();
 await page.getByRole('button',{name:'Day',exact:true}).click();
 await page.getByLabel('Dashboard date').fill('2026-09-11');
 await page.getByLabel('Dashboard activity').selectOption('other');
 await page.getByRole('button',{name:'Note 09:06',exact:true}).click();
 const details=page.getByRole('article',{name:'Entry details'});
 await expect(details).toContainText('Time: 2026-09-11 09:06');
 await expect(details).not.toContainText('Duration');
});

test('Quick Note capture uses the current time and a text edit keeps the exact timestamp',async({page,request},info)=>{
 await page.clock.setFixedTime(new Date('2026-09-12T08:00:00.000Z'));
 await page.goto('/');
 await page.getByRole('button',{name:'Add an entry',exact:true}).click();
 const instant='2026-09-12T10:13:17.123Z';
 await page.clock.setFixedTime(new Date(instant));
 await page.getByRole('button',{name:'Note',exact:true}).click();
 const text=page.getByRole('textbox',{name:'Note',exact:true});
 await text.fill('Quick capture '+info.project.name);
 await saveEntry(page);
 const row=page.locator('.timeline-entry').filter({hasText:'Quick capture '+info.project.name});
 await row.getByRole('button',{name:'Edit Note at 12:13',exact:true}).click();
 const revised='Updated capture '+info.project.name;
 await text.fill(revised);
 await saveEntry(page,'Save changes');
 const entries=(await (await request.get('/api/export')).json()).entries;
 expect(entries).toEqual(expect.arrayContaining([expect.objectContaining({activity:'note',startAt:instant,notes:revised,endAt:null})]));
});
