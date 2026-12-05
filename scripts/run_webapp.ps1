<#
.SYNOPSIS
    Launches the ORCI Neutron Dosimetry Simulation Laboratory Web Application
    (FastAPI + Real Geant4 11.5.0 MT Engine + React/Three.js 3D Dashboard).
.DESCRIPTION
    Native Windows 11 launcher. Builds frontend/dist if missing, verifies
    orci_neutron.exe, and starts the local server on http://127.0.0.1:8000.
#>
param(
    [int]$Port = 8000,
    [switch]$RebuildFrontend,
    [switch]$OpenBrowser
)

$ErrorActionPreference = "Stop"
$ProjectRoot = Split-Path -Parent $PSScriptRoot
$VenvPython  = Join-Path $ProjectRoot ".venv\Scripts\python.exe"
$FrontendDir = Join-Path $ProjectRoot "frontend"
$FrontendDist = Join-Path $FrontendDir "dist\index.html"
$Geant4Exe   = Join-Path $ProjectRoot "b\orci_neutron.exe"

if (-not (Test-Path $VenvPython)) {
    Write-Error "Python virtual environment not found at $VenvPython"
}

if (-not (Test-Path $Geant4Exe)) {
    Write-Warning "Geant4 executable not found at $Geant4Exe. Live runs require running scripts\build.ps1 first."
}

if ($RebuildFrontend -or -not (Test-Path $FrontendDist)) {
    Write-Host "[ORCI Lab] Building React + Three.js production bundle..." -ForegroundColor Cyan
    Push-Location $FrontendDir
    npm run build
    $buildCode = $LASTEXITCODE
    Pop-Location
    if ($buildCode -ne 0) {
        Write-Error "Frontend build failed with exit code $buildCode."
    }
}

$Url = "http://localhost:$Port"
$UrlIp = "http://127.0.0.1:$Port"
Write-Host ""
Write-Host "=================================================================" -ForegroundColor Cyan
Write-Host "  ORCI Neutron Dosimetry Simulation Laboratory (Geant4 11.5.0)  " -ForegroundColor White
Write-Host "  Localhost URL : $Url" -ForegroundColor Green
Write-Host "  Loopback URL  : $UrlIp" -ForegroundColor Green
Write-Host "  Press Ctrl+C to stop the server." -ForegroundColor Gray
Write-Host "=================================================================" -ForegroundColor Cyan
Write-Host ""

if ($OpenBrowser) {
    Start-Process $Url
}

Push-Location $ProjectRoot
try {
    & $VenvPython -m uvicorn backend.server:app --host 127.0.0.1 --port $Port
} finally {
    Pop-Location
}
