@echo off
rem ============================================================
rem  Atualizar e abrir o app Estoque da Casa
rem  Dois cliques: baixa a versao nova, instala e abre o app.
rem  Seus itens ficam no navegador (localhost:4173) e nao sao apagados.
rem ============================================================
title Estoque da Casa - atualizar

rem O "git pull" pode trocar este proprio arquivo enquanto ele roda, o que
rem confunde o Windows. Por isso ele roda uma copia na pasta temporaria.
if /i not "%~1"=="--copia" (
  copy /y "%~f0" "%TEMP%\estoque-da-casa-atualizar.bat" >nul
  "%TEMP%\estoque-da-casa-atualizar.bat" --copia "%~dp0."
)
cd /d "%~2"

where git >nul 2>nul
if errorlevel 1 (
  echo.
  echo  [ERRO] O Git nao esta instalado.
  echo  Instale em https://git-scm.com/download/win e rode este arquivo de novo.
  echo  O passo a passo esta no README, na parte "Instale o Git".
  goto erro
)

where npm >nul 2>nul
if errorlevel 1 (
  echo.
  echo  [ERRO] O Node.js nao esta instalado.
  echo  Instale a versao LTS em https://nodejs.org e rode este arquivo de novo.
  goto erro
)

if not exist ".git" (
  echo.
  echo  [ERRO] Esta pasta nao foi baixada com o Git ^(provavelmente veio do ZIP^).
  echo  Siga a parte "Ja baixou pelo ZIP?" do README para trocar de pasta.
  echo  Seus itens nao sao perdidos.
  goto erro
)

echo.
echo  [1/3] Baixando a versao mais nova...
git pull --ff-only
if errorlevel 1 (
  echo.
  echo  [ERRO] Nao consegui baixar a versao nova.
  echo  Confira a internet e o login no GitHub e tente de novo.
  goto erro
)

for /f "delims=" %%v in ('node -p "require('./package.json').version"') do set VERSAO=%%v
echo.
echo  Versao do app: %VERSAO%
echo.
echo  [2/3] Instalando o que o app precisa ^(pode levar alguns minutos^)...
call npm ci --no-audit --no-fund
if errorlevel 1 (
  echo.
  echo  [ERRO] A instalacao falhou. Veja as mensagens acima.
  goto erro
)

echo.
echo  [3/3] Abrindo o app em http://localhost:4173 ...
echo  Deixe esta janela aberta enquanto usa o app pelo navegador.
echo  Se o app ja estiver instalado, pode fechar esta janela depois que ele abrir.
echo.
call npm start
if errorlevel 1 (
  echo.
  echo  [ERRO] O app nao abriu. Se a mensagem fala da porta 4173,
  echo  feche a outra janela preta que esta rodando o app e tente de novo.
  goto erro
)
exit /b 0

:erro
echo.
pause
exit /b 1
