@echo off
title VLU CareerAI - NangLuc Nghe (Dai hoc Van Lang)
echo Dang khoi dong he thong web NangLuc Nghe ...
powershell -NoProfile -ExecutionPolicy Bypass -File "%~dp0server.ps1" -Port 8080 -OpenBrowser
pause
