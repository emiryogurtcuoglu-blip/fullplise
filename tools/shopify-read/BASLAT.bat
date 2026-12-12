@echo off
REM Fullplise Comfort Shopify baglantisi - tek tikla kurulum ve test.
REM Gizli bilgiler yalnizca Windows Credential Manager'a yazilir; dosyaya yazilmaz.
chcp 65001 >nul
set PYTHONUTF8=1
cd /d "%~dp0"

echo.
echo === 1/3 Python kontrol ediliyor...
where python >nul 2>nul
if errorlevel 1 (
  echo Python bulunamadi. https://www.python.org/downloads/ adresinden kurun
  echo ^(kurulumda "Add python.exe to PATH" kutusunu isaretleyin^) ve bu dosyayi tekrar calistirin.
  pause
  exit /b 1
)

echo.
echo === 2/3 Gerekli paket kuruluyor ^(keyring^)...
python -m pip install --quiet --upgrade keyring
if errorlevel 1 (
  echo Paket kurulumu basarisiz oldu. Internet baglantinizi kontrol edin.
  pause
  exit /b 1
)

echo.
echo === 3/3 Shopify baglantisi test ediliyor ^(yalnizca okuma^)...
python shopify_read.py test
if errorlevel 1 (
  echo.
  echo Kayitli kimlik bilgisi yok ya da baglanti basarisiz.
  echo Istemci kimligini ve gizli anahtari asagiya girin ^(gizli anahtar yazarken gorunmez^):
  echo.
  python shopify_read.py setup
  if errorlevel 1 (
    pause
    exit /b 1
  )
  echo.
  echo Tekrar test ediliyor...
  python shopify_read.py test
)

echo.
pause
