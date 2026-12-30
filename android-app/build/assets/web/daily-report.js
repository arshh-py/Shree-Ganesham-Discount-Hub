// Populate the original one-day sheet without adding or rearranging columns.
async function buildDailyWorkbook(snapshot){
 const bytes=Uint8Array.from(atob(DAILY_TEMPLATE_BASE64),c=>c.charCodeAt(0)),zip=await JSZip.loadAsync(bytes),path='xl/worksheets/sheet1.xml';
 const xml=new DOMParser().parseFromString(await zip.file(path).async('string'),'application/xml'),ns='http://schemas.openxmlformats.org/spreadsheetml/2006/main';
 if(xml.getElementsByTagName('parsererror').length)throw Error('Excel template invalid hai.');
 const data=xml.getElementsByTagNameNS(ns,'sheetData')[0],rows=Array.from(data.getElementsByTagNameNS(ns,'row'));
 const extra=Math.max(0,snapshot.bills.length-26),base=rows.find(r=>r.getAttribute('r')==='8');
 function shifted(text){return text.replace(/(\$?[A-Z]{1,3}\$?)(\d+)/g,(m,col,n)=>col+(Number(n)>=29?Number(n)+extra:Number(n)));}
 for(const row of rows){const n=Number(row.getAttribute('r'));if(n<29)continue;row.setAttribute('r',String(n+extra));for(const c of Array.from(row.getElementsByTagNameNS(ns,'c')))c.setAttribute('r',shifted(c.getAttribute('r')));for(const f of Array.from(row.getElementsByTagNameNS(ns,'f'))){if(f.hasAttribute('ref'))f.setAttribute('ref',shifted(f.getAttribute('ref')));if(f.textContent)f.textContent=shifted(f.textContent);}}
 const before=Array.from(data.children).find(r=>Number(r.getAttribute('r'))===29+extra);
 for(let i=0;i<extra;i++){const row=base.cloneNode(true),n=29+i;row.setAttribute('r',String(n));for(const c of Array.from(row.getElementsByTagNameNS(ns,'c')))c.setAttribute('r',c.getAttribute('r').replace(/\d+$/,String(n)));data.insertBefore(row,before);}
 const dimension=xml.getElementsByTagNameNS(ns,'dimension')[0];if(dimension)dimension.setAttribute('ref','A1:T'+(50+extra));
 function setCell(row,col,value){const c=Array.from(row.children).find(x=>x.localName==='c'&&x.getAttribute('r')===col+row.getAttribute('r'));if(!c)throw Error('Missing template cell '+col+row.getAttribute('r'));while(c.firstChild)c.removeChild(c.firstChild);c.removeAttribute('t');if(value===null||value===undefined||value==='')return;if(typeof value==='number'){const v=xml.createElementNS(ns,'v');v.textContent=String(value);c.appendChild(v);}else{c.setAttribute('t','inlineStr');const is=xml.createElementNS(ns,'is'),t=xml.createElementNS(ns,'t');t.textContent=String(value);is.appendChild(t);c.appendChild(is);}}
 const round=x=>Math.round(x*100)/100,totals={C:0,D:0,E:0,F:0};
 const d=snapshot.day.split('-').map(Number),serial=Math.round((Date.UTC(d[0],d[1]-1,d[2])-Date.UTC(1899,11,30))/86400000);
 snapshot.bills.forEach((b,i)=>{const row=Array.from(data.children).find(r=>Number(r.getAttribute('r'))===i+3),p=b.payment;setCell(row,'A',serial);setCell(row,'B',b.lines.map(x=>x.name).join(', '));setCell(row,'C',round(b.total));setCell(row,'D',p&&p.online?p.online:null);setCell(row,'E',p&&p.cash?p.cash:null);setCell(row,'F',p&&p.credit?p.credit:null);setCell(row,'G',p&&p.credit?b.customer:null);totals.C+=b.total;if(p){totals.D+=p.online;totals.E+=p.cash;totals.F+=p.credit;}});
 const cached={};for(const col of ['C','D','E','F'])cached[col+(31+extra)]=round(totals[col]);cached['C'+(34+extra)]=round(totals.E);cached['C'+(35+extra)]=0;cached['G'+(35+extra)]=round(totals.E);cached['C'+(36+extra)]=round(totals.D);cached['C'+(37+extra)]=round(totals.D);cached['J'+(43+extra)]=-round(totals.E);
 for(const c of Array.from(data.getElementsByTagNameNS(ns,'c'))){const v=Array.from(c.children).find(x=>x.localName==='v');if(v&&Object.prototype.hasOwnProperty.call(cached,c.getAttribute('r')))v.textContent=String(cached[c.getAttribute('r')]);}
 zip.file(path,new XMLSerializer().serializeToString(xml));
 return zip.generateAsync({type:'blob',mimeType:'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'});
}
