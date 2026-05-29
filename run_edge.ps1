# run_edge.ps1
$edgePath = "C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe"
$outFile = "d:\bill creator\dom.html"

if (Test-Path $outFile) { Remove-Item -Force $outFile }

Write-Host "Dumping DOM..."
$proc = Start-Process -FilePath $edgePath -ArgumentList "--headless", "--disable-gpu", "--dump-dom", "--virtual-time-budget=5000", "file:///d:/bill%20creator/live_preview.html" -PassThru -NoNewWindow -Wait -RedirectStandardOutput $outFile

if (Test-Path $outFile) {
    Write-Host "DOM captured."
    # Extract the error box content
    $content = Get-Content $outFile -Raw
    if ($content -match '<div id="error-box"[\s\S]*?>([\s\S]*?)<\/div>') {
        Write-Host "--- ERROR BOX TEXT ---"
        Write-Host $matches[1].Trim()
    } else {
        Write-Host "No error box found or it was empty."
    }
}
