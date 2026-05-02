@echo off
echo ==================================
echo Avatar Folder Creator
echo ==================================
set /p fname=Please enter folder name: 
if "%fname%"=="" exit
mkdir "%fname%"
copy rename_tool.ps1 "%fname%\rename_script.ps1"
echo @echo off > "%fname%\run_rename.bat"
echo powershell.exe -ExecutionPolicy Bypass -File rename_script.ps1 >> "%fname%\run_rename.bat"
echo.
echo Success! Folder "%fname%" created.
pause