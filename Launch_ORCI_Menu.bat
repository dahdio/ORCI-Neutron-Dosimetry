@echo off
title ORCI Neutron Dosimetry - One-Click Launcher
cd /d "%~dp0"

:MENU
cls
echo ========================================================================
echo   OCEAN ROAD CANCER INSTITUTE (ORCI) - GEANT4 ONE-CLICK LAUNCHER
echo ========================================================================
echo.
echo   [1] Open Geant4 3D GUI Window (Interactive LINAC Head Viewer)
echo   [2] Run Batch: Stage A - 6 MV Negative Control (20k e-, ~20 sec)
echo   [3] Run Batch: Stage A - 15 MV LINAC Head (100k e-, ~2-3 min)
echo   [4] Run Batch: Stage B - ORCI Bunker Baseline Gantry 0 (60k n)
echo   [5] Run Batch: Stage B - Anthropomorphic Patient Phantom (25k n)
echo   [6] Run Batch: Stage B - Dry Concrete 0.5 wt%% H (30k n)
echo   [7] Run Quick Geometry Overlap Check (~3 sec)
echo   [8] Launch ORCI Web Dashboard (http://localhost:8000)
echo   [9] Open Native Geant4 3D Bunker & L-Maze GUI (Live Bouncing Neutrons)
echo   [0] Exit
echo.
set /p CHOICE=Select an option [0-9] and press Enter: 

if "%CHOICE%"=="1" goto RUN_GUI
if "%CHOICE%"=="2" goto RUN_06MV
if "%CHOICE%"=="3" goto RUN_15MV_A
if "%CHOICE%"=="4" goto RUN_G0
if "%CHOICE%"=="5" goto RUN_ANTHRO
if "%CHOICE%"=="6" goto RUN_H05
if "%CHOICE%"=="7" goto RUN_GEOM
if "%CHOICE%"=="8" goto RUN_WEB
if "%CHOICE%"=="9" goto RUN_BUNKER_GUI
if "%CHOICE%"=="0" exit /b 0
goto MENU

:RUN_GUI
powershell -NoProfile -ExecutionPolicy Bypass -Command ". '.\scripts\setup_env.ps1'; & '.\b\orci_neutron.exe'"
goto DONE

:RUN_06MV
powershell -NoProfile -ExecutionPolicy Bypass -Command ". '.\scripts\setup_env.ps1'; & '.\b\orci_neutron.exe' 'macros\phase_03_06MV_control.mac'"
goto DONE

:RUN_15MV_A
powershell -NoProfile -ExecutionPolicy Bypass -Command ". '.\scripts\setup_env.ps1'; & '.\b\orci_neutron.exe' 'macros\phase_03_15MV.mac'"
goto DONE

:RUN_G0
powershell -NoProfile -ExecutionPolicy Bypass -Command ". '.\scripts\setup_env.ps1'; & '.\b\orci_neutron.exe' 'macros\phase_05_room_15MV_g0.mac'"
goto DONE

:RUN_ANTHRO
powershell -NoProfile -ExecutionPolicy Bypass -Command ". '.\scripts\setup_env.ps1'; & '.\b\orci_neutron.exe' 'macros\phase_05_room_15MV_anthro.mac'"
goto DONE

:RUN_H05
powershell -NoProfile -ExecutionPolicy Bypass -Command ". '.\scripts\setup_env.ps1'; & '.\b\orci_neutron.exe' 'macros\phase_05_room_15MV_H05pct.mac'"
goto DONE

:RUN_GEOM
powershell -NoProfile -ExecutionPolicy Bypass -Command ". '.\scripts\setup_env.ps1'; & '.\b\orci_neutron.exe' 'macros\test_room_geometry.mac'"
goto DONE

:RUN_WEB
start "" http://localhost:8000
powershell -NoProfile -ExecutionPolicy Bypass -File ".\scripts\run_webapp.ps1"
goto DONE

:RUN_BUNKER_GUI
powershell -NoProfile -ExecutionPolicy Bypass -Command ". '.\scripts\setup_env.ps1'; & '.\b\orci_neutron.exe' '--gui' 'macros\vis_bunker_gui.mac'"
goto DONE

:DONE
echo.
echo ========================================================================
echo   Finished. Press any key to return to the ORCI Launcher Menu...
echo ========================================================================
pause >nul
goto MENU
