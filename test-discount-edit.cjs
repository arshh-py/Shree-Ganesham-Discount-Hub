const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const path=require('node:path');
(async()=>{
 const browser=await chromium.launch({headless:true,executablePath:'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe'});
 try{
 const context=await browser.newContext({acceptDownloads:true});await context.addInitScript(()=>{window.printCount=0;window.print=()=>{window.printCount++;};});
 const page=await context.newPage();page.setDefaultTimeout(8000);const errors=[],dialogs=[];let decline='';
 page.on('pageerror',e=>errors.push(e.message));page.on('dialog',d=>{dialogs.push(d.message());return decline&&d.message().includes(decline)?d.dismiss():d.accept();});
 const url='file:///'+path.resolve('index.html').replaceAll('\\','/');
 const ready=()=>page.waitForFunction(()=>!document.getElementById('savePrint').disabled);
 const all=()=>page.evaluate(()=>appStore.all('bills'));
 const add=async(name,qty,price)=>{await page.fill('#item',name);await page.fill('#qty',String(qty));await page.fill('#price',String(price));await page.click('#itemForm button');};
 const discount=async(value,type)=>{await page.selectOption('#discountType',type);await page.fill('#discount',String(value));};
 const save=async()=>{const n=dialogs.length,p=await page.evaluate(()=>printCount);await page.click('#savePrint');await page.waitForFunction(([p])=>printCount>p||!document.getElementById('savePrint').disabled,[p]);await ready();return dialogs.slice(n).join('|');};
 const entry=text=>page.locator('#history .entry',{hasText:text});
 const press=(text,name)=>entry(text).getByRole('button',{name,exact:true}).click();
 await page.goto(url);await ready();

 // Rupee discount, receipt and payment check against the net total.
 await page.fill('#customer','Asha');await add('Saree',1,1000);await discount(150,'amount');
 assert.equal(await page.textContent('#total'),'₹850.00');
 await page.fill('#cashAmount','1000');assert.match(await save(),/barabar/);assert.equal((await all()).length,0);
 await page.click('#allCash');await save();
 let [asha]=await all();assert.equal(asha.discount,150);assert.equal(asha.total,850);assert.equal(asha.payment.cash,850);
 let receipt=await page.textContent('#receipt');assert.match(receipt,/Subtotal: ₹1000\.00Discount: − ₹150\.00/);assert.match(receipt,/TOTAL: ₹850\.00/);
 assert.equal(await page.inputValue('#discount'),'0');

 // Percentage discount with paise rounding; invalid discounts are rejected.
 await page.fill('#customer','Bina');await add('Dupatta',3,33.33);
 await discount(101,'percent');assert.match(await save(),/100%/);
 await discount(100,'amount');assert.match(await save(),/subtotal/);
 await discount(-5,'amount');assert.match(await save(),/subtotal/);
 await discount(12.5,'percent');await page.click('#allOnline');await save();
 const bina=(await all()).find(b=>b.customer==='Bina');assert.equal(bina.discount,12.5);assert.equal(bina.total,87.49);assert.equal(bina.discountPercent,12.5);
 assert.match(await page.textContent('#receipt'),/Discount \(12\.5%\)/);

 // No discount leaves the slip as it was.
 await page.fill('#customer','Chand');await add('Shirt',1,500);await page.click('#allCash');await save();assert.doesNotMatch(await page.textContent('#receipt'),/Discount:|Subtotal/);

 // Modify keeps number and date, restores all fields, and does not add a sale.
 await press('Asha','Modify');
 assert.equal(await page.inputValue('#discount'),'150');assert.equal(await page.inputValue('#cashAmount'),'850');assert.ok(await page.isVisible('#editBanner'));assert.equal(await page.textContent('#savePrint'),'Update & print');
 await add('Blouse',1,200);await page.click('#allOnline');assert.doesNotMatch(await save(),/copy/);
 let state=await all(),edited=state.find(b=>b.id===asha.id);assert.equal(state.length,3);assert.equal(edited.date,asha.date);assert.equal(edited.total,1050);assert.deepEqual(edited.payment,{cash:0,online:1050,credit:0});assert.ok(edited.updatedAt);
 assert.match(await page.textContent('#receipt'),new RegExp(asha.id));assert.ok(!await page.isVisible('#editBanner'));assert.equal(await page.textContent('#savePrint'),'Save & print');
 await press('Bina','Modify');assert.equal(await page.inputValue('#discountType'),'percent');await page.click('#cancelEdit');
 assert.equal(await page.evaluate(()=>lines.length),0);assert.equal(await page.inputValue('#onlineAmount'),'0');assert.equal((await all()).find(b=>b.id===bina.id).total,87.49);

 // Opening a bill after Modify falls back to copy mode, never overwriting the original.
 await press('Bina','Modify');await entry('Chand').getByRole('button').first().click();assert.equal(await page.textContent('#savePrint'),'Save & print');await page.click('#allCash');assert.match(await save(),/copy/);assert.equal((await all()).length,4);

 // Delete: declining keeps the bill; accepting survives a reload.
 decline='delete karein';await press('Bina','Delete');assert.equal((await all()).length,4);decline='';
 await press('Bina','Delete');await page.waitForFunction(async()=>(await appStore.all('bills')).length===3);
 await page.reload();await ready();assert.ok(!(await all()).some(b=>b.id===bina.id),'deleted bill must not return');

 // Finalized day: both actions need a reopen; the old snapshot is archived.
 const finalize=async()=>{const d=page.waitForEvent('download');await page.click('#finalizeDay');await d;};
 await finalize();decline='reopen karein';
 await press('Asha','Delete');await page.waitForTimeout(300);assert.equal((await all()).length,3);
 await press('Asha','Modify');await discount(50,'amount');await page.click('#allCash');await save();assert.equal((await all()).find(b=>b.id===asha.id).total,1050,'declined reopen must not change the bill');assert.ok(await page.isVisible('#editBanner'));
 decline='';await save();assert.equal((await all()).find(b=>b.id===asha.id).total,1150);
 await finalize();await press('Asha','Delete');await page.waitForFunction(async()=>(await appStore.all('bills')).length===2);
 assert.equal(await page.evaluate(async()=>(await appStore.all('settings')).filter(x=>x.key.startsWith('archive:')).length),2);
 await finalize();assert.equal(await page.evaluate(async()=>(await appStore.all('settings')).find(x=>x.key.startsWith('close:')).bills.length),2);await page.click('#reopenDay');await page.waitForFunction(()=>document.getElementById('dayStatus').textContent==='Day is open.');

 // The All estimates window: delete refreshes it, modify closes it. Includes an old bill without payment.
 await page.evaluate(async()=>{for(let i=0;i<4;i++)await appStore.put('bills',{id:'old-'+i,date:'2025-01-0'+(i+1)+'T10:00:00Z',customer:'Old '+i,lines:[{name:'Item',qty:1,price:100}],discount:10,total:90});await loadDatabase();});
 const popupPromise=page.waitForEvent('popup');await page.getByRole('button',{name:/More \(/}).click();const popup=await popupPromise;
 assert.equal(await popup.locator('.entry').count(),6);
 await popup.locator('.entry',{hasText:'Old 0'}).getByRole('button',{name:'Delete'}).click();await popup.waitForFunction(()=>document.querySelectorAll('.entry').length===5);
 const closed=popup.waitForEvent('close');await popup.locator('.entry',{hasText:'Old 1'}).getByRole('button',{name:'Modify'}).click().catch(()=>{});await closed;
 assert.equal(await page.inputValue('#customer'),'Old 1');assert.equal(await page.textContent('#total'),'₹90.00');await page.click('#allCash');await save();
 const old=(await all()).find(b=>b.id==='old-1');assert.equal(old.date,'2025-01-02T10:00:00Z');assert.equal(old.payment.cash,90);

 // Deleting the bill that is being modified clears the form.
 const id=(await all()).find(b=>b.customer==='Chand').id;await page.evaluate(id=>editBill(id),id);await page.evaluate(id=>deleteBill(id),id);
 assert.equal(await page.evaluate(()=>lines.length),0);assert.ok(!await page.isVisible('#editBanner'));
 assert.deepEqual(errors,[]);
 await add('Cotton saree',2,750);await discount(10,'percent');await page.evaluate(()=>editBill(bills[0].id));
 if(process.env.SHOT)await page.screenshot({path:process.env.SHOT,fullPage:true});
 console.log('PASS: discounts, modify, delete, finalized-day protection and All estimates window');
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1});
