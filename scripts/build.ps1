# Builds ORCI-Neutron-Dosimetry (Release x64) on native Windows 11 with CMake + MSVC (Ninja/NMake)
param(
    [string]$Config = "Release",
    [switch]$Clean
)

$ErrorActionPreference = "Stop"
$ProjectRoot = Split-Path -Parent $PSScriptRoot
. "$PSScriptRoot\setup_env.ps1"

# Locate Visual Studio vcvars64.bat (supports VS 2026 [18] and VS 2022 [2022])
$vsCandidates = @(
    "C:\Program Files\Microsoft Visual Studio\18\Community\VC\Auxiliary\Build\vcvars64.bat",
    "C:\Program Files\Microsoft Visual Studio\18\Professional\VC\Auxiliary\Build\vcvars64.bat",
    "C:\Program Files\Microsoft Visual Studio\18\Enterprise\VC\Auxiliary\Build\vcvars64.bat",
    "C:\Program Files\Microsoft Visual Studio\2022\Community\VC\Auxiliary\Build\vcvars64.bat",
    "C:\Program Files\Microsoft Visual Studio\2022\BuildTools\VC\Auxiliary\Build\vcvars64.bat"
)
$vcvars = $vsCandidates | Where-Object { Test-Path $_ } | Select-Object -First 1
if (-not $vcvars) {
    throw "Could not find Visual Studio vcvars64.bat. Install Visual Studio 'Desktop development with C++'."
}

# Import MSVC x64 environment into this PowerShell process
Write-Host "[ORCI-Build] Importing MSVC x64 environment from $vcvars ..." -ForegroundColor Green
$envDump = cmd /c "`"$vcvars`" >nul && set"
foreach ($line in $envDump) {
    if ($line -match '^([^=]+)=(.*)$') {
        [Environment]::SetEnvironmentVariable($matches[1], $matches[2], "Process")
    }
}

# Pick Ninja (shipped with VS) if available, otherwise NMake Makefiles (both avoid MSBuild MAX_PATH .tlog limits)
$vsRoot = Split-Path -Parent (Split-Path -Parent (Split-Path -Parent (Split-Path -Parent $vcvars)))
$ninjaExe = Join-Path $vsRoot "Common7\IDE\CommonExtensions\Microsoft\CMake\Ninja\ninja.exe"
$BuildDir = Join-Path $ProjectRoot "b"

if ($Clean -and (Test-Path $BuildDir)) {
    Remove-Item -Recurse -Force $BuildDir
}

if (Test-Path $ninjaExe) {
    Write-Host "[ORCI-Build] Configuring CMake (Ninja, $Config) in $BuildDir ..." -ForegroundColor Green
    cmake -S $ProjectRoot -B $BuildDir -G "Ninja" `
        "-DCMAKE_MAKE_PROGRAM=$ninjaExe" `
        "-DCMAKE_BUILD_TYPE=$Config" `
        "-DCMAKE_C_COMPILER=cl.exe" `
        "-DCMAKE_CXX_COMPILER=cl.exe" `
        "-DGeant4_DIR=$env:Geant4_DIR"
} else {
    Write-Host "[ORCI-Build] Configuring CMake (NMake Makefiles, $Config) in $BuildDir ..." -ForegroundColor Green
    cmake -S $ProjectRoot -B $BuildDir -G "NMake Makefiles" `
        "-DCMAKE_BUILD_TYPE=$Config" `
        "-DGeant4_DIR=$env:Geant4_DIR"
}
if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }

Write-Host "[ORCI-Build] Compiling ($Config) ..." -ForegroundColor Green
cmake --build $BuildDir --parallel
if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }

$ExePath = Join-Path $BuildDir "orci_neutron.exe"
Write-Host "[ORCI-Build] Success: $ExePath" -ForegroundColor Cyan
