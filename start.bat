@echo off
title VLU CareerAI - Nang Luc Nghe (Dai hoc Van Lang)
echo Dang khoi dong he thong web Nang Luc Nghe ...

REM Khoi dong Service e5 (Python, cong 8090) o cua so rieng neu may co Python hoac venv e5.
REM Neu khong co Python, chi in canh bao va van chay web binh thuong (tu quay ve BM25).
set "HAS_PY=0"
if exist "%~dp0ai_service\.venv\Scripts\python.exe" set "HAS_PY=1"
if "%HAS_PY%"=="0" (
  where py >nul 2>&1 && set "HAS_PY=1"
)
if "%HAS_PY%"=="0" (
  where python >nul 2>&1 && set "HAS_PY=1"
)

if "%HAS_PY%"=="1" (
  if exist "%~dp0ai_service\chay_e5.bat" (
    echo Dang mo cua so Service e5 - cong 8090...
    start "" "%~dp0ai_service\chay_e5.bat"
  )
) else (
  echo [Canh bao] Khong tim thay Python tren may. Web van chay binh thuong o che do BM25.
)

REM Tu dong dung server.ps1 cu (neu dang chiem cong 8080) de luon chay ban moi nhat tren cong 8080
powershell -NoProfile -Command "Get-CimInstance Win32_Process -Filter \"Name like 'powershell%'\" -ErrorAction SilentlyContinue | Where-Object { $_.CommandLine -match 'server\.ps1' } | ForEach-Object { Write-Host ('[Thong bao] Dang dong Web Server cu (PID ' + $_.ProcessId + ') de khoi dong ban moi...') -ForegroundColor Yellow; Stop-Process -Id $_.ProcessId -Force -ErrorAction SilentlyContinue }"
timeout /t 1 /nobreak >nul

powershell -NoProfile -ExecutionPolicy Bypass -File "%~dp0server.ps1" -Port 8080 -OpenBrowser
pause
