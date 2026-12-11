@echo off
cd /d "%~dp0"
start "" http://localhost:8099
node server.mjs
pause
