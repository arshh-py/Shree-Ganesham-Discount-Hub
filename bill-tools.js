// Customer suggestions, bill search and WhatsApp sharing.
(() => {
  const byId=id=>document.getElementById(id);
  window.sameName=value=>String(value||'').trim().replace(/\s+/g,' ').toLowerCase();
  // Returns a 10-digit mobile number, '' when blank, or null when it is not valid.
  window.cleanPhone=value=>{let d=String(value||'').replace(/\D/g,'');if(!String(value||'').trim())return '';if(d.length===12&&d.startsWith('91'))d=d.slice(2);if(d.length===11&&d.startsWith('0'))d=d.slice(1);return /^[6-9]\d{9}$/.test(d)?d:null;};
  window.openWhatsApp=(phone,text)=>{
    const number=cleanPhone(phone),to=number?'91'+number:'';
    if(window.AndroidApp&&AndroidApp.openWhatsApp){AndroidApp.openWhatsApp(to,text);return;}
    window.open(`https://wa.me/${to}?text=${encodeURIComponent(text)}`,'_blank','noopener');
  };
  window.shareBill=id=>{
    const b=bills.find(x=>x.id===id);if(!b){alert('Bill ab available nahi hai.');return;}
    const rows=b.lines.map(x=>`${x.name} - ${x.qty} x ${money(x.price)} = ${money(Math.round(x.qty*x.price*100)/100)}`);
    const due=b.payment&&b.payment.credit>0?[`Udhaar: ${money(b.payment.credit)}`]:[];
    openWhatsApp(b.phone,['*Shree Ganesham Discount Hub*','Estimated bill'+(b.number?' No. '+b.number:''),new Date(b.date).toLocaleString(),...(b.customer?['Customer: '+b.customer]:[]),'',...rows,'',...(b.discount>0?['Discount: '+money(b.discount)]:[]),'*Total: '+money(b.total)+'*',...due,'','Thank you for visiting!'].join('\n'));
  };

  const customer=byId('customer'),phone=byId('customerPhone'),names=document.createElement('datalist');names.id='customerNames';customer.after(names);customer.setAttribute('list','customerNames');customer.autocomplete='off';
  function fillNames(){const seen=new Map();for(const b of bills){const k=sameName(b.customer);if(k&&!seen.has(k))seen.set(k,b.customer.trim());}names.replaceChildren(...[...seen.values()].map(n=>{const o=document.createElement('option');o.value=n;return o;}));}
  customer.addEventListener('change',()=>{if(phone.value.trim())return;const known=bills.find(b=>b.phone&&sameName(b.customer)===sameName(customer.value));if(known)phone.value=known.phone;});

  const search=document.createElement('input'),results=document.createElement('div'),recent=byId('history');
  search.id='billSearch';search.type='search';search.placeholder='Search bill no, name, mobile, item or date';search.setAttribute('aria-label','Search saved bills');search.style.marginBottom='10px';
  results.id='searchResults';results.className='history';results.hidden=true;recent.before(search,results);
  function show(){
    const q=sameName(search.value);results.hidden=!q;recent.hidden=!!q;results.replaceChildren();if(!q)return;
    const number=/^#?\d+$/.test(q)?Number(q.replace('#','')):null;
    const found=bills.filter(b=>(number!==null&&b.number===number)||(!q.startsWith('#')&&[b.customer,b.phone,b.id,new Date(b.date).toLocaleDateString(),...b.lines.map(x=>x.name)].some(v=>sameName(v).includes(q))));
    // An exact bill number comes first.
    found.sort((a,b)=>(b.number===number)-(a.number===number));
    results.append(...found.slice(0,20).map(b=>billEntry(document,b)));
    const note=document.createElement('p');note.className='note';note.textContent=!found.length?'Koi bill nahi mila.':found.length>20?`${found.length} bills mile. Pehle 20 dikh rahe hain.`:`${found.length} bill mile.`;results.append(note);
  }
  search.addEventListener('input',show);
  window.addEventListener('billing-data-updated',()=>{fillNames();show();});
  fillNames();
})();
