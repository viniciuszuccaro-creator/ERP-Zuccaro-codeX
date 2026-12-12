# Windows PowerShell 5.1+. Execute somente a copia revisada no perfil do operador.
$ErrorActionPreference = 'Stop'
$nodePath = (Get-Command node.exe -CommandType Application | Select-Object -First 1).Source
$monitor = Join-Path $PSScriptRoot 'erp-601-hd.mjs'
$tests = Join-Path $PSScriptRoot 'erp-601-hd.test.mjs'
$startup = [Environment]::GetFolderPath('Startup')
if (-not $startup) { throw 'Pasta de inicializacao indisponivel.' }
$link = Join-Path $startup 'ERP-Zuccaro-601.lnk'
if (Test-Path -LiteralPath $link) { throw 'Atalho existente. Confira o monitor antes de repetir.' }
& $nodePath --test $tests
if ($LASTEXITCODE -ne 0) { throw 'Testes falharam ou monitor ja ativo.' }
& $nodePath $monitor --check
if ($LASTEXITCODE -ne 0) { throw 'Verifique gh e acesso a HML.' }
$shortcut = (New-Object -ComObject WScript.Shell).CreateShortcut($link)
$shortcut.TargetPath = $nodePath
$shortcut.Arguments = '"' + $monitor + '" --watch'
$shortcut.WorkingDirectory = $PSScriptRoot
$shortcut.Description = 'ERP Zuccaro 601 - consulta de saude HML'
$shortcut.WindowStyle = 7
$shortcut.Save()
$proc = Start-Process -FilePath $nodePath -ArgumentList $shortcut.Arguments -WorkingDirectory $PSScriptRoot -WindowStyle Minimized -PassThru
if ($proc.WaitForExit(3000)) { throw 'Monitor encerrou. Confira a trava antes de iniciar o atalho.' }
Write-Output "Processo iniciado, PID $($proc.Id). Confira o recibo na PR 601."
