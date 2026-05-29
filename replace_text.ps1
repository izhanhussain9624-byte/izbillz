$content = Get-Content -Path "d:\bill creator\preview.html" -Raw
$content = $content -replace "IZ-STOCK MANAGER", "IZ BILLS"
$content = $content -replace "IZ-STOCK", "IZ BILLS"
$content = $content -replace "L-FOX", "IZ BILLS"
Set-Content -Path "d:\bill creator\preview.html" -Value $content
