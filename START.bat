@echo off
setlocal enabledelayedexpansion
title NextStep AI — Auto Launcher

:: ─────────────────────────────────────────────────────────────────────────────
::  NextStep AI — START.bat
::  Double-click to start databases, backend, and frontend, then open browser.
:: ─────────────────────────────────────────────────────────────────────────────

set "ESC="
for /f "delims=" %%a in ('powershell -Command "[char]27" 2^>nul') do set "ESC=%%a"

cls
echo %ESC%[1;36m  _   _             _   ____  _             _    ___ %ESC%[0m
echo %ESC%[1;36m ^| \ ^| ^| ___ __  _^| ^|_/ ___^|^| ^|_ ___ _ __ / \  ^|_ _^|%ESC%[0m
echo %ESC%[1;36m ^|  \^| ^|/ _ \\ \/ / __\___ \^| __/ _ \ '_ \/ _ \  ^| ^| %ESC%[0m
echo %ESC%[1;36m ^| ^|\  ^|  __/^|  ^| ^|_ ___/ /^| ^|^|  __/ ^|_) / ___ \ ^| ^| %ESC%[0m
echo %ESC%[1;36m ^|_^| \_^|\___^|/_/\_\__^|____/  \__\___^| .__/_/   \_\___^|%ESC%[0m
echo %ESC%[90m  ──────────────────────────────────────────────────────────%ESC%[0m
echo   %ESC%[1;37m NextStep AI — Full Stack Automated Launcher%ESC%[0m
echo %ESC%[90m  ──────────────────────────────────────────────────────────%ESC%[0m
echo.

set "SCRIPT_DIR=%~dp0"
set "BUNDLED_MVN=%SCRIPT_DIR%.maven\apache-maven-3.9.6\bin\mvn.cmd"
set "MVN_CMD=mvn"

:: ── 1. Check Java 21 ─────────────────────────────────────────────────────────
echo  [1/6] Checking Java 21...
where java >nul 2>&1
if %errorlevel% neq 0 (
    echo       %ESC%[1;31m[!] Java not found. Please run INSTALL.bat first.%ESC%[0m
    pause & exit /b 1
)
for /f "tokens=3" %%v in ('java -version 2^>^&1 ^| findstr /i "version"') do set "JAVA_VER=%%v"
set "JAVA_VER=!JAVA_VER:"=!"
echo       %ESC%[32m[OK] Java !JAVA_VER! detected.%ESC%[0m

:: ── 2. Check Node.js ─────────────────────────────────────────────────────────
echo  [2/6] Checking Node.js...
where node >nul 2>&1
if %errorlevel% neq 0 (
    echo       %ESC%[1;31m[!] Node.js not found. Please run INSTALL.bat first.%ESC%[0m
    pause & exit /b 1
)
for /f "tokens=1" %%v in ('node --version 2^>^&1') do set "NODE_VER=%%v"
echo       %ESC%[32m[OK] Node.js !NODE_VER! detected.%ESC%[0m

:: ── 3. Resolve Maven ─────────────────────────────────────────────────────────
echo  [3/6] Resolving Maven build tool...
if exist "%BUNDLED_MVN%" (
    set "MVN_CMD=%BUNDLED_MVN%"
    echo       %ESC%[32m[OK] Using bundled Maven at .maven\apache-maven-3.9.6%ESC%[0m
) else (
    where mvn >nul 2>&1
    if %errorlevel% neq 0 (
        echo       %ESC%[1;31m[!] Maven not found. Please run INSTALL.bat first.%ESC%[0m
        pause & exit /b 1
    )
    echo       %ESC%[32m[OK] Using system Maven.%ESC%[0m
)

:: ── 4. Start MongoDB service ──────────────────────────────────────────────────
echo  [4/6] Checking MongoDB service...
sc query MongoDB >nul 2>&1
if %errorlevel% equ 0 (
    for /f "tokens=4" %%s in ('sc query MongoDB ^| findstr /i "STATE"') do set "MONGO_STATE=%%s"
    if /i "!MONGO_STATE!"=="RUNNING" (
        echo       %ESC%[32m[OK] MongoDB service is already running.%ESC%[0m
    ) else (
        echo       %ESC%[33m[..] Starting MongoDB service...%ESC%[0m
        net start MongoDB >nul 2>&1
        if !errorlevel! equ 0 (
            echo       %ESC%[32m[OK] MongoDB service started.%ESC%[0m
        ) else (
            echo       %ESC%[1;31m[!] Could not start MongoDB service. Check if it is installed.%ESC%[0m
        )
    )
) else (
    echo       %ESC%[33m[..] MongoDB Windows service not found. Trying Docker...%ESC%[0m
    where docker >nul 2>&1
    if !errorlevel! equ 0 (
        docker info >nul 2>&1
        if !errorlevel! equ 0 (
            docker compose -f "%SCRIPT_DIR%docker-compose.yml" up mongodb -d >nul 2>&1
            echo       %ESC%[32m[OK] MongoDB started via Docker.%ESC%[0m
        ) else (
            echo       %ESC%[1;31m[!] Docker Desktop is not running. Start it, then retry.%ESC%[0m
        )
    ) else (
        echo       %ESC%[1;31m[!] No MongoDB found. Install MongoDB or Docker first.%ESC%[0m
    )
)

:: ── 5. Load .env and export all vars ─────────────────────────────────────────
echo  [5/6] Loading environment variables from .env...
if not exist "%SCRIPT_DIR%.env" (
    echo       %ESC%[1;31m[!] .env file not found. Run INSTALL.bat first.%ESC%[0m
    pause & exit /b 1
)

:: Read every non-comment, non-empty line and set it in THIS process's env.
:: The child cmd windows spawned with "start ... cmd /k" inherit this process's
:: environment, so the backend gets all vars without a separate .env reader.
for /f "usebackq tokens=1,* delims==" %%A in ("%SCRIPT_DIR%.env") do (
    set "line=%%A"
    if not "!line:~0,1!"=="#" (
        if not "%%A"=="" (
            if not "%%B"=="" (
                set "%%A=%%B"
            )
        )
    )
)
echo       %ESC%[32m[OK] .env loaded — API keys and MongoDB URI injected into environment.%ESC%[0m

:: ── 6. Launch servers ─────────────────────────────────────────────────────────
echo  [6/6] Launching backend and frontend...
echo.
echo  %ESC%[90m  ──────────────────────────────────────────────────────────%ESC%[0m
echo   %ESC%[1;32m[LAUNCHING] Opening two terminal windows...%ESC%[0m
echo   - Backend  → http://localhost:8080  (Spring Boot — takes ~20s to start)
echo   - Frontend → http://localhost:3000  (Vite dev server — starts in ~2s)
echo  %ESC%[90m  ──────────────────────────────────────────────────────────%ESC%[0m
echo.

:: Launch Backend — inherits this process's env so all .env vars are available
start "NextStepAI Backend  [port 8080]" cmd /k "cd /d "%SCRIPT_DIR%backend" && echo. && echo  [Backend] Starting Spring Boot... && "%MVN_CMD%" spring-boot:run && echo. && echo  [Backend] Server stopped."

:: Short pause before frontend to avoid terminal Z-order overlap
ping 127.0.0.1 -n 3 >nul

:: Launch Frontend — auto-installs node_modules if missing
if not exist "%SCRIPT_DIR%frontend\node_modules" (
    start "NextStepAI Frontend [port 3000]" cmd /k "cd /d "%SCRIPT_DIR%frontend" && echo. && echo  [Frontend] Installing npm packages... && npm install && echo  [Frontend] Starting Vite... && npm run dev"
) else (
    start "NextStepAI Frontend [port 3000]" cmd /k "cd /d "%SCRIPT_DIR%frontend" && echo. && echo  [Frontend] Starting Vite... && npm run dev"
)

echo.
echo  %ESC%[33m  Waiting 30 seconds for Spring Boot to start before opening browser...%ESC%[0m
echo  %ESC%[90m  (You can watch progress in the "NextStepAI Backend" window)%ESC%[0m
echo.

:: Wait for backend — Spring Boot + Maven takes ~20-30s on first run
ping 127.0.0.1 -n 31 >nul

:: Verify backend actually responded before opening browser
echo  Checking if backend is ready...
powershell -Command "try { $r = Invoke-WebRequest 'http://localhost:8080/api/health' -UseBasicParsing -TimeoutSec 5; Write-Output 'ready' } catch { Write-Output 'not ready' }" > "%TEMP%\nextstep_health.txt" 2>nul
set /p HEALTH_RESULT=<"%TEMP%\nextstep_health.txt"

if /i "!HEALTH_RESULT!"=="ready" (
    echo  %ESC%[1;32m[OK] Backend is ready! Opening browser...%ESC%[0m
    start http://localhost:3000
) else (
    echo  %ESC%[33m[..] Backend not responding yet — it may still be compiling.%ESC%[0m
    echo  %ESC%[33m     Waiting 20 more seconds...%ESC%[0m
    ping 127.0.0.1 -n 21 >nul
    echo  %ESC%[32m     Opening browser now...%ESC%[0m
    start http://localhost:3000
)

echo.
echo  %ESC%[1;32m[DONE] NextStep AI is running!%ESC%[0m
echo.
echo  %ESC%[36m  Useful tips:%ESC%[0m
echo    - If the page shows an error, the backend is still compiling. Refresh in 10s.
echo    - To stop: close the Backend and Frontend terminal windows.
echo    - MongoDB data persists between restarts.
echo    - This window will close in 10 seconds.
echo.
ping 127.0.0.1 -n 11 >nul
endlocal
