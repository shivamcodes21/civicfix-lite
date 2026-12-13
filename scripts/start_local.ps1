Write-Host "Starting CivicFix Lite (Backend + Frontend)..." -ForegroundColor Cyan

$root = Split-Path -Parent $PSScriptRoot
$backendDir = Join-Path $root "backend"
$frontendDir = Join-Path $root "frontend"

$pythonExe = Join-Path $backendDir ".venv\Scripts\python.exe"
if (-not (Test-Path $pythonExe)) {
    $fallbackVenv = "C:\Users\sneha\.gemini\antigravity\scratch\civicfix\.venv\Scripts\python.exe"
    if (Test-Path $fallbackVenv) {
        $pythonExe = $fallbackVenv
    } else {
        $pythonExe = "python"
    }
}

Start-Process powershell -ArgumentList "-NoExit", "-Command", "cd '$backendDir'; & '$pythonExe' run.py"
Start-Process powershell -ArgumentList "-NoExit", "-Command", "cd '$frontendDir'; npm run dev"

Write-Host "Backend API: http://localhost:5000/api/health" -ForegroundColor Green
Write-Host "Frontend App: http://localhost:5173" -ForegroundColor Green
