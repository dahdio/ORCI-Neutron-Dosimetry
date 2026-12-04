# Runs Stage B ORCI Treatment Room & 3D Volumetric Spatial Dosimetry Suite (All 4 Gantry Angles + Sensitivity)
$ErrorActionPreference = "Stop"
$ProjectRoot = Split-Path -Parent $PSScriptRoot
. "$PSScriptRoot\setup_env.ps1"

$Exe = Join-Path $ProjectRoot "b\orci_neutron.exe"
if (-not (Test-Path $Exe)) {
    throw "Executable not found: $Exe. Run .\scripts\build.ps1 first."
}

New-Item -ItemType Directory -Force -Path (Join-Path $ProjectRoot "output\dose_maps") | Out-Null
New-Item -ItemType Directory -Force -Path (Join-Path $ProjectRoot "output\logs") | Out-Null

Push-Location $ProjectRoot
try {
    $runs = @(
        @{ Name = "15 MV Room (Gantry 0)";     Macro = "macros\phase_05_room_15MV_g0.mac";    Log = "output\logs\phase_05_room_15MV_g0.log" },
        @{ Name = "15 MV Room (Gantry 90)";    Macro = "macros\phase_05_room_15MV_g90.mac";   Log = "output\logs\phase_05_room_15MV_g90.log" },
        @{ Name = "15 MV Room (Gantry 180)";   Macro = "macros\phase_05_room_15MV_g180.mac";  Log = "output\logs\phase_05_room_15MV_g180.log" },
        @{ Name = "15 MV Room (Gantry 270)";   Macro = "macros\phase_05_room_15MV_g270.mac";  Log = "output\logs\phase_05_room_15MV_g270.log" },
        @{ Name = "15 MV Room (Concrete 2%H)"; Macro = "macros\phase_05_room_15MV_H2pct.mac"; Log = "output\logs\phase_05_room_15MV_H2pct.log" },
        @{ Name = "10 MV Room (Gantry 0)";     Macro = "macros\phase_05_room_10MV_g0.mac";    Log = "output\logs\phase_05_room_10MV_g0.log" }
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
    Write-Host "`n[ORCI-StageB] All 6 ORCI bunker 3D volumetric runs completed successfully." -ForegroundColor Green
}
finally {
    Pop-Location
}
