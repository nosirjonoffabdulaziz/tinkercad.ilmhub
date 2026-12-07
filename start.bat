@echo off
chcp 65001 >nul
cd /d "%~dp0"
if not exist node_modules call install.bat
echo === IlmHub Circuits: http://localhost:5173 ===
call npm run dev -- --open
pause
