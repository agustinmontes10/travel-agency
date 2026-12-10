@echo off
cd /d "%~dp0"
start "Grabando sesion OLA - no cerrar" /min node capture.mjs
