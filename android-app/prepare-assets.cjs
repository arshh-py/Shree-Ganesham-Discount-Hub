const fs=require('fs');const path=require('path');
const root=path.resolve(__dirname,'..'),dest=path.join(__dirname,'build','assets','web');fs.mkdirSync(dest,{recursive:true});
for(const name of ['database.js','products.js','payment-qr.js','receipt-image.js','history.js','jszip.min.js','daily-template.js','daily-report.js','daily-ui.js','bill-tools.js','khata.js','reports.js','ganesha-background.png'])fs.copyFileSync(path.join(root,name),path.join(dest,name));
fs.copyFileSync(path.join(__dirname,'mobile.js'),path.join(dest,'mobile.js'));
let html=fs.readFileSync(path.join(root,'index.html'),'utf8');
if(!html.includes('<head>')||!html.includes('<script defer src="daily-ui.js"></script>'))throw Error('Billing page layout changed; review Android adapter');
html=html.replace('<head>','<head><script>window.print=function(){AndroidApp.printBill();};</script>');
html=html.replace('<script defer src="daily-ui.js"></script>','<script defer src="daily-ui.js"></script><script defer src="mobile.js"></script>');
fs.writeFileSync(path.join(dest,'index.html'),html);
