@echo off
title ORCI Geant4 11.5.0 MT - 3D Graphical Interface
cd /d "%~dp0"
echo ====================================================================
echo   ORCI Neutron Dosimetry: Launching Geant4 3D Graphical Interface
echo ====================================================================
echo   Tip: Inside Geant4 GUI, click the yellow folder icon to run
echo        macros\gui_15MV.mac, gui_10MV.mac, or gui_06MV.mac cleanly!
echo ====================================================================
powershell -NoProfile -ExecutionPolicy Bypass -Command ". '.\scripts\setup_env.ps1'; & '.\b\orci_neutron.exe'"
if %ERRORLEVEL% NEQ 0 (
    echo.
    echo [ERROR] Geant4 exited with code %ERRORLEVEL%.
    pause
)
