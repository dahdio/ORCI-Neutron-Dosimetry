# Launches the Phase 10 ORCI Neutron Dosimetry Simulation Laboratory (Streamlit + Plotly)
$ErrorActionPreference = "Stop"
$ProjectRoot = Split-Path -Parent $PSScriptRoot
$StreamlitExe = Join-Path $ProjectRoot ".venv\Scripts\streamlit.exe"

if (-not (Test-Path $StreamlitExe)) {
    throw "Python venv not ready. Run pip install -r requirements.txt inside .venv first."
}

Push-Location $ProjectRoot
try {
    & $StreamlitExe run "gui\app.py"
}
finally {
    Pop-Location
}
