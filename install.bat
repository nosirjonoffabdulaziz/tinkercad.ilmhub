@echo off
chcp 65001 >nul
cd /d "%~dp0"
echo === IlmHub Circuits: paketlarni o'rnatish ===
where node >nul 2>nul || (echo Node.js topilmadi. https://nodejs.org saytidan LTS versiyani o'rnating. & pause & exit /b 1)
if exist package-lock.json (
  call npm ci
) else (
  call npm install
)
if errorlevel 1 (echo Xatolik yuz berdi! & pause & exit /b 1)
echo Tayyor. Endi start.bat faylini ishga tushiring.
pause
