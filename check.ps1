$content = Get-Content -Path "d:\bill creator\live_preview.html" -Raw
$scriptRegex = [regex]"<script type=`"text/babel`">([\s\S]*?)<\/script>"
$match = $scriptRegex.Match($content)
if ($match.Success) {
    $code = $match.Groups[1].Value
    $braces = 0
    $parens = 0
    $brackets = 0
    $lines = $code -split "`r?`n"
    for ($i = 0; $i -lt $lines.Length; $i++) {
        $line = $lines[$i]
        for ($j = 0; $j -lt $line.Length; $j++) {
            $char = $line[$j]
            if ($char -eq '{') { $braces++ }
            elseif ($char -eq '}') { $braces-- }
            elseif ($char -eq '(') { $parens++ }
            elseif ($char -eq ')') { $parens-- }
            elseif ($char -eq '[') { $brackets++ }
            elseif ($char -eq ']') { $brackets-- }
        }
    }
    Write-Host "Braces balance: $braces"
    Write-Host "Parens balance: $parens"
    Write-Host "Brackets balance: $brackets"
} else {
    Write-Host "No script match found"
}
