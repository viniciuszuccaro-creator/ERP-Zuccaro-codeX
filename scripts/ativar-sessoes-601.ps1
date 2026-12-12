# Windows PowerShell 5.1 ou superior. Usuario normal, sem elevacao.
param([string]$NuvemId='', [string]$HdId='', [switch]$Diagnostico, [switch]$SomenteHD)
$ErrorActionPreference='Stop'
function Get-ERP601Executable([string]$Name) {
 $found=Get-Command $Name -CommandType Application -ErrorAction SilentlyContinue | Select-Object -First 1
 if(!$found){throw "Nao encontrei $Name no PATH."}
 return $found.Source
}
function Wait-ERP601Monitor($Monitor, $Log) {
 $limit=[DateTime]::UtcNow.AddSeconds(110)
 do {
  Start-Sleep -Milliseconds 500
  if($Monitor.HasExited){throw 'O monitor encerrou. Confira se outro ja esta ativo.'}
  if(Test-Path -LiteralPath $Log){
   $last=Get-Content -LiteralPath $Log -Tail 20
   if($last -match (" "+$Monitor.Id+" erro_consulta$")){throw 'Falha ao consultar o GitHub.'}
   if($last -match (" "+$Monitor.Id+" consulta_ok$")){return}
  }
 }while([DateTime]::UtcNow -lt $limit)
 throw 'O monitor nao confirmou a primeira consulta.'
}
$dir=Join-Path $env:LOCALAPPDATA 'ERP601Sessoes'
$startup=[Environment]::GetFolderPath('Startup')
if(!$startup){throw 'Startup indisponivel'}
$link=Join-Path $startup 'ERP601Sessoes.lnk'
if(Test-Path -LiteralPath $link){throw "Atalho existente. Verifique $dir\estado.log antes de reinstalar."}
$node=Get-ERP601Executable 'node.exe'
$gh=Get-ERP601Executable 'gh.exe'
$git=Get-ERP601Executable 'git.exe'
$codex=(Get-Command codex.exe -CommandType Application -ErrorAction SilentlyContinue | Select-Object -First 1).Source
if(!$codex -and (Get-Command npm.cmd -ErrorAction SilentlyContinue)){
 $npmRoot=(& npm.cmd root -g)
 if($npmRoot){
  $codex=Get-ChildItem -LiteralPath (Join-Path $npmRoot '@openai\codex') -Recurse -Filter codex.exe -File -ErrorAction SilentlyContinue |
   Where-Object { $_.FullName -match 'x86_64-pc-windows-msvc|aarch64-pc-windows-msvc' } |
   Select-Object -First 1 -ExpandProperty FullName
 }
}
if(!$codex){throw 'Instale Codex CLI para Windows e confira codex login status.'}
& $node --test (Join-Path $PSScriptRoot 'erp-601-sessoes.test.mjs')
if($LASTEXITCODE){throw 'Falha nos testes. Confira Node 22.13+ ou 24 LTS.'}
New-Item -ItemType Directory -Force -Path $dir | Out-Null
$guard=[IO.File]::Open((Join-Path $dir 'install.lock'),'OpenOrCreate','ReadWrite','None')
try {
 if(Test-Path -LiteralPath $link){throw 'Atalho ja criado por outra instalacao.'}
 $source=Join-Path $PSScriptRoot 'erp-601-sessoes.mjs'
 $script=Join-Path $dir 'erp-601-sessoes.mjs'
 $config=Join-Path $dir 'config.json'
 $temp=Join-Path $dir 'verificar.json'
 $log=Join-Path $dir 'estado.log'
 $c=@{onlyHd=[bool]$SomenteHD;gh=$gh;git=$git;codex=$codex;start=[DateTimeOffset]::UtcNow.ToUnixTimeMilliseconds();nuvem=$NuvemId.Trim().ToLowerInvariant();hd=$HdId.Trim().ToLowerInvariant()}
 [IO.File]::WriteAllText($temp,($c|ConvertTo-Json))
 & $node $source $temp --discover
 if($LASTEXITCODE){throw 'Nao foi possivel identificar as sessoes selecionadas.'}
 if($Diagnostico){Write-Host 'Diagnostico local concluido. Nenhum turno iniciado.';return}
 Write-Host 'Validando GitHub e iniciando um turno por sessao selecionada. Aguarde.'
 & $node $source $temp --once
 if($LASTEXITCODE){throw 'Validacao incompleta. Atalho nao criado.'}
 Copy-Item -LiteralPath $source -Destination $script
 Move-Item -LiteralPath $temp -Destination $config -Force
 $shortcut=(New-Object -ComObject WScript.Shell).CreateShortcut($link)
 $shortcut.TargetPath=$node
 $shortcut.Arguments='"'+$script+'" "'+$config+'"'
 $shortcut.WorkingDirectory=$dir
 $shortcut.WindowStyle=7
 if(Test-Path -LiteralPath $log){Move-Item -LiteralPath $log -Destination (Join-Path $dir ('validacao-'+[Guid]::NewGuid()+'.log'))}
 $monitor=Start-Process -FilePath $node -ArgumentList $shortcut.Arguments -WorkingDirectory $dir -PassThru -WindowStyle Minimized
 try {
  Wait-ERP601Monitor $monitor $log
  $shortcut.Save()
  if(!(Test-Path -LiteralPath $link)){throw 'Falha ao salvar atalho.'}
 } catch {
  if(!$monitor.HasExited){$monitor.Kill()}
  throw
 }
 Write-Host "Monitor iniciado. Primeira consulta confirmada. Confira $log apos novo logon."
} finally {
 if($temp -and (Test-Path -LiteralPath $temp)){Remove-Item -LiteralPath $temp}
 $guard.Dispose()
}
