# Runs Milestone 1 Verification Suite:
#  1) Geometry overlap diagnostic
#  2) 15 MV VitalBeam photoneutron production run (primary case)
#  3) 10 MV VitalBeam photoneutron production run (comparison case)
#  4)  6 MV VitalBeam negative control (must yield 0 photoneutrons)
param(
    [string]$Config = "Release"
)

$ErrorActionPreference = "Stop"
$ProjectRoot = Split-Path -Parent $PSScriptRoot
. "$PSScriptRoot\setup_env.ps1"

$Exe = Join-Path $ProjectRoot "b\orci_neutron.exe"
if (-not (Test-Path $Exe)) {
    $Exe = Join-Path $ProjectRoot "build\$Config\orci_neutron.exe"
}
if (-not (Test-Path $Exe)) {
    throw "Executable not found in b\ or build\$Config\. Run .\scripts\build.ps1 first."
}

New-Item -ItemType Directory -Force -Path (Join-Path $ProjectRoot "output\neutron_spectra") | Out-Null
New-Item -ItemType Directory -Force -Path (Join-Path $ProjectRoot "output\logs") | Out-Null

Push-Location $ProjectRoot
try {
    $runs = @(
        @{ Name = "Geometry Test";      Macro = "macros\test_geometry.mac";            Log = "output\logs\test_geometry.log" },
        @{ Name = "15 MV Photoneutron"; Macro = "macros\phase_03_15MV.mac";            Log = "output\logs\phase_03_15MV.log" },
        @{ Name = "10 MV Photoneutron"; Macro = "macros\phase_03_10MV.mac";            Log = "output\logs\phase_03_10MV.log" },
        @{ Name = "6 MV Neg Control";   Macro = "macros\phase_03_06MV_control.mac";    Log = "output\logs\phase_03_06MV_control.log" }
    )

    foreach ($r in $runs) {
        Write-Host "`n=== Running: $($r.Name) ($($r.Macro)) ===" -ForegroundColor Yellow
        $prevEap = $ErrorActionPreference
        $ErrorActionPreference = "Continue"
        & $Exe $r.Macro 2>&1 | ForEach-Object { "$_" } | Tee-Object -FilePath $r.Log
        $exitCode = $LASTEXITCODE
        $ErrorActionPreference = $prevEap
        if ($exitCode -ne 0) {
            throw "Run '$($r.Name)' failed with exit code $exitCode"
        }
    }
    Write-Host "`n[ORCI-Milestone1] All verification runs completed successfully." -ForegroundColor Green
}
finally {
    Pop-Location
}
