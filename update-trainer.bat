@echo off
rem Downloads the latest changes from GitHub and rebuilds the website.
rem Your typing progress is kept, it is stored in the browser.
title Update typing trainer
cd /d "%~dp0"

call npm config set script-shell "C:\Program Files\Git\bin\bash.exe"

git pull || goto :error
call npm install || goto :error
call npm run compile || goto :error
call npm run build-dev || goto :error

echo.
echo Update done. Start it again with start-trainer.bat
pause
exit /b 0

:error
echo.
echo Something went wrong, see the messages above.
pause
exit /b 1
