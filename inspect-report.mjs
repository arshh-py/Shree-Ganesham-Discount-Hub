import {FileBlob,SpreadsheetFile} from '@oai/artifact-tool';
import fs from 'node:fs/promises';
const workbook=await SpreadsheetFile.importXlsx(await FileBlob.load('C:/Users/arshk/OneDrive/Desktop/Billing Format.xlsx'));
const result=await workbook.inspect({kind:'region',sheetId:'1 Dec',range:'A1:T8',maxChars:6000});console.log(result.ndjson);
const image=await workbook.render({sheetName:'1 Dec',range:'A1:T15',scale:1,format:'png'});
await fs.writeFile('billing-format-preview.png',new Uint8Array(await image.arrayBuffer()));
