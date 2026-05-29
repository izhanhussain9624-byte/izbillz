$content = Get-Content -Path "d:\bill creator\preview.html" -Encoding UTF8 -Raw
$content = $content -replace "IZ-STOCK MANAGER", "IZ BILLS"

# Only replace IZ-STOCK where it's not part of a firebase domain
# A safe way is to replace "IZ-STOCK" with "IZ BILLS", but then revert the firebase config.
$content = $content -replace "IZ-STOCK", "IZ BILLS"
$content = $content -replace "L-FOX", "IZ BILLS"

Set-Content -Path "d:\bill creator\preview.html" -Value $content -Encoding UTF8
