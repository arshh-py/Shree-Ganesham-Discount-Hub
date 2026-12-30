(() => {
  const input = document.getElementById('item');
  const price = document.getElementById('price');
  const parent = input.parentElement;
  parent.style.position = 'relative';
  const choices = document.createElement('div');
  choices.setAttribute('role','listbox');
  choices.style.cssText='display:none;position:absolute;z-index:20;top:100%;left:0;right:0;max-height:220px;overflow:auto;background:white;border:1px solid #e4d3c2;border-radius:8px;box-shadow:0 8px 20px #0002';
  parent.append(choices);
  let products = [];
  const panel = document.createElement('div');
  panel.innerHTML = `<h2 style="margin-top:30px">Product catalogue</h2><p class="note">Save product names and default prices once. Search them while making a bill; changing the bill price will not change the saved price.</p><form id="productForm" class="row"><div class="name"><label for="productName">Product name</label><input id="productName" maxlength="150" required></div><div><label for="productPrice">Default price ₹</label><input id="productPrice" type="number" min="0" step="0.01" required></div><button>Save product</button></form><div id="productList"></div>`;
  document.querySelector('aside').append(panel);
  const productList = document.getElementById('productList');
  async function refresh() {
    products=(await appStore.all('products')).sort((a,b)=>a.name.localeCompare(b.name));
    productList.replaceChildren();
    products.forEach(p=>{const row=document.createElement('div');row.style.cssText='display:flex;align-items:center;gap:8px;padding:7px 0;border-bottom:1px solid #eee';const name=document.createElement('span');name.textContent=p.name+' · ₹'+p.price.toFixed(2);name.style.flex='1';const edit=document.createElement('button');edit.type='button';edit.className='secondary';edit.textContent='Edit';edit.onclick=()=>{document.getElementById('productName').value=p.name;document.getElementById('productPrice').value=p.price;document.getElementById('productName').focus()};const del=document.createElement('button');del.type='button';del.className='danger';del.textContent='Delete';del.onclick=async()=>{if(!confirm('Delete '+p.name+' from catalogue?'))return;try{await appStore.remove('products',p.name);await refresh()}catch{alert('Product delete nahi hua.')}};row.append(name,edit,del);productList.append(row)});
    if(!products.length)productList.textContent='No products saved yet.';
  }
  function suggest(){choices.replaceChildren();const query=input.value.trim().toLowerCase();if(!query){choices.style.display='none';return}const matches=products.filter(p=>p.name.toLowerCase().includes(query)).slice(0,12);for(const p of matches){const b=document.createElement('button');b.type='button';b.setAttribute('role','option');b.style.cssText='display:block;width:100%;text-align:left;background:white;color:#39241e;box-shadow:none;border-radius:0';b.textContent=p.name+'  ·  ₹'+p.price.toFixed(2);b.addEventListener('click',()=>{input.value=p.name;price.value=p.price.toFixed(2);choices.style.display='none';document.getElementById('qty').focus()});choices.append(b)}choices.style.display=matches.length?'block':'none'}
  input.addEventListener('input',suggest);input.addEventListener('focus',suggest);document.addEventListener('click',e=>{if(!parent.contains(e.target))choices.style.display='none'});
  input.addEventListener('change',()=>{const match=products.find(p=>p.name.toLowerCase()===input.value.trim().toLowerCase());if(match && price.value==='')price.value=match.price.toFixed(2)});
  input.addEventListener('keydown',e=>{if(e.key==='ArrowDown'&&choices.firstElementChild){e.preventDefault();choices.firstElementChild.focus()}if(e.key==='Escape')choices.style.display='none'});
  window.addEventListener('products-restored',()=>refresh().catch(()=>alert('Products reload nahi hue.')));
  document.getElementById('productForm').addEventListener('submit',async e=>{e.preventDefault();const name=document.getElementById('productName').value.trim(),value=Number(document.getElementById('productPrice').value);if(!name||!Number.isFinite(value)||value<0)return;try{const existing=products.find(p=>p.name.toLowerCase()===name.toLowerCase());await appStore.put('products',{name:existing?existing.name:name,price:value});e.target.reset();await refresh()}catch{alert('Product save nahi hua.')}});
  refresh().catch(()=>{productList.textContent='Product database unavailable. Browser storage check karein.'});
})();
