<#
.SYNOPSIS
    Launches Geant4 11.5.0 native Win32 OpenGL viewer with official time-window
    particle trajectory animation inside the ORCI LINAC concrete bunker.
#>
$ErrorActionPreference = "Stop"
$ProjectRoot = Split-Path -Parent $PSScriptRoot
. "$PSScriptRoot\setup_env.ps1"

$Exe = Join-Path $ProjectRoot "b\orci_neutron.exe"
if (-not (Test-Path $Exe)) {
    throw "Executable not found: $Exe. Run .\scripts\build.ps1 first."
}

Push-Location $ProjectRoot
try {
    Write-Host "[ORCI-Vis] Launching native Geant4 OpenGL Time-Window Viewer..." -ForegroundColor Cyan
    & $Exe "macros\vis_time_movie.mac"
} finally {
    Pop-Location
}
