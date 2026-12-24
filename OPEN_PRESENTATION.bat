@echo off
cd /d "%~dp0"
where node >nul 2>nul
if %errorlevel%==0 (
  start "" /B node "%~dp0serve.js"
  timeout /t 1 /nobreak >nul
  start "" "http://localhost:8766/"
) else (
  start "" "%~dp0Guide_to_Humans_3D_Standalone.html"
)
