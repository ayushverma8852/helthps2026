@echo off
setlocal
title HealthNavigator AI - First-Time Setup
where powershell.exe >nul 2>&1
if errorlevel 1 (
  echo [ERROR] Windows PowerShell ^(powershell.exe^) was not found on PATH.
  pause
  exit /b 1
)
powershell.exe -NoProfile -ExecutionPolicy Bypass -File "%~dp0setup-project.ps1" -ConfigureGroqKey %*
set EXIT_CODE=%ERRORLEVEL%
echo.
if not "%EXIT_CODE%"=="0" (
  echo [FAILED] Setup exited with code %EXIT_CODE%. Review the messages above.
) else (
  echo [DONE] HealthNavigator AI setup finished. You can now double-click START.bat.
)
pause
exit /b %EXIT_CODE%
