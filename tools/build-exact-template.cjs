// Build a clean one-day template using the supplied workbook's original sheet,
// styles, widths, merged cells and print settings. Historical data is removed.
const fs=require('fs/promises'), JSZip=require('jszip');
(async()=>{
 const original=await JSZip.loadAsync(await fs.readFile('C:/Users/arshk/OneDrive/Desktop/Billing Format.xlsx'));
 const source=await original.file('xl/worksheets/sheet1.xml').async('string');
 const oldStrings=await original.file('xl/sharedStrings.xml').async('string');
 const strings=oldStrings.match(/<si(?:\s[^>]*)?>[\s\S]*?<\/si>/g).slice(0,24);
 if(strings.length!==24)throw Error('Original template labels missing');
 let sheet=source.replace(/<row r="(\d+)"[^>]*>[\s\S]*?<\/row>/g,(row,n)=>{
   n=Number(n);
   if(n>=3&&n<=28)return row.replace(/<c\b([^>]*?)(?:\/>|>([\s\S]*?)<\/c>)/g,(_,attrs)=>'<c'+attrs.replace(/\s+t="[^"]*"/g,'')+'/>');
   if(n>=40&&n<=48)row=row.replace(/<c\b([^>]*?)(?:\/>|>([\s\S]*?)<\/c>)/g,(whole,attrs)=>/\br="[EF]\d+"/.test(attrs)?'<c'+attrs.replace(/\s+t="[^"]*"/g,'')+'/>':whole);
   if(n===43||n===44)row=row.replace(/<c\b([^>]*?)(?:\/>|>([\s\S]*?)<\/c>)/g,(whole,attrs)=>/\br="[MN]\d+"/.test(attrs)?'<c'+attrs.replace(/\s+t="[^"]*"/g,'')+'/>':whole);
   if(n>=31)row=row.replace(/(<f(?:\s[^>]*)?(?:\/>|>[\s\S]*?<\/f>))<v>[^<]*<\/v>/g,'$1<v>0</v>');
   return row;
 });
 sheet=sheet.replace('topLeftCell="A22"','topLeftCell="A1"').replace('activeCell="G10" sqref="G10"','activeCell="A1" sqref="A1"');
 const out=new JSZip();
 for(const name of ['xl/styles.xml','xl/theme/theme1.xml','xl/worksheets/_rels/sheet1.xml.rels','xl/printerSettings/printerSettings1.bin'])out.file(name,await original.file(name).async('nodebuffer'));
 out.file('xl/worksheets/sheet1.xml',sheet);
 out.file('xl/sharedStrings.xml','<?xml version="1.0" encoding="UTF-8" standalone="yes"?><sst xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" count="24" uniqueCount="24">'+strings.join('')+'</sst>');
 out.file('[Content_Types].xml','<?xml version="1.0" encoding="UTF-8"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Default Extension="bin" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.printerSettings"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/worksheets/sheet1.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/><Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/><Override PartName="/xl/theme/theme1.xml" ContentType="application/vnd.openxmlformats-officedocument.theme+xml"/><Override PartName="/xl/sharedStrings.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sharedStrings+xml"/></Types>');
 out.file('_rels/.rels','<?xml version="1.0" encoding="UTF-8"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/></Relationships>');
 out.file('xl/_rels/workbook.xml.rels','<?xml version="1.0" encoding="UTF-8"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet1.xml"/><Relationship Id="rId22" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/theme" Target="theme/theme1.xml"/><Relationship Id="rId23" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/><Relationship Id="rId24" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/sharedStrings" Target="sharedStrings.xml"/></Relationships>');
 out.file('xl/workbook.xml','<?xml version="1.0" encoding="UTF-8"?><workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><bookViews><workbookView activeTab="0"/></bookViews><sheets><sheet name="Daily Sales" sheetId="1" r:id="rId1"/></sheets><calcPr calcMode="auto" fullCalcOnLoad="1" forceFullCalc="1"/></workbook>');
 const bytes=await out.generateAsync({type:'nodebuffer',compression:'DEFLATE'});await fs.writeFile('exact-daily-template.xlsx',bytes);await fs.writeFile('daily-template.js','const DAILY_TEMPLATE_BASE64 = '+JSON.stringify(bytes.toString('base64'))+';\n');
})().catch(e=>{console.error(e);process.exitCode=1});
