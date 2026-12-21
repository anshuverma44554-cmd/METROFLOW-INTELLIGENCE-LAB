@echo off
setlocal EnableExtensions

title METROFLOW INTELLIGENCE LAB - Stop Server

rem Resolve project root directory safely (handles spaces and commas in paths)
set "PROJECT_DIR=%~dp0"
if "%PROJECT_DIR:~-1%"=="\" set "PROJECT_DIR=%PROJECT_DIR:~0,-1%"
set "PID_FILE=%PROJECT_DIR%\.metroflow-preview.pid"
set "MF_PORT=4173"

echo.
echo ========================================================
echo   METROFLOW INTELLIGENCE LAB  -  Stop Preview Server
echo ========================================================
echo.

if not exist "%PID_FILE%" (
    echo [INFO] No launcher PID file found: .metroflow-preview.pid
    echo [INFO] No METROFLOW preview server started by START METROFLOW.bat is tracked.
    echo [INFO] Unrelated Node.js processes were left untouched.
    echo.
    exit /b 0
)

powershell.exe -NoProfile -ExecutionPolicy Bypass -Command ^
  "$pidFile = $env:PID_FILE; " ^
  "$expectedPort = [string]$env:MF_PORT; " ^
  "$raw = Get-Content -LiteralPath $pidFile -Raw -ErrorAction Stop; " ^
  "$info = $raw | ConvertFrom-Json -ErrorAction Stop; " ^
  "$targetPid = [int]$info.pid; " ^
  "$expectedTicks = [long]$info.startTimeTicks; " ^
  "$proc = Get-Process -Id $targetPid -ErrorAction SilentlyContinue; " ^
  "if (-not $proc) { " ^
  "  Remove-Item -LiteralPath $pidFile -Force -ErrorAction SilentlyContinue; " ^
  "  Write-Output ('[INFO] Tracked process (PID ' + $targetPid + ') is no longer running.'); " ^
  "  Write-Output '[OK] Cleaned up stale PID file. No unrelated Node.js processes were stopped.'; " ^
  "  exit 0 " ^
  "} " ^
  "if ($proc.ProcessName -ne 'node') { " ^
  "  Remove-Item -LiteralPath $pidFile -Force -ErrorAction SilentlyContinue; " ^
  "  Write-Output ('[WARN] PID ' + $targetPid + ' is now owned by ' + $proc.ProcessName + ' (not node). Skipping termination.'); " ^
  "  Write-Output '[OK] Cleaned up stale PID file.'; " ^
  "  exit 0 " ^
  "} " ^
  "$actualTicks = ([datetime]$proc.StartTime).ToUniversalTime().Ticks; " ^
  "if ($actualTicks -ne $expectedTicks) { " ^
  "  Remove-Item -LiteralPath $pidFile -Force -ErrorAction SilentlyContinue; " ^
  "  Write-Output ('[WARN] PID ' + $targetPid + ' was recycled by an unrelated Node.js process. Skipping termination.'); " ^
  "  Write-Output '[OK] Cleaned up stale PID file.'; " ^
  "  exit 0 " ^
  "} " ^
  "$cim = Get-CimInstance Win32_Process -Filter ('ProcessId=' + $targetPid) -ErrorAction SilentlyContinue; " ^
  "if ($cim -and $cim.CommandLine) { " ^
  "  if ($cim.CommandLine -notlike '*vite.js*' -or $cim.CommandLine -notlike ('*' + $expectedPort + '*')) { " ^
  "    Remove-Item -LiteralPath $pidFile -Force -ErrorAction SilentlyContinue; " ^
  "    Write-Output ('[WARN] PID ' + $targetPid + ' command line does not match METROFLOW preview server. Skipping termination.'); " ^
  "    Write-Output '[OK] Cleaned up stale PID file.'; " ^
  "    exit 0 " ^
  "  } " ^
  "} " ^
  "Stop-Process -Id $targetPid -Force -ErrorAction Stop; " ^
  "Start-Sleep -Milliseconds 300; " ^
  "Remove-Item -LiteralPath $pidFile -Force -ErrorAction SilentlyContinue; " ^
  "Write-Output ('[OK] Stopped METROFLOW preview server (PID ' + $targetPid + ').'); " ^
  "Write-Output '[OK] Removed temporary PID file (.metroflow-preview.pid).'; " ^
  "Write-Output '[OK] All unrelated Node.js processes were left running untouched.'"

if errorlevel 1 (
    echo.
    echo [ERROR] Failed while attempting to stop the tracked server.
    echo.
    exit /b 1
)

echo.
exit /b 0
