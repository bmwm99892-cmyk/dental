@echo off
title PakLead Finder
cd /d "%~dp0"

REM Clear ELECTRON_RUN_AS_NODE in case launched from an IDE terminal
set ELECTRON_RUN_AS_NODE=

if not exist "node_modules\electron\dist\electron.exe" (
    echo Installing Electron dependencies...
    call npm install
    if errorlevel 1 (
        echo Failed to install dependencies. Press any key to exit.
        pause >nul
        exit /b 1
    )
)

echo Starting PakLead Finder...
start "" "node_modules\electron\dist\electron.exe" .
