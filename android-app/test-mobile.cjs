const {chromium}=require('playwright');const assert=require('node:assert/strict');const path=require('node:path'),JSZip=require('jszip');
(async()=>{
 const browser=await chromium.launch({headless:true,executablePath:'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe'});
 const context=await browser.newContext();await context.addInitScript(()=>{window.mobileSaves=[];window.printCount=0;window.AndroidApp={printBill(){window.printCount++},saveFile(name,data){window.mobileSaves.push({name,data})}};});
 const page=await context.newPage();page.on('dialog',d=>d.accept());await page.goto('file:///'+path.resolve('android-app/build/assets/web/index.html').replaceAll('\\','/'));
 await page.waitForFunction(()=>!document.getElementById('savePrint').disabled);
 await page.locator('#customer').fill('Tablet Test');await page.locator('#item').fill('Test item');await page.locator('#price').fill('100');await page.locator('#itemForm button').click();await page.locator('#allCash').click();await page.locator('#savePrint').click();await page.waitForFunction(()=>window.printCount===1);
 assert.equal((await page.evaluate(async()=>await appStore.all('bills'))).length,1);assert.doesNotMatch(await page.locator('#receipt').textContent(),/Cash:|Online:|Udhaar:/);
 await page.locator('#finalizeDay').click();await page.waitForFunction(()=>window.mobileSaves.some(x=>x.name.endsWith('.xlsx')));
 const encoded=await page.evaluate(()=>window.mobileSaves.find(x=>x.name.endsWith('.xlsx')).data);const zip=await JSZip.loadAsync(Buffer.from(encoded,'base64'));assert.match(await zip.file('xl/worksheets/sheet1.xml').async('string'),/Test item/);
 await page.locator('#backup').click();await page.waitForFunction(()=>window.mobileSaves.some(x=>x.name.endsWith('.json')));const backup=JSON.parse(Buffer.from(await page.evaluate(()=>window.mobileSaves.find(x=>x.name.endsWith('.json')).data),'base64').toString());assert.equal(backup.bills.length,1);
 await page.evaluate(async()=>{const d=new Date().toISOString();for(let i=0;i<3;i++)await appStore.put('bills',{id:'mobile-'+i,date:d,customer:'More '+i,lines:[{name:'Item',qty:1,price:10}],discount:0,total:10});await loadDatabase()});await page.getByRole('button',{name:/More \(/}).click();const modal=page.locator('iframe[title="All estimates"]');await modal.waitFor();await page.frameLocator('iframe[title="All estimates"]').getByRole('button',{name:/More 0/}).click();assert.equal(await page.locator('#customer').inputValue(),'More 0');
 console.log('PASS: mobile billing, Android print hook, Excel/backup save hooks, More window');await browser.close();
})().catch(e=>{console.error(e);process.exitCode=1});
