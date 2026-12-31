(() => {
  const originalRender=render;
  const list=document.getElementById('history');
  function label(b) {
    const date=new Date(b.date);
    return `${b.number?'No. '+b.number+' · ':''}${(b.customer || '').trim() || 'Customer'} · ${Number.isNaN(date.getTime()) ? 'Date unavailable' : date.toLocaleString()} · ${money(b.total)}`;
  }
  function makeEntry(doc,b) {
    const button=doc.createElement('button');
    button.type='button';button.className='secondary';button.textContent=label(b);
    button.onclick=()=>{const current=bills.findIndex(item=>item.id===b.id);if(current<0){alert('Estimate ab available nahi hai.');return;}openBill(current);if(doc!==document)window.focus();};
    const row=doc.createElement('div');row.className='entry';
    const tool=(text,action)=>{const t=doc.createElement('button');t.type='button';t.className='secondary';t.textContent=text;t.onclick=()=>{if(doc!==document)window.focus();return action(b.id);};return t;};
    const modify=doc.createElement('button');
    modify.type='button';modify.className='secondary';modify.textContent='Modify';
    modify.onclick=()=>{if(doc!==document)window.focus();if(editBill(b.id)&&doc!==document)popup.close();};
    const remove=doc.createElement('button');
    remove.type='button';remove.className='danger';remove.textContent='Delete';
    remove.onclick=()=>{if(doc!==document)window.focus();return deleteBill(b.id);};
    row.append(button,tool('Print',id=>reprintBill(id)),tool('WhatsApp',id=>shareBill(id)),modify,remove);
    return row;
  }
  window.billEntry=makeEntry;
  let popup=null;
  function fillPopup() {
    const doc=popup.document,heading=doc.createElement('h1');heading.textContent='All estimates';
    doc.body.replaceChildren(heading,...bills.map(bill=>makeEntry(doc,bill)));
  }
  // Keep an open "All estimates" window in step after a bill is changed or deleted.
  window.addEventListener('billing-data-updated',()=>{if(popup&&!popup.closed)fillPopup();});
  function showAll() {
    popup=window.open('','ganesham-estimates','width=560,height=650,resizable=yes,scrollbars=yes');
    if(!popup){alert('Estimates window open nahi hui. Please allow pop-ups for this app.');return;}
    const doc=popup.document;doc.title='All estimates';doc.head.replaceChildren();
    const style=doc.createElement('style');style.textContent='body{font:15px system-ui,sans-serif;background:#f8f3ec;color:#39241e;padding:20px}h1{font-size:22px;color:#712d20}button{display:block;width:100%;text-align:left;margin:8px 0;padding:13px;border:1px solid #ead8c0;border-radius:9px;background:#fff;color:#713a26;cursor:pointer;font:inherit}button:hover{background:#f6e9de}.entry{display:flex;flex-wrap:wrap;gap:6px;margin-bottom:14px}.entry button{width:auto;flex:1 1 auto;margin:0;text-align:center}.entry button:first-child{flex-basis:100%;text-align:left}.entry .danger{color:#a32f20}';doc.head.append(style);
    fillPopup();
    popup.focus();
  }
  render=function(){
    originalRender();list.replaceChildren();
    if(!bills.length){const empty=document.createElement('p');empty.className='note';empty.textContent='No saved estimates yet.';list.append(empty);return;}
    bills.slice(0,3).forEach(bill=>list.append(makeEntry(document,bill)));
    if(bills.length>3){const more=document.createElement('button');more.type='button';more.className='secondary';more.textContent=`More (${bills.length-3})`;more.onclick=showAll;list.append(more);}
  };
  render();
})();
