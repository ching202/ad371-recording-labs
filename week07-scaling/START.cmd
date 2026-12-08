@echo off
cd /d "%~dp0"
docker compose up -d --build --scale app=2
start "" http://localhost:8070
pause
