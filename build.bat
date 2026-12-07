@echo off
chcp 65001 >nul
cd /d "%~dp0"
if not exist node_modules call install.bat
call npm run build
if errorlevel 1 (echo Build xatosi! & pause & exit /b 1)
echo Build tayyor: dist papkasi. Tekshirish manzili: http://localhost:4173
call npm run preview -- --open
pause
