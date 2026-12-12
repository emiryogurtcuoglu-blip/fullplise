@echo off
REM Fullplise Comfort - Pazar ve dil kurulum PLANI (yalnizca okur, hicbir sey degistirmez)
REM Urun basligi, aciklama, SEO, gorsel, urun durumu ve fiyatlara dokunmaz.
chcp 65001 >nul
set PYTHONUTF8=1
cd /d "%~dp0"
where python >nul 2>nul
if errorlevel 1 (
  echo Python bulunamadi. Once BASLAT.bat ile kurulumu tamamlayin.
  pause
  exit /b 1
)
python -m pip install --quiet --upgrade keyring
echo.
echo === Pazar ve dil kurulum PLANI (yalnizca okur, hicbir sey degistirmez)
echo.
python shopify_setup.py plan
echo.
pause
