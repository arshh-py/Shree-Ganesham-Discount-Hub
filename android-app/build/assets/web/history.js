(() => {
  const originalRender=render;
  const list=document.getElementById('history');
  function label(b) {
    const date=new Date(b.date);
    return `${(b.customer || '').trim() || 'Customer'} · ${Number.isNaN(date.getTime()) ? 'Date unavailable' : date.toLocaleString()}`;
  }
  function makeEntry(doc,b,index) {
    const button=doc.createElement('button');
    button.type='button';button.className='secondary';button.textContent=label(b);
    button.onclick=()=>{const current=bills.findIndex(item=>item.id===b.id);if(current<0){alert('Estimate ab available nahi hai.');return;}openBill(current);if(doc!==document)window.focus();};
    return button;
  }
  function showAll() {
    const popup=window.open('','ganesham-estimates','width=560,height=650,resizable=yes,scrollbars=yes');
    if(!popup){alert('Estimates window open nahi hui. Please allow pop-ups for this app.');return;}
    const doc=popup.document;doc.title='All estimates';doc.head.replaceChildren();doc.body.replaceChildren();
    const style=doc.createElement('style');style.textContent='body{font:15px system-ui,sans-serif;background:#f8f3ec;color:#39241e;padding:20px}h1{font-size:22px;color:#712d20}button{display:block;width:100%;text-align:left;margin:8px 0;padding:13px;border:1px solid #ead8c0;border-radius:9px;background:#fff;color:#713a26;cursor:pointer;font:inherit}button:hover{background:#f6e9de}';doc.head.append(style);
    const heading=doc.createElement('h1');heading.textContent='All estimates';doc.body.append(heading);
    bills.forEach((bill,index)=>doc.body.append(makeEntry(doc,bill,index)));
    popup.focus();
  }
  render=function(){
    originalRender();list.replaceChildren();
    if(!bills.length){const empty=document.createElement('p');empty.className='note';empty.textContent='No saved estimates yet.';list.append(empty);return;}
    bills.slice(0,3).forEach((bill,index)=>list.append(makeEntry(document,bill,index)));
    if(bills.length>3){const more=document.createElement('button');more.type='button';more.className='secondary';more.textContent=`More (${bills.length-3})`;more.onclick=showAll;list.append(more);}
  };
  render();
})();
