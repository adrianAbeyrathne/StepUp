function Get-ImportSpec([string]$line) {
  $trim = $line.Trim()
  if (-not ($trim.StartsWith('import ') -or $trim.StartsWith('export '))) { return $null }
  $s = $trim.IndexOf("'")
  $d = $trim.IndexOf('"')
  if ($s -lt 0 -and $d -lt 0) { return $null }
  if ($s -ge 0 -and ($d -lt 0 -or $s -lt $d)) { $q = "'"; $start = $s } else { $q = '"'; $start = $d }
  $end = $trim.IndexOf($q, $start + 1)
  if ($end -lt 0) { return $null }
  return $trim.Substring($start + 1, $end - $start - 1)
}

$roots=@('frontend/src','frontend/pages','frontend/components','frontend/utils','frontend/hooks','frontend/context')
$files=Get-ChildItem -Path $roots -Recurse -File -Include *.js,*.jsx,*.ts,*.tsx -ErrorAction SilentlyContinue | Where-Object { $_.FullName -notmatch '\\node_modules\\|\\dist\\|\\build\\|\\.vite\\' }
$missingRows=@()
$unique=New-Object 'System.Collections.Generic.HashSet[string]'

foreach($f in $files){
  $lines=Get-Content -LiteralPath $f.FullName
  foreach($line in $lines){
    $spec = Get-ImportSpec $line
    if(-not $spec) { continue }
    if($spec.StartsWith('.')){
      $base=[System.IO.Path]::GetFullPath((Join-Path $f.DirectoryName $spec))
      $cands=@($base,$base+'.js',$base+'.jsx',$base+'.ts',$base+'.tsx',(Join-Path $base 'index.js'),(Join-Path $base 'index.jsx'),(Join-Path $base 'index.ts'),(Join-Path $base 'index.tsx'))
      $ok=$false
      foreach($c in $cands){ if(Test-Path -LiteralPath $c){ $ok=$true; break } }
      if(-not $ok){
        $u=$base.Replace('\\','/')
        $unique.Add($u) | Out-Null
        $missingRows += ($f.FullName.Replace('\\','/') + '|' + $spec + '|' + $u)
      }
    }
  }
}

'MISSING_IMPORTS_START'
if($missingRows.Count -eq 0){'NONE'} else {$missingRows | Sort-Object -Unique}
'MISSING_IMPORTS_END'
'MISSING_FILES_UNIQUE_START'
if($unique.Count -eq 0){'NONE'} else {$unique | Sort-Object}
'MISSING_FILES_UNIQUE_END'
