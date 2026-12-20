@echo off
setlocal
title HealthNavigator AI - Starting Application
where powershell.exe >nul 2>&1
if errorlevel 1 (
  echo [ERROR] Windows PowerShell ^(powershell.exe^) was not found on PATH.
  pause
  exit /b 1
)
powershell.exe -NoProfile -ExecutionPolicy Bypass -File "%~dp0start-project.ps1" %*
set EXIT_CODE=%ERRORLEVEL%
echo.
if not "%EXIT_CODE%"=="0" (
  echo [FAILED] Startup exited with code %EXIT_CODE%. Review the messages above.
  pause
) else (
  echo [RUNNING] HealthNavigator AI is running in the background. You may close this window.
  timeout /t 4 >nul
)
exit /b %EXIT_CODE%
