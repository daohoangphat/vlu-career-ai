@echo off
chcp 65001 >nul
setlocal
title VLU CareerAI - Service e5 (Cong 8090)

set "AI_DIR=%~dp0"
if "%AI_DIR:~-1%"=="\" set "AI_DIR=%AI_DIR:~0,-1%"

REM Uu tien dung venv cuc bo trong du an (ai_service\.venv);
REM neu chua cai thi thu dung venv co san D:\demo-e5\.venv (may phat trien).
set "VENV_PY="
if exist "%AI_DIR%\.venv\Scripts\python.exe" (
  set "VENV_PY=%AI_DIR%\.venv\Scripts\python.exe"
) else if exist "D:\demo-e5\.venv\Scripts\python.exe" (
  set "VENV_PY=D:\demo-e5\.venv\Scripts\python.exe"
)

if not defined VENV_PY (
  echo [CANH BAO] Chua tim thay moi truong Python cho service e5.
  echo   - De bat e5: chay 1 lan file ai_service\cai_dat_e5.bat
  echo   - Web van chay binh thuong voi BM25 khi service e5 tat.
  pause
  exit /b 1
)

REM HF_HOME lay tu bien moi truong neu may da dat; neu chua thi dung ai_service\hf_cache
if not defined HF_HOME (
  set "HF_HOME=%AI_DIR%\hf_cache"
)

echo ============================================================
echo   VLU CareerAI - Service Embedding e5 (Cong 8090)
echo   Python : %VENV_PY%
echo   HF_HOME: %HF_HOME%
echo   Nhan Ctrl+C de dung service e5.
echo ============================================================
"%VENV_PY%" "%AI_DIR%\e5_service.py"
if errorlevel 1 (
  echo.
  echo [LOI] Service e5 dung dot ngot. Kiem tra thong bao phia tren.
  pause
)
