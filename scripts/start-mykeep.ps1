# Starts the MyKeep dev server (if it is not running) and opens the app in its own window.
$ErrorActionPreference = 'Stop'
$root = Split-Path -Parent $PSScriptRoot
$url = 'http://localhost:5173/'

function Show-Failure($text) {
    Add-Type -AssemblyName System.Windows.Forms
    [void][System.Windows.Forms.MessageBox]::Show($text, 'MyKeep')
    exit 1
}

function Test-MyKeep {
    try { return (Invoke-WebRequest $url -UseBasicParsing -TimeoutSec 2).Content -match '<title>MyKeep' }
    catch { return $false }
}

try {
    if (-not (Test-MyKeep)) {
        $vite = Join-Path $root 'node_modules\vite\bin\vite.js'
        if (-not (Test-Path $vite)) { Show-Failure "Dependencies are missing. Run 'npm install' in $root." }

        Start-Process node -ArgumentList "`"$vite`"", '--strictPort' -WorkingDirectory $root -WindowStyle Hidden

        $deadline = (Get-Date).AddSeconds(30)
        while (-not (Test-MyKeep)) {
            if ((Get-Date) -gt $deadline) { Show-Failure 'The server did not start. Port 5173 may be used by another app.' }
            Start-Sleep -Milliseconds 300
        }
    }

    $browser = @(
        "$env:ProgramFiles\Google\Chrome\Application\chrome.exe",
        "${env:ProgramFiles(x86)}\Microsoft\Edge\Application\msedge.exe"
    ) | Where-Object { Test-Path $_ } | Select-Object -First 1

    if ($browser) { Start-Process $browser "--app=$url" } else { Start-Process $url }
} catch {
    Show-Failure $_.Exception.Message
}
