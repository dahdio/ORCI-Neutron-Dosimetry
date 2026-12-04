# Sets up Geant4 11.5.0, CMake, and Python paths in the current PowerShell session
$ErrorActionPreference = "Stop"

$G4Root = "C:\Geant4\geant4-11.4.3"
$G4Data = "C:\Geant4\data"
$CMakeBin = "C:\Program Files\CMake\bin"
$PythonDir = "$env:LOCALAPPDATA\Programs\Python\Python313"

foreach ($p in @("$G4Root\bin", $CMakeBin, $PythonDir, "$PythonDir\Scripts")) {
    if ((Test-Path $p) -and (($env:Path -split ';') -notcontains $p)) {
        $env:Path = "$p;$env:Path"
    }
}

$env:Geant4_DIR = "$G4Root\lib\cmake\Geant4"
$env:GEANT4_DATA_DIR = $G4Data

$datasetMap = @{
    "G4NEUTRONHPDATA"   = "G4NDL4.7.1"
    "G4LEDATA"          = "G4EMLOW9.0"
    "G4LEVELGAMMADATA"  = "PhotonEvaporation6.1.2"
    "G4RADIOACTIVEDATA" = "RadioactiveDecay6.1.4"
    "G4PARTICLEXSDATA"  = "G4PARTICLEXS4.2"
    "G4PIIDATA"         = "G4PII1.3"
    "G4REALSURFACEDATA" = "RealSurface2.2"
    "G4SAIDXSDATA"      = "G4SAIDDATA2.0"
    "G4ABLADATA"        = "G4ABLA3.3"
    "G4INCLDATA"        = "G4INCL1.3"
    "G4ENSDFSTATEDATA"  = "G4ENSDFSTATE3.0"
    "G4CHANNELINGDATA"  = "G4CHANNELING2.0"
    "G4NUDEXLIBDATA"    = "G4NUDEXLIB1.0"
    "G4TENDLDATA"       = "G4TENDL1.4"
    "G4URRPTDATA"       = "G4URRPT1.1"
}

foreach ($kv in $datasetMap.GetEnumerator()) {
    $fullPath = Join-Path $G4Data $kv.Value
    if (Test-Path $fullPath) {
        [Environment]::SetEnvironmentVariable($kv.Key, $fullPath, "Process")
    }
}

Write-Host "[ORCI-Env] Geant4_DIR      = $env:Geant4_DIR" -ForegroundColor Cyan
Write-Host "[ORCI-Env] GEANT4_DATA_DIR = $env:GEANT4_DATA_DIR" -ForegroundColor Cyan
