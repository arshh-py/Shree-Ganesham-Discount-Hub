// Udhaar khata: balances come from saved bills minus payments received later.
(() => {
  const PREFIX='khata:',paise=n=>Math.round(n*100),make=(tag,props,...kids)=>{const e=Object.assign(document.createElement(tag),props);e.append(...kids);return e;};
  const card=make('section',{className:'card',id:'khataCard'});
  card.innerHTML='<h2>Udhaar khata</h2><p id="khataTotal" class="grand" style="margin-top:0"></p><p class="note">Ek customer ka naam har bill mein same likhein. Same naam ke bills ek hi khate mein judte hain.</p><div id="khataList"></div>';
  document.querySelector('main').append(card);
  const due=make('p',{id:'oldDue',className:'note',hidden:true});document.getElementById('customer').closest('.row').after(due);
  let payments=[],openName='';
  window.khataPayments=()=>payments;
  function accounts(){
    const map=new Map(),get=(name)=>{const k=sameName(name);if(!map.has(k))map.set(k,{key:k,name:name.trim(),phone:'',balance:0,rows:[]});return map.get(k);};
    for(const b of bills){if(!sameName(b.customer))continue;const credit=b.payment?paise(b.payment.credit):0;if(!credit)continue;const a=get(b.customer);a.balance+=credit;a.rows.push({date:b.date,text:`Bill${b.number?' No. '+b.number:''} udhaar`,amount:credit});}
    for(const p of payments){const a=get(p.customer);a.balance-=paise(p.amount);a.rows.push({date:p.date,text:`Jama (${p.mode})`,amount:-paise(p.amount),payment:p});}
    for(const b of bills){const a=map.get(sameName(b.customer));if(a&&!a.phone&&b.phone)a.phone=b.phone;}
    return map;
  }
  function showDue(){const a=accounts().get(sameName(document.getElementById('customer').value));due.hidden=!(a&&a.balance>0);if(!due.hidden)due.textContent=`${a.name} ka baaki udhaar: ${money(a.balance/100)}`;}
  async function receive(a,amountText,mode){
    if(!/^\d+(?:\.\d{1,2})?$/.test(amountText)||paise(Number(amountText))<=0){alert('Amount sahi enter karein (maximum 2 decimal places).');return;}
    const amount=paise(Number(amountText));if(amount>a.balance){alert(`Baaki udhaar sirf ${money(a.balance/100)} hai.`);return;}
    const now=new Date().toISOString();
    try{await appStore.put('settings',{key:PREFIX+Date.now()+'-'+Math.random().toString(36).slice(2,8),customer:a.name,amount:amount/100,mode,date:now});}catch{alert('Payment save nahi hua.');return;}
    changed();
  }
  async function remove(p){if(!confirm(`${p.customer} ki ${money(p.amount)} jama entry delete karein? Udhaar wapas badh jayega.`))return;try{await appStore.remove('settings',p.key);}catch{alert('Entry delete nahi hui.');return;}changed();}
  function changed(){window.dispatchEvent(new Event('billing-data-updated'));}
  function details(a){
    const amount=make('input',{type:'number',min:'0.01',step:'0.01',placeholder:'Amount ₹'}),mode=make('select',{},make('option',{value:'cash',textContent:'Cash'}),make('option',{value:'online',textContent:'Online'})),add=make('button',{type:'submit',textContent:'Jama karein'});
    amount.setAttribute('aria-label','Jama amount');mode.setAttribute('aria-label','Payment mode');
    const form=make('form',{className:'row',onsubmit:e=>{e.preventDefault();add.disabled=true;receive(a,amount.value,mode.value).finally(()=>add.disabled=false);}},make('div',{},amount),make('div',{},mode),add);form.style.marginTop='10px';
    const box=make('div',{className:'khata-detail'});if(a.balance>0)box.append(form);
    for(const r of a.rows.sort((x,y)=>y.date.localeCompare(x.date))){const line=make('div',{className:'khata-line'},make('span',{textContent:`${new Date(r.date).toLocaleDateString()} · ${r.text}`}),make('strong',{textContent:`${r.amount<0?'− ':'+ '}${money(Math.abs(r.amount)/100)}`}));if(r.payment)line.append(make('button',{type:'button',className:'danger',textContent:'Delete',onclick:()=>remove(r.payment)}));box.append(line);}
    return box;
  }
  function draw(){
    const all=[...accounts().values()],open=all.filter(a=>a.balance!==0||a.key===openName).sort((x,y)=>y.balance-x.balance),total=all.reduce((s,a)=>s+Math.max(0,a.balance),0);
    document.getElementById('khataTotal').textContent='Kul baaki: '+money(total/100);
    const list=document.getElementById('khataList');list.replaceChildren();
    if(!open.length)list.append(make('p',{className:'note',textContent:'Koi udhaar baaki nahi hai.'}));
    for(const a of open){
      const head=make('div',{className:'khata-line'},make('span',{textContent:a.name+(a.phone?' · '+a.phone:'')}),make('strong',{textContent:a.balance<0?`Advance ${money(-a.balance/100)}`:money(a.balance/100)}));
      head.append(make('button',{type:'button',className:'secondary',textContent:openName===a.key?'Close':'Jama / details',onclick:()=>{openName=openName===a.key?'':a.key;draw();}}));
      if(a.balance>0)head.append(make('button',{type:'button',className:'secondary',textContent:'WhatsApp',onclick:()=>openWhatsApp(a.phone,`Namaste ${a.name}, Shree Ganesham Discount Hub mein aapka ${money(a.balance/100)} udhaar baaki hai. Kripya payment kar dein. Dhanyavaad.`)}));
      const wrap=make('div',{className:'khata-customer'},head);if(openName===a.key)wrap.append(details(a));list.append(wrap);
    }
    showDue();
  }
  async function refresh(){payments=await storeAction('settings','readonly',s=>s.getAll(IDBKeyRange.bound(PREFIX,PREFIX+'\uffff')));draw();window.dispatchEvent(new Event('khata-updated'));}
  const load=()=>refresh().catch(()=>{document.getElementById('khataTotal').textContent='Khata load nahi hua.';});
  document.getElementById('customer').addEventListener('input',showDue);
  const renderBill=render;render=function(){renderBill();showDue();};
  window.addEventListener('billing-data-updated',load);load();
})();
