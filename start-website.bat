@echo off
cd /d "%~dp0"
echo Starting VELTRIX UI Server...
echo Opening http://localhost:5173 in your browser...
start "" /b cmd /c "timeout /t 2 /nobreak >nul && start http://localhost:5173"
call npm.cmd run dev
pause
