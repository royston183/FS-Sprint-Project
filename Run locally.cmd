@echo off
rem Double-click to start FX Structure on this PC (FrontEnd + BackEnd).
rem The first run installs the packages, which takes a few minutes.
title FX Structure - running locally
cd /d "%~dp0"

where node >nul 2>nul
if errorlevel 1 goto nonode

if not exist "FrontEnd\node_modules" goto install
if not exist "BackEnd\node_modules" goto install
goto start

:install
echo Installing packages - first run only, this takes a few minutes...
call npm run install:all
if errorlevel 1 goto installfailed

:start
echo.
echo Starting FX Structure. The login page opens in your browser.
echo Sign in with demo / demo and the captcha, then open Mid Office.
echo Keep this window open while you use the app. Close it to stop the app.
echo.
call npm run dev
echo.
echo The app has stopped.
pause
exit /b 0

:nonode
echo Node.js 22 is not installed or not on the PATH. Install Node.js 22 LTS, then try again.
pause
exit /b 1

:installfailed
echo The package install failed. Copy the messages above and paste them to the assistant.
pause
exit /b 1
