import {FileBlob,SpreadsheetFile} from '@oai/artifact-tool';
import fs from 'node:fs/promises';
const w=await SpreadsheetFile.importXlsx(await FileBlob.load('test-daily-output.xlsx'));
console.log((await w.inspect({kind:'table',range:'Daily Sales!A1:T7',include:'values,formulas',tableMaxRows:7,tableMaxCols:20,maxChars:6000})).ndjson);
const img=await w.render({sheetName:'Daily Sales',range:'A1:T15',scale:1,format:'png'});await fs.writeFile('test-daily-preview.png',new Uint8Array(await img.arrayBuffer()));
