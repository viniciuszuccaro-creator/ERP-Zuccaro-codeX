@echo off
setlocal
echo ERP Zuccaro - monitor local da PR 601
echo A instalacao inicia um turno por chat escolhido e pode consumir sua cota.
echo Novos sinais validos iniciam revisoes locais enquanto voce estiver conectado.
echo 1 - Nuvem e HD com duas conversas locais
echo 2 - Somente HD local, mantendo a Nuvem no GitHub
echo 3 - Sair
choice /C 123 /N /M "Escolha 1, 2 ou 3 "
set "alvo="
if "%ERRORLEVEL%"=="2" (
 set "alvo=-SomenteHD"
) else (
 if not "%ERRORLEVEL%"=="1" exit /b 1
)
powershell.exe -NoProfile -File "%~dp0ativar-sessoes-601.ps1" %alvo%
if errorlevel 1 (
 echo Nao foi possivel concluir a ativacao. Confira a mensagem acima.
 pause
 exit /b 1
)
pause
