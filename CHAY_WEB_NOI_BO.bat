@echo off
chcp 65001 >nul
cd /d "%~dp0"
title Cong Thong Tin Nghiep Vu Duoc - QLD19 (Web Noi Bo)

where py >nul 2>nul
if %errorlevel%==0 (
  py -3 "%~dp0scripts\local_server.py" %*
  goto :end
)

where python >nul 2>nul
if %errorlevel%==0 (
  python "%~dp0scripts\local_server.py" %*
  goto :end
)

echo.
echo [LOI] May tinh chua co Python 3 de mo may chu web noi bo.
echo Hay cai Python 3 tu Microsoft Store hoac python.org roi chay lai file nay.
echo.
pause
exit /b 1

:end
if not %errorlevel%==0 (
  echo.
  echo May chu dung voi ma loi %errorlevel%.
  pause
)
