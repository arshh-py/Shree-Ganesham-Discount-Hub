const fs=require('fs');
const file='index.html';let s=fs.readFileSync(file,'utf8');
function replace(a,b){if(!s.includes(a))throw Error('Expected billing section not found: '+a);s=s.replace(a,b)}
replace('<div class="row" style="margin-top:20px"><div><label for="discount">Discount (₹)</label><input id="discount" type="number" min="0" step="0.01" value="0"></div></div>','');
replace('<div><span>Discount</span><span id="discountView">− ₹0.00</span></div>','');
replace("let sub=lines.reduce((a,x)=>a+x.qty*x.price,0), discount=Math.min(sub,Math.max(0,Number($('discount').value)||0));return {sub,discount,total:sub-discount}","let sub=lines.reduce((a,x)=>a+Math.round(x.qty*x.price*100)/100,0);return {sub,discount:0,total:sub}");
replace("$('discountView').textContent='− '+money(a.discount);",'');
replace("$('discount').value=b.discount;", "if(b.discount>0)alert('This old estimate included a discount. The current bill will use full item prices.');");
replace("$('discount').oninput=render;",'');
replace("$('discount').value=0;",'');
replace('<br>Discount: − ${money(a.discount)}','');
replace('Estimates are stored in this browser on this computer.','Estimates are stored on this computer.');
fs.writeFileSync(file,s);
