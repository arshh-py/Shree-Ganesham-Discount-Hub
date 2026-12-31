// Sales summary for any date range, with CSV export.
(() => {
  const byId=id=>document.getElementById(id),card=document.createElement('section');card.className='card';card.id='reportCard';
  card.innerHTML='<h2>Sales report</h2><div class="row"><div><label for="fromDate">From</label><input id="fromDate" type="date"></div><div><label for="toDate">To</label><input id="toDate" type="date"></div></div><div class="actions"><button type="button" class="secondary" id="rangeToday">Today</button><button type="button" class="secondary" id="rangeMonth">This month</button><button type="button" id="exportCsv">Export CSV</button></div><div id="reportTotals" class="totals"></div><h3 id="topTitle">Top items</h3><table><tbody id="topItems"></tbody></table>';
  document.querySelector('main').append(card);
  const from=byId('fromDate'),to=byId('toDate'),sum=(list,f)=>list.reduce((a,x)=>a+Math.round(f(x)*100),0)/100;
  const inRange=date=>{const day=billDay(date);return day>=from.value&&day<=to.value;};
  const selected=()=>bills.filter(b=>inRange(b.date));
  function draw(){
    const list=selected(),paid=list.filter(b=>b.payment),received=khataPayments().filter(p=>inRange(p.date)),net=sum(list,b=>b.total),discount=sum(list,b=>b.discount||0),unknown=sum(list.filter(b=>!b.payment),b=>b.total);
    const rows=[['Bills',String(list.length)],['Sale before discount',money(sum(list,b=>b.total+(b.discount||0)))],['Discount','− '+money(discount)],['Net sale',money(net)],['Cash',money(sum(paid,b=>b.payment.cash))],['Online',money(sum(paid,b=>b.payment.online))],['Udhaar diya',money(sum(paid,b=>b.payment.credit))]];
    if(unknown)rows.push(['Payment not recorded',money(unknown)]);
    rows.push(['Purana udhaar mila (cash)',money(sum(received.filter(p=>p.mode==='cash'),p=>p.amount))],['Purana udhaar mila (online)',money(sum(received.filter(p=>p.mode==='online'),p=>p.amount))]);
    byId('reportTotals').innerHTML=rows.map(([a,b])=>`<div${a==='Net sale'?' class="grand"':''}><span>${a}</span><span>${b}</span></div>`).join('');
    const items=new Map();for(const b of list)for(const x of b.lines){const k=sameName(x.name),i=items.get(k)||{name:x.name,qty:0,amount:0};i.qty+=x.qty;i.amount+=Math.round(x.qty*x.price*100)/100;items.set(k,i);}
    const top=[...items.values()].sort((a,b)=>b.amount-a.amount).slice(0,10);byId('topTitle').hidden=!top.length;
    byId('topItems').innerHTML=top.map(i=>`<tr><td>${escapeHtml(i.name)}</td><td>${Math.round(i.qty*1000)/1000}</td><td>${money(i.amount)}</td></tr>`).join('');
  }
  // Text starting with a formula character is prefixed so Excel never runs it.
  function cell(v){if(typeof v==='number')return String(v);let s=String(v??'');if(/^[=+\-@\t\r]/.test(s))s="'"+s;return '"'+s.replaceAll('"','""')+'"';}
  byId('exportCsv').onclick=()=>{
    const list=selected();if(!list.length){alert('In dates mein koi bill nahi hai.');return;}
    const rows=[['Bill No','Bill ID','Date','Customer','Mobile','Items','Discount','Total','Cash','Online','Udhaar'],...list.slice().reverse().map(b=>[b.number||'',b.id,new Date(b.date).toLocaleString(),b.customer,b.phone||'',b.lines.map(x=>`${x.name} x ${x.qty}`).join('; '),b.discount||0,b.total,b.payment?b.payment.cash:'',b.payment?b.payment.online:'',b.payment?b.payment.credit:''])];
    const url=URL.createObjectURL(new Blob(['\ufeff'+rows.map(r=>r.map(cell).join(',')).join('\r\n')],{type:'text/csv'})),a=document.createElement('a');a.href=url;a.download=`Sales-report-${from.value}-to-${to.value}.csv`;a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);
  };
  function range(start){from.value=start;to.value=billDay();draw();}
  byId('rangeToday').onclick=()=>range(billDay());byId('rangeMonth').onclick=()=>range(billDay().slice(0,8)+'01');
  from.onchange=to.onchange=draw;window.addEventListener('khata-updated',draw);range(billDay());
})();
