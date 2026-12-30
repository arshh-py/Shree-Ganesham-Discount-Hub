const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');
const { DatabaseSync } = require('node:sqlite');
const db = new DatabaseSync(path.join(__dirname, 'billing.sqlite'));
db.exec('CREATE TABLE IF NOT EXISTS bills (id TEXT PRIMARY KEY, date TEXT NOT NULL, data TEXT NOT NULL)');
db.exec('CREATE TABLE IF NOT EXISTS products (name TEXT PRIMARY KEY COLLATE NOCASE, price REAL NOT NULL CHECK(price >= 0))');
const put = db.prepare('INSERT OR REPLACE INTO bills (id,date,data) VALUES (?,?,?)');
const list = db.prepare('SELECT data FROM bills ORDER BY date DESC');
const files = {'/': 'index.html', '/index.html': 'index.html', '/database.js': 'database.js', '/products.js': 'products.js', '/receipt-image.js': 'receipt-image.js', '/ganesha-print.svg': 'ganesha-print.svg', '/ganesha-background.png': 'ganesha-background.png'};
http.createServer((req,res) => {
  if (req.method === 'GET') res.setHeader('Access-Control-Allow-Origin','*');
  if (req.url === '/api/products' && req.method === 'GET') { res.setHeader('Content-Type','application/json'); return res.end(JSON.stringify(db.prepare('SELECT name,price FROM products ORDER BY name COLLATE NOCASE').all())); }
  if (req.url === '/api/products' && req.method === 'POST') {
    let body=''; req.on('data',chunk=>{body+=chunk;if(body.length>100000)req.destroy()});
    return req.on('end',()=>{try {const x=JSON.parse(body);if(typeof x.name!=='string'||!x.name.trim()||x.name.length>150||typeof x.price!=='number'||!Number.isFinite(x.price)||x.price<0)throw Error();db.prepare('INSERT INTO products(name,price) VALUES(?,?) ON CONFLICT(name) DO UPDATE SET price=excluded.price').run(x.name.trim(),x.price);res.end('ok');}catch{res.statusCode=400;res.end('Invalid product');}});
  }
  if (req.url === '/api/products' && req.method === 'DELETE') {
    let body=''; req.on('data',chunk=>{body+=chunk;if(body.length>100000)req.destroy()});
    return req.on('end',()=>{try {const x=JSON.parse(body);if(typeof x.name!=='string')throw Error();db.prepare('DELETE FROM products WHERE name=?').run(x.name);res.end('ok');}catch{res.statusCode=400;res.end('Invalid product');}});
  }
  if (req.url === '/api/bills' && req.method === 'GET') { res.setHeader('Content-Type','application/json'); return res.end(JSON.stringify(list.all().map(x=>JSON.parse(x.data)))); }
  if (req.url === '/api/bills' && req.method === 'POST') {
    let body=''; req.on('data',chunk=>{body+=chunk; if(body.length>5000000) req.destroy()});
    return req.on('end',()=>{try { const entries=JSON.parse(body); if (!Array.isArray(entries)) throw Error(); db.exec('BEGIN'); try { for (const b of entries) {if(!b || typeof b.id!=='string' || typeof b.date!=='string' || !Array.isArray(b.lines)) throw Error(); put.run(b.id,b.date,JSON.stringify(b));} db.exec('COMMIT'); } catch(e) {db.exec('ROLLBACK'); throw e;} res.end('ok'); } catch(e) {res.statusCode=400;res.end('Invalid bills');}});
  }
  const file=files[req.url]; if(req.method!=='GET'||!file){res.statusCode=404;return res.end('Not found');}
  const types={'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.svg':'image/svg+xml','.png':'image/png'};
  res.setHeader('Content-Type',types[path.extname(file)]); fs.createReadStream(path.join(__dirname,file)).pipe(res);
}).listen(43117,'127.0.0.1',()=>console.log('Billing system: http://127.0.0.1:43117'));
