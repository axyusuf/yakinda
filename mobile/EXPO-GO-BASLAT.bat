@echo off
rem Yakinda mobil - Expo Go ile telefonda test (cloudflared tuneli: ayni Wi-Fi gerekmez)
rem Not: telefonda uygulama API'ye ulasabilmeli. Giris ekranindaki "Sunucu adresi"ne yayindaki web adresini yazin.
cd /d "%~dp0"
powershell -NoProfile -ExecutionPolicy Bypass -File ".\scripts\expo-go.ps1"
pause
