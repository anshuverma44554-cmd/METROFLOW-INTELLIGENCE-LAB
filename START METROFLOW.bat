@echo off
setlocal EnableExtensions

title METROFLOW INTELLIGENCE LAB - Launcher

rem Resolve project root directory safely (handles spaces and commas in paths)
set "PROJECT_DIR=%~dp0"
if "%PROJECT_DIR:~-1%"=="\" set "PROJECT_DIR=%PROJECT_DIR:~0,-1%"
set "PID_FILE=%PROJECT_DIR%\.metroflow-preview.pid"
set "DIST_DIR=%PROJECT_DIR%\dist"
set "DIST_INDEX=%DIST_DIR%\index.html"
set "VITE_BIN=%PROJECT_DIR%\node_modules\vite\bin\vite.js"
set "MF_PORT=4173"
set "MF_URL=http://localhost:4173/"

echo.
echo ========================================================
echo   METROFLOW INTELLIGENCE LAB  -  Production Launcher
echo ========================================================
echo.

rem 1. Verify Node.js is available
where node >nul 2>&1
if errorlevel 1 (
    echo [ERROR] Node.js was not found in PATH.
    echo Please install Node.js and try again.
    echo.
    pause
    exit /b 1
)

rem 2. Verify production build (dist folder) exists
if not exist "%DIST_INDEX%" (
    echo [ERROR] Production build not found!
    echo Missing: "%DIST_INDEX%"
    echo.
    echo A production build is required before starting the preview server.
    echo Run the following command inside the project folder first:
    echo.
    echo     npm run build
    echo.
    pause
    exit /b 1
)

rem 3. Verify local Vite CLI exists
if not exist "%VITE_BIN%" (
    echo [ERROR] Local Vite installation not found!
    echo Missing: "%VITE_BIN%"
    echo Please run "npm install" inside the project folder first.
    echo.
    pause
    exit /b 1
)

rem 4. Check existing PID file / running server (avoid duplicate servers)
set "STATE_FILE=%TEMP%\mf_state_%RANDOM%.tmp"
powershell.exe -NoProfile -ExecutionPolicy Bypass -Command ^
  "$pidFile = $env:PID_FILE; $url = $env:MF_URL; $port = [int]$env:MF_PORT; " ^
  "if (Test-Path -LiteralPath $pidFile) { " ^
  "  try { " ^
  "    $info = Get-Content -LiteralPath $pidFile -Raw | ConvertFrom-Json; " ^
  "    $proc = Get-Process -Id ([int]$info.pid) -ErrorAction SilentlyContinue; " ^
  "    if ($proc -and $proc.ProcessName -eq 'node') { " ^
  "      $ticks = ([datetime]$proc.StartTime).ToUniversalTime().Ticks; " ^
  "      if ($ticks -eq [long]$info.startTimeTicks) { Write-Output 'ALREADY_OURS'; exit 0 } " ^
  "    } " ^
  "  } catch { } " ^
  "  Remove-Item -LiteralPath $pidFile -Force -ErrorAction SilentlyContinue " ^
  "} " ^
  "try { " ^
  "  $r = Invoke-WebRequest -Uri $url -UseBasicParsing -TimeoutSec 2 -ErrorAction Stop; " ^
  "  if ($r.StatusCode -ge 200) { Write-Output 'PORT_IN_USE'; exit 0 } " ^
  "} catch { } " ^
  "if (Get-NetTCPConnection -LocalPort $port -State Listen -ErrorAction SilentlyContinue) { Write-Output 'PORT_IN_USE'; exit 0 } " ^
  "Write-Output 'FREE'" > "%STATE_FILE%"

set "CHECK_STATE="
set /p CHECK_STATE=<"%STATE_FILE%"
del /q "%STATE_FILE%" >nul 2>&1

if "%CHECK_STATE%"=="ALREADY_OURS" (
    echo [INFO] METROFLOW preview server is already running on %MF_URL%
    echo [INFO] Skipping duplicate server launch. Opening browser...
    start "" "%MF_URL%"
    echo.
    exit /b 0
)

if "%CHECK_STATE%"=="PORT_IN_USE" (
    echo [ERROR] Port %MF_PORT% is already in use by another process.
    echo This launcher will not terminate unrelated processes.
    echo Please free port %MF_PORT% and try again.
    echo.
    pause
    exit /b 1
)

rem 5. Start the Vite production preview server bound to localhost only
echo [INFO] Starting Vite production preview server on localhost:%MF_PORT%...

powershell.exe -NoProfile -ExecutionPolicy Bypass -Command ^
  "$dir = $env:PROJECT_DIR; " ^
  "$vite = $env:VITE_BIN; " ^
  "$pidFile = $env:PID_FILE; " ^
  "$port = $env:MF_PORT; " ^
  "$url = $env:MF_URL; " ^
  "$nodePath = (Get-Command node -ErrorAction Stop).Source; " ^
  "$argList = @([char]34 + $vite + [char]34, 'preview', '--host', 'localhost', '--port', $port, '--strictPort'); " ^
  "$proc = Start-Process -FilePath $nodePath -ArgumentList $argList -WorkingDirectory $dir -WindowStyle Hidden -PassThru; " ^
  "if (-not $proc) { Write-Error 'Failed to spawn Node.js process.'; exit 1 } " ^
  "$ready = $false; " ^
  "for ($i = 0; $i -lt 40; $i++) { " ^
  "  Start-Sleep -Milliseconds 250; " ^
  "  if ($proc.HasExited) { Write-Error ('Preview server exited early with code ' + $proc.ExitCode); exit 1 } " ^
  "  try { " ^
  "    $r = Invoke-WebRequest -Uri $url -UseBasicParsing -TimeoutSec 2 -ErrorAction Stop; " ^
  "    if ($r.StatusCode -ge 200 -and $r.StatusCode -lt 400) { $ready = $true; break } " ^
  "  } catch { } " ^
  "} " ^
  "if (-not $ready) { " ^
  "  Stop-Process -Id $proc.Id -Force -ErrorAction SilentlyContinue; " ^
  "  Write-Error 'Timed out waiting for preview server on localhost:4173.'; " ^
  "  exit 1 " ^
  "} " ^
  "$proc.Refresh(); " ^
  "$meta = [ordered]@{ pid = $proc.Id; startTimeTicks = ([datetime]$proc.StartTime).ToUniversalTime().Ticks; port = [int]$port; projectDir = $dir; url = $url }; " ^
  "$meta | ConvertTo-Json -Compress | Set-Content -LiteralPath $pidFile -Encoding UTF8; " ^
  "Write-Output ('[OK] Preview server running (PID ' + $proc.Id + ') at ' + $url)"

if errorlevel 1 (
    echo.
    echo [ERROR] Could not start the METROFLOW preview server.
    echo.
    pause
    exit /b 1
)

rem 6. Open default browser
echo [INFO] Opening %MF_URL% in your default browser...
start "" "%MF_URL%"

echo.
echo [READY] METROFLOW INTELLIGENCE LAB is running in the background.
echo         Use "STOP METROFLOW.bat" when you want to shut it down.
echo.
exit /b 0
