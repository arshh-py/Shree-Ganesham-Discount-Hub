const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const path=require('node:path');
const fs=require('node:fs/promises');
(async()=>{
 const browser=await chromium.launch({headless:true,executablePath:'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe'});
 try{
 const errors=[],dialogs=[];let decline='';
 async function open(){
  const context=await browser.newContext({acceptDownloads:true});await context.addInitScript(()=>{window.printCount=0;window.print=()=>{window.printCount++;};window.shared=[];const o=window.open;window.open=function(u,...r){if(String(u).startsWith('https://wa.me/')){window.shared.push(u);return null;}return o.call(window,u,...r);};});
  const page=await context.newPage();page.setDefaultTimeout(8000);page.on('pageerror',e=>errors.push(e.message));page.on('dialog',d=>{dialogs.push(d.message());return decline&&d.message().includes(decline)?d.dismiss():d.accept();});
  await page.goto('file:///'+path.resolve('index.html').replaceAll('\\','/'));await page.waitForFunction(()=>!document.getElementById('savePrint').disabled);return page;
 }
 const page=await open(),all=()=>page.evaluate(()=>appStore.all('bills')),ready=()=>page.waitForFunction(()=>!document.getElementById('savePrint').disabled);
 const add=async(name,qty,price)=>{await page.fill('#item',name);await page.fill('#qty',String(qty));await page.fill('#price',String(price));await page.click('#itemForm > button');};
 const save=async()=>{const n=dialogs.length,p=await page.evaluate(()=>printCount);await page.click('#savePrint');await page.waitForFunction(p=>printCount>p||!document.getElementById('savePrint').disabled,p);await ready();return dialogs.slice(n).join('|');};
 const text=(sel,re)=>page.waitForFunction(([s,r])=>new RegExp(r).test(document.querySelector(s).textContent),[sel,re]);
 const entry=t=>page.locator('#history .entry',{hasText:t});
 const stock=re=>text('#productList',re);
 assert.equal(await page.textContent('#backupNote'),'');

 // Stock count, warning, and derived updates.
 await page.fill('#productName','Saree');await page.fill('#productPrice','500');await page.fill('#productStock','10');await page.click('#productForm button');await stock('Stock 10');

 // Mobile validation, bill number and phone on the slip.
 await page.fill('#customer','Ramesh');await page.fill('#customerPhone','12345');await add('saree',4,500);await page.fill('#cashAmount','500');await page.fill('#creditAmount','1500');
 assert.match(await save(),/Mobile number/);await page.fill('#customerPhone','+91 98765 43210');await save();
 let bill=(await all())[0];assert.equal(bill.number,1);assert.equal(bill.phone,'9876543210');
 assert.match(await page.textContent('#receipt'),/Bill No: 1/);assert.match(await page.textContent('#receipt'),/Mobile: 9876543210/);
 await stock('Stock 6');await text('#khataTotal','1500\\.00');await text('#backupNote','koi backup nahi');

 // Same customer with different spacing/case shares one khata; phone and due are filled in.
 await page.fill('#customer',' ramesh ');await page.locator('#customer').dispatchEvent('change');assert.equal(await page.inputValue('#customerPhone'),'9876543210');assert.match(await page.textContent('#oldDue'),/1500\.00/);
 await add('Saree',7,500);await page.click('#allCredit');decline='Stock kam';assert.match(await save(),/stock 6, bill 7/);assert.equal((await all()).length,1);decline='';
 await save();await stock('Stock -1 \\(low\\)');await text('#khataTotal','5000\\.00');assert.equal(await page.locator('.khata-customer').count(),1);

 // Modifying keeps the bill number and corrects stock and khata.
 await entry('No. 2').getByRole('button',{name:'Modify'}).click();await page.click('#items .danger');await add('Saree',1,500);await page.click('#allCredit');await save();
 bill=(await all()).find(b=>b.number===2);assert.equal(bill.total,500);await stock('Stock 5');await text('#khataTotal','2000\\.00');
 // A price-only product edit must not reset the stock count.
 const before=await page.evaluate(async()=>(await appStore.get('products','Saree')).stockAt);await page.locator('#productList').getByRole('button',{name:'Edit'}).click();assert.equal(await page.inputValue('#productStock'),'5');await page.fill('#productPrice','550');await page.click('#productForm button');await stock('550\\.00');assert.equal(await page.evaluate(async()=>(await appStore.get('products','Saree')).stockAt),before);

 // Receive money: overpayment refused, part payment, then removal restores the balance.
 await page.getByRole('button',{name:'Jama / details'}).click();const jama=async v=>{await page.fill('[aria-label="Jama amount"]',v);await page.getByRole('button',{name:'Jama karein'}).click();};
 await jama('2000.01');assert.match(dialogs.at(-1),/Baaki udhaar sirf/);
 await page.selectOption('[aria-label="Payment mode"]','online');await jama('700.50');await text('#khataTotal','1299\\.50');
 await text('#reportTotals','mila \\(online\\)₹700\\.50');
 await page.locator('#khataList').getByRole('button',{name:'WhatsApp'}).click();let link=new URL((await page.evaluate(()=>shared)).at(-1));assert.equal(link.pathname,'/919876543210');assert.match(link.searchParams.get('text'),/1299\.50/);
 await page.locator('.khata-detail').getByRole('button',{name:'Delete'}).click();await text('#khataTotal','2000\\.00');
 await jama('2000');await text('#khataTotal',': ₹0\\.00');await page.getByRole('button',{name:'Close'}).click();await text('#khataList','Koi udhaar baaki nahi');

 // Reprint and share do not create or change a bill.
 const same=JSON.stringify(await all()),prints=await page.evaluate(()=>printCount);await entry('No. 1 ').getByRole('button',{name:'Print'}).click();await page.waitForFunction(p=>printCount===p+1,prints);assert.match(await page.textContent('#receipt'),/Bill No: 1[^0-9]?EST/);
 await entry('No. 1 ').getByRole('button',{name:'WhatsApp'}).click();link=new URL((await page.evaluate(()=>shared)).at(-1));assert.match(link.searchParams.get('text'),/saree - 4 x ₹500\.00 = ₹2000\.00[\s\S]*Udhaar: ₹1500\.00/);assert.equal(JSON.stringify(await all()),same);

 // Search by number, item, mobile.
 await page.fill('#customer','<b>Sita</b>');await add('=Kurta',1,100);await page.click('#allCash');await save();
 const hits=async q=>{await page.fill('#billSearch',q);return page.locator('#searchResults .entry').count();};
 assert.equal(await hits('#2'),1);assert.equal(await hits('kurta'),1);assert.equal(await hits('98765'),2);assert.equal(await hits('zzz'),0);assert.ok(!await page.isVisible('#history'));assert.equal(await hits(''),0);assert.ok(await page.isVisible('#history'));

 // Report and CSV, including a formula-like name.
 await text('#reportTotals','Bills3');await text('#reportTotals','Net sale₹2600\\.00');await text('#reportTotals','Udhaar diya₹2000\\.00');await text('#topItems','Saree|saree');
 await page.fill('#fromDate','2020-01-01');await page.fill('#toDate','2020-01-02');await text('#reportTotals','Bills0');await page.click('#rangeMonth');await text('#reportTotals','Bills3');
 let wait=page.waitForEvent('download');await page.click('#exportCsv');const csv=await fs.readFile(await (await wait).path(),'utf8');assert.equal(csv.split('\r\n').length,4);assert.match(csv,/"'=Kurta x 1"/);

 // Deleting the newest bill does not reuse its number.
 await entry('No. 3').getByRole('button',{name:'Delete'}).click();await page.waitForFunction(async()=>(await appStore.all('bills')).length===2);await add('Kurta',1,100);await page.click('#allCash');await save();assert.ok((await all()).some(b=>b.number===4));

 // Backup carries khata, stock and numbering to a fresh computer; bad data is refused.
 wait=page.waitForEvent('download');await page.click('#backup');const data=await fs.readFile(await (await wait).path());await text('#backupNote','Last backup');assert.equal(JSON.parse(data).khata.length,1);
 const second=await open();const restore=b=>second.locator('#restore').setInputFiles({name:'b.json',mimeType:'application/json',buffer:b});
 const bad=JSON.parse(data);bad.khata[0].amount=-5;await restore(Buffer.from(JSON.stringify(bad)));await second.waitForTimeout(300);assert.equal(await second.evaluate(async()=>(await appStore.all('bills')).length),0);
 await restore(data);await second.waitForFunction(async()=>(await appStore.all('bills')).length===3);await second.waitForFunction(()=>/Stock 5/.test(document.getElementById('productList').textContent)&&/₹0\.00/.test(document.getElementById('khataTotal').textContent));
 assert.equal(await second.evaluate(async()=>(await appStore.get('settings','billCounter')).value),4);
 // Older backups without the new fields still import.
 const third=await open();await third.locator('#restore').setInputFiles({name:'old.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify({version:4,bills:[{id:'x',date:'2025-01-01T10:00:00Z',customer:'Old',lines:[{name:'A',qty:1,price:10}],discount:0,total:10}],products:[{name:'A',price:10}],paymentQr:null,closedDays:[],archivedDays:[]}))});await third.waitForFunction(async()=>(await appStore.all('bills')).length===1);

 await page.reload();await ready();await text('#khataTotal',': ₹0\\.00');await stock('Stock 5');
 await page.fill('#customer','Meena');await add('Dupatta',2,250);await page.click('#allCredit');await save();await text('#khataTotal','500\\.00');
 if(process.env.SHOT)await page.screenshot({path:process.env.SHOT+'-pc.png',fullPage:true});
 await page.setViewportSize({width:390,height:800});assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),'phone layout must not overflow sideways');
 if(process.env.SHOT)await page.screenshot({path:process.env.SHOT+'-phone.png',fullPage:true});
 assert.deepEqual(errors,[]);console.log('PASS: bill number, search, reprint, WhatsApp, khata, stock, report, CSV and backup');
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1});
