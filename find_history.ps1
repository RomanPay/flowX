$hist = Get-ChildItem -Path "$env:APPDATA\Code\User\History" -Recurse -File | Where-Object { 
  $content = Get-Content $_.FullName -TotalCount 50 -ErrorAction SilentlyContinue 
  $content -match 'ColoringSvgVariant' -and $content -match 'SvgPreviewUtils'
} | Sort-Object LastWriteTime -Descending | Select-Object -First 5

$hist | ForEach-Object { 
  Write-Output $_.FullName
  Write-Output $_.LastWriteTime 
}
