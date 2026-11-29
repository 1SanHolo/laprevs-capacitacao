@echo off
setlocal
cd /d "%~dp0\.."
python tools\gerar_precache.py
if errorlevel 1 (
  echo.
  echo Erro ao gerar o precache.json. Verifique se o Python 3 esta instalado.
  pause
  exit /b 1
)
echo.
echo Precache offline atualizado com sucesso!
pause
