Add-Type -AssemblyName System.IO.Compression.FileSystem
$archive = [System.IO.Compression.ZipFile]::OpenRead('C:\Users\arshk\OneDrive\Desktop\Billing Format.xlsx')
try {
  function Read-Entry([string]$name) { $entry=$archive.GetEntry($name); if(!$entry){return $null}; $reader=[System.IO.StreamReader]::new($entry.Open()); try {return $reader.ReadToEnd()} finally {$reader.Dispose()} }
  [xml]$book=Read-Entry 'xl/workbook.xml'
  [xml]$strings=Read-Entry 'xl/sharedStrings.xml'
  $shared=@(); if($strings){foreach($si in $strings.sst.si){$shared+=($si.InnerText)}}
  foreach($sheet in $book.workbook.sheets.sheet){ Write-Output ("SHEET: " + $sheet.name + ' id=' + $sheet.sheetId) }
  foreach($entry in $archive.Entries | Where-Object { $_.FullName -match '^xl/worksheets/sheet[0-9]+\.xml$' }) {
    [xml]$sheet=Read-Entry $entry.FullName; Write-Output ("FILE: " + $entry.FullName)
    foreach($row in $sheet.worksheet.sheetData.row){$cells=@();foreach($c in $row.c){$v=[string]$c.v;if($c.t -eq 's' -and $v -ne ''){$v=$shared[[int]$v]};if($c.t -eq 'inlineStr'){$v=$c.is.InnerText};if($c.f){$v+=' [formula='+$c.f.InnerText+']'};if($v -ne ''){$cells+=($c.r+'='+$v)}};if($cells.Count){Write-Output ($cells -join ' | ')}}
  }
} finally {$archive.Dispose()}
