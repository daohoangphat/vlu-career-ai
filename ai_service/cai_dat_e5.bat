@echo off
chcp 65001 >nul
setlocal EnableDelayedExpansion
title Cai dat Service e5 - VLU CareerAI

set "AI_DIR=%~dp0"
if "%AI_DIR:~-1%"=="\" set "AI_DIR=%AI_DIR:~0,-1%"
set "VENV_DIR=%AI_DIR%\.venv"
set "VENV_PY=%VENV_DIR%\Scripts\python.exe"

echo ============================================================
echo   CAI DAT SERVICE E5 (CHAY 1 LAN TREN MOI MAY)
echo   Du an: VLU CareerAI - Dai hoc Van Lang
echo ============================================================
echo.

REM === BUOC 1: Tim Python (uu tien 3.14, 3.12, 3.11; tranh 3.13 neu bi loi) ===
set "PY_CMD="
py -3.14 -c "import sys" >nul 2>&1 && set "PY_CMD=py -3.14"
if not defined PY_CMD (
  py -3.12 -c "import sys" >nul 2>&1 && set "PY_CMD=py -3.12"
)
if not defined PY_CMD (
  py -3.11 -c "import sys" >nul 2>&1 && set "PY_CMD=py -3.11"
)
if not defined PY_CMD (
  python -c "import sys" >nul 2>&1 && set "PY_CMD=python"
)

if not defined PY_CMD (
  echo [LOI] Khong tim thay Python tren may!
  echo Hay cai Python 3.11, 3.12 hoac 3.14 tu https://www.python.org/downloads/
  echo (Nho tich "Add python.exe to PATH"), sau do chay lai file nay.
  echo.
  echo Luu y: Web van chay binh thuong khong can Python (tu dong dung BM25).
  pause
  exit /b 1
)

echo [1/4] Tim thay Python: %PY_CMD%
%PY_CMD% --version

REM === Tao moi truong ao ai_service\.venv ===
if not exist "%VENV_PY%" (
  echo [2/4] Dang tao moi truong ao tai "%VENV_DIR%" ...
  %PY_CMD% -m venv "%VENV_DIR%"
  if errorlevel 1 (
    echo [LOI] Khong tao duoc venv tai "%VENV_DIR%".
    pause
    exit /b 1
  )
) else (
  echo [2/4] Da co san moi truong ao tai "%VENV_DIR%".
)

REM === Cai thu vien (torch ban CPU + requirements.txt) ===
echo [3/4] Dang cai dat thu vien Python (torch CPU + FastAPI + sentence-transformers)...
"%VENV_PY%" -m pip install --upgrade pip
"%VENV_PY%" -m pip install torch --index-url https://download.pytorch.org/whl/cpu
if errorlevel 1 (
  echo [CANH BAO] Khong cai duoc torch tu wheel CPU, thu cai tu PyPI mac dinh...
  "%VENV_PY%" -m pip install torch
)
"%VENV_PY%" -m pip install -r "%AI_DIR%\requirements.txt"
if errorlevel 1 (
  echo [LOI] Cai dat requirements.txt that bai. Kiem tra ket noi mang hoac phien ban Python.
  pause
  exit /b 1
)

REM === BUOC 2: Tai truoc mo hinh e5 ve thu muc cache ===
if not defined HF_HOME (
  set "HF_HOME=%AI_DIR%\hf_cache"
)
echo.
echo [4/4] Dang tai truoc mo hinh e5 ve thu muc cache: %HF_HOME%
echo       (Chi tai lan dau, ~1.1 GB voi multilingual-e5-large-instruct)
"%VENV_PY%" -c "import json, os, torch; from sentence_transformers import SentenceTransformer; cfg=json.load(open(r'%AI_DIR%\config.json', encoding='utf-8')); m=cfg['model']; print('Mo hinh:', m); kw={} if torch.cuda.is_available() else {'model_kwargs': {'dtype': torch.float32}}; SentenceTransformer(m, **kw); print('Tai mo hinh thanh cong!')"
if errorlevel 1 (
  echo [LOI] Khong tai duoc mo hinh e5. Kiem tra ket noi mang va chay lai.
  pause
  exit /b 1
)

echo.
echo ============================================================
echo   CAI DAT HOAN TAT!
echo   Co the chay start.bat de mo ca Web va Service e5.
echo ============================================================
pause
