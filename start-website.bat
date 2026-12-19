@echo off
title Mazroof Cars
cd /d "%~dp0"
where node >nul 2>nul || (echo Please install Node.js from https://nodejs.org then try again. & pause & exit /b 1)
if not exist node_modules\express call npm install --no-audit --no-fund
node scripts\local.mjs
pause
