@echo off
title CampusSaathi
cd /d "%~dp0"
where node >nul 2>nul || (echo Pehle Node.js install karein: https://nodejs.org & pause & exit /b 1)
node start.mjs
pause
