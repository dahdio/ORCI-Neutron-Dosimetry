@echo off
title ORCI Bunker & L-Maze - Native Geant4 3D GUI
cd /d "%~dp0"
echo ====================================================================
echo   ORCI Concrete Bunker, L-Maze & ICRP 110 Patient Phantom (Geant4)
echo   Cyan = Neutrons | Yellow = Capture Gammas | Magenta = Protons
echo ====================================================================
powershell -NoProfile -ExecutionPolicy Bypass -Command ". '.\scripts\setup_env.ps1'; & '.\b\orci_neutron.exe' '--gui' 'macros\vis_bunker_gui.mac'"
if %ERRORLEVEL% NEQ 0 (
    echo.
    echo [ERROR] Geant4 exited with code %ERRORLEVEL%.
    pause
)
