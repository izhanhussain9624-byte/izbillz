$edgePath = "C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe"
$logDir = "d:\bill creator\edge_logs"
if (-not (Test-Path $logDir)) { New-Item -ItemType Directory -Force -Path $logDir }

$env:CHROME_LOG_FILE = "$logDir\chrome_preview.log"
Start-Process -FilePath $edgePath -ArgumentList "--headless", "--disable-gpu", "--enable-logging", "--v=1", "--dump-dom", "--virtual-time-budget=2000", "file:///d:/bill%20creator/preview.html" -Wait -NoNewWindow
