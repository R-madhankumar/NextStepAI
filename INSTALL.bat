@echo off
setlocal enabledelayedexpansion
title NextStep AI — Requirement Installer

:: ─────────────────────────────────────────────────────────────────────────────
::  NextStep AI — INSTALL.bat
::  Run this once to check and install all requirements.
::  Checks: Java 21, Node.js, npm, Maven, .env setup, frontend packages.
:: ─────────────────────────────────────────────────────────────────────────────

cls
echo.
echo  ╔══════════════════════════════════════════════════════════════════╗
echo  ║         NextStep AI — Requirement Checker ^& Installer           ║
echo  ║         Checks: Java 21, Node.js, npm, Maven, .env              ║
echo  ╚══════════════════════════════════════════════════════════════════╝
echo.

set "SCRIPT_DIR=%~dp0"
set "FAILED=0"
set "NEED_RESTART=0"

:: ── 1. JAVA 21 ───────────────────────────────────────────────────────────────
echo  [1/6] Checking Java 21...
where java >nul 2>&1
if %errorlevel% neq 0 (
    echo       [WARN] Java NOT found. Opening Adoptium download page...
    start https://adoptium.net/temurin/releases/?version=21
    echo       Please install Java 21, then run this script again.
    set "FAILED=1"
) else (
    for /f "tokens=3" %%v in ('java -version 2^>^&1 ^| findstr /i "version"') do set "JAVA_VER=%%v"
    set "JAVA_VER=!JAVA_VER:"=!"
    for /f "delims=._" %%a in ("!JAVA_VER!") do set "JAVA_MAJOR=%%a"
    if "!JAVA_MAJOR!"=="1" (
        for /f "tokens=2 delims=._" %%a in ("!JAVA_VER!") do set "JAVA_MAJOR=%%a"
    )
    if !JAVA_MAJOR! GEQ 21 (
        echo       [OK] Java !JAVA_MAJOR! ^(!JAVA_VER!^) found.
    ) else (
        echo       [WARN] Java !JAVA_MAJOR! found — Java 21+ required.
        start https://adoptium.net/temurin/releases/?version=21
        set "FAILED=1"
    )
)
echo.

:: ── 2. NODE.JS ───────────────────────────────────────────────────────────────
echo  [2/6] Checking Node.js...
where node >nul 2>&1
if %errorlevel% neq 0 (
    echo       [WARN] Node.js NOT found. Trying winget install...
    winget install -e --id OpenJS.NodeJS.LTS --accept-source-agreements --accept-package-agreements
    if !errorlevel! equ 0 (
        echo       [OK] Node.js installed — please restart this terminal after INSTALL.bat finishes.
        set "NEED_RESTART=1"
    ) else (
        echo       [WARN] winget install failed. Download manually: https://nodejs.org/en/download/
        start https://nodejs.org/en/download/
        set "FAILED=1"
    )
) else (
    for /f "tokens=1" %%v in ('node --version 2^>^&1') do set "NODE_VER=%%v"
    echo       [OK] Node.js !NODE_VER! found.
)
echo.

:: ── 3. NPM ───────────────────────────────────────────────────────────────────
echo  [3/6] Checking npm...
where npm >nul 2>&1
if %errorlevel% neq 0 (
    echo       [WARN] npm NOT found — reinstall Node.js from https://nodejs.org
    set "FAILED=1"
) else (
    for /f "tokens=1" %%v in ('npm --version 2^>^&1') do set "NPM_VER=%%v"
    echo       [OK] npm !NPM_VER! found.
)
echo.

:: ── 4. MAVEN ─────────────────────────────────────────────────────────────────
echo  [4/6] Checking Maven...
set "BUNDLED_MVN=%SCRIPT_DIR%.maven\apache-maven-3.9.6\bin\mvn.cmd"

if exist "%BUNDLED_MVN%" (
    echo       [OK] Bundled Maven found at .maven\apache-maven-3.9.6
    goto :maven_ok
)
where mvn >nul 2>&1
if %errorlevel% equ 0 (
    for /f "tokens=3" %%v in ('mvn --version 2^>^&1 ^| findstr /i "Apache Maven"') do set "MVN_VER=%%v"
    echo       [OK] System Maven !MVN_VER! found.
    goto :maven_ok
)
echo       [WARN] Maven NOT found and bundled copy missing.
echo              Download from: https://maven.apache.org/download.cgi
start https://maven.apache.org/download.cgi
set "FAILED=1"

:maven_ok
echo.

:: ── 5. .ENV FILE ─────────────────────────────────────────────────────────────
echo  [5/6] Checking .env configuration...

if not exist "%SCRIPT_DIR%.env" (
    echo       [WARN] .env NOT found. Creating from .env.example...
    if exist "%SCRIPT_DIR%.env.example" (
        copy "%SCRIPT_DIR%.env.example" "%SCRIPT_DIR%.env" >nul
        echo       [OK] .env created. Open it and fill in your real API keys.
        echo.
        echo           GROQ_API_KEY   - https://console.groq.com/keys
        echo           GEMINI_API_KEY - https://aistudio.google.com/app/apikey
        echo           JWT_SECRET     - any random string, 32+ characters
        echo           MONGODB_URI    - mongodb://localhost:27017/nextstepai
        echo.
        echo       Opening .env for editing...
        start notepad "%SCRIPT_DIR%.env"
    ) else (
        echo       [WARN] .env.example not found either. Please recreate it.
        set "FAILED=1"
    )
    goto :env_done
)

:: Check each placeholder independently so all warnings show at once
set "ENV_WARN=0"

findstr /c:"your_groq_api_key_here" "%SCRIPT_DIR%.env" >nul 2>&1
if !errorlevel! equ 0 (
    echo       [WARN] GROQ_API_KEY is still a placeholder.
    echo              Get a free key: https://console.groq.com/keys
    set "ENV_WARN=1"
)

findstr /c:"your_gemini_api_key_here" "%SCRIPT_DIR%.env" >nul 2>&1
if !errorlevel! equ 0 (
    echo       [WARN] GEMINI_API_KEY is still a placeholder.
    echo              Get a free key: https://aistudio.google.com/app/apikey
    set "ENV_WARN=1"
)

findstr /c:"replace_with_a_long_random_secret" "%SCRIPT_DIR%.env" >nul 2>&1
if !errorlevel! equ 0 (
    echo       [WARN] JWT_SECRET is still a placeholder — set any random 32+ char string.
    set "ENV_WARN=1"
)

:: Check MONGODB_URI exists
findstr /c:"MONGODB_URI=" "%SCRIPT_DIR%.env" >nul 2>&1
if !errorlevel! neq 0 (
    echo       [WARN] MONGODB_URI is missing from .env.
    echo              Add:  MONGODB_URI=mongodb://localhost:27017/nextstepai
    set "ENV_WARN=1"
)

:: Check FRONTEND_URL is port 3000 (Vite runs on 3000, not 5173)
findstr /c:"FRONTEND_URL=http://localhost:5173" "%SCRIPT_DIR%.env" >nul 2>&1
if !errorlevel! equ 0 (
    echo       [WARN] FRONTEND_URL is set to port 5173 but Vite runs on port 3000.
    echo              Fixing automatically...
    powershell -Command "(Get-Content '%SCRIPT_DIR%.env') -replace 'FRONTEND_URL=http://localhost:5173','FRONTEND_URL=http://localhost:3000' | Set-Content '%SCRIPT_DIR%.env'"
    echo       [OK] FRONTEND_URL corrected to http://localhost:3000
)

if "!ENV_WARN!"=="0" (
    echo       [OK] .env file has all keys configured.
)

:env_done
echo.

:: ── 6. FRONTEND NPM PACKAGES ─────────────────────────────────────────────────
echo  [6/6] Checking frontend npm packages...
if exist "%SCRIPT_DIR%frontend\node_modules" (
    echo       [OK] node_modules already present.
) else (
    echo       [..] Running npm install in frontend...
    pushd "%SCRIPT_DIR%frontend"
    call npm install
    if !errorlevel! equ 0 (
        echo       [OK] Frontend packages installed.
    ) else (
        echo       [WARN] npm install failed. Check errors above.
        set "FAILED=1"
    )
    popd
)
echo.

:: ── SUMMARY ──────────────────────────────────────────────────────────────────
echo  ─────────────────────────────────────────────────────────────────────
if "!FAILED!"=="1" (
    echo.
    echo  [RESULT] Some requirements are MISSING. Fix the issues above,
    echo           then run INSTALL.bat again before running START.bat.
    echo.
) else if "!NEED_RESTART!"=="1" (
    echo.
    echo  [RESULT] All requirements installed.
    echo  [NOTE]   New software was installed. Please RESTART this terminal
    echo           or your PC so PATH changes take effect, then run START.bat.
    echo.
) else (
    echo.
    echo  [RESULT] All requirements satisfied.
    echo.
    echo  You can now double-click START.bat to launch the application.
    echo.
)

echo  ─────────────────────────────────────────────────────────────────────
echo.
pause
endlocal
