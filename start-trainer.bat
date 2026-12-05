@echo off
rem Starts the local typing trainer and opens it in the browser.
rem Double-click this file, or make a desktop shortcut to it.
title Typing trainer
cd /d "%~dp0"

where npm >nul 2>nul
if errorlevel 1 (
  echo Node.js is not installed. Install it with: winget install OpenJS.NodeJS.LTS
  pause
  exit /b 1
)

rem Scripts in this project need a bash shell (comes with Git for Windows).
call npm config set script-shell "C:\Program Files\Git\bin\bash.exe"

if not exist node_modules (
  echo First start: installing packages, this takes a few minutes...
  call npm install || goto :error
)

if not exist root\public\assets\manifest.json (
  echo Building the website, this takes a minute...
  call npm run compile || goto :error
  call npm run build-dev || goto :error
)

rem Open the browser a few seconds after the server starts.
rem Always use the same address, your progress is saved per address.
start "" /min cmd /c "timeout /t 5 /nobreak >nul & start http://localhost:3000/"

echo.
echo Typing trainer is running at http://localhost:3000/
echo Close this window to stop it.
echo.
call npm start
exit /b 0

:error
echo.
echo Something went wrong, see the messages above.
pause
exit /b 1
