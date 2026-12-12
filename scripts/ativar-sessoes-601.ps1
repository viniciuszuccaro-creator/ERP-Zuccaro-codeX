# Windows PowerShell. Execute como usuario normal.
$ErrorActionPreference='Stop'
$dir=Join-Path $env:LOCALAPPDATA 'ERP601Sessoes'
$startup=[Environment]::GetFolderPath('Startup')
if(!$startup){throw 'Startup indisponivel'}
$link=Join-Path $startup 'ERP601Sessoes.lnk'
if(Test-Path $link){throw 'Atalho existente. Nao iniciar duas vezes.'}
$node=(Get-Command node.exe -CommandType Application | Select-Object -First 1).Source
$gh=(Get-Command gh.exe -CommandType Application | Select-Object -First 1).Source
$codex=(Get-Command codex.exe -CommandType Application -ErrorAction SilentlyContinue | Select-Object -First 1).Source
if(!$codex){
 $npmRoot=(& npm.cmd root -g)
 $codex=Get-ChildItem (Join-Path $npmRoot '@openai\codex') -Recurse -Filter codex.exe -File | Select-Object -First 1 -ExpandProperty FullName
}
if(!$codex){throw 'Instale Codex CLI para Windows'}
& $node --test (Join-Path $PSScriptRoot 'erp-601-sessoes.test.mjs')
if($LASTEXITCODE){throw 'Falha nos testes'}
$c=@{gh=$gh;codex=$codex;start=[DateTimeOffset]::UtcNow.ToUnixTimeMilliseconds()}
$homeCodex=if($env:CODEX_HOME){$env:CODEX_HOME}else{Join-Path $env:USERPROFILE '.codex'}
$localSessions=Join-Path $homeCodex 'sessions'
foreach($role in 'nuvem','hd'){
 $c[$role]=(Read-Host "UUID local do chat $role").Trim().ToLowerInvariant()
 if($c[$role] -notmatch '^[a-f0-9]{8}(-[a-f0-9]{4}){3}-[a-f0-9]{12}$'){throw 'UUID invalido'}
 $session=Get-ChildItem -LiteralPath $localSessions -Recurse -File -Filter ('rollout-*-'+$c[$role]+'.jsonl') | Select-Object -First 1
 if(!$session){throw 'Sessao local nao encontrada. Nao sera criada outra.'}
 $path=(Resolve-Path -LiteralPath (Read-Host "Pasta Git local do ERP para $role")).Path
 $origin=git -C $path remote get-url origin
 if($LASTEXITCODE -or $origin -notmatch '^(https://github\.com/|git@github\.com:)viniciuszuccaro-creator/ERP-Zuccaro-codeX(\.git)?$'){throw 'Repositorio incorreto'}
 $c[$role+'Dir']=$path
}
New-Item -ItemType Directory -Force -Path $dir | Out-Null
$script=Join-Path $dir 'erp-601-sessoes.mjs'
Copy-Item (Join-Path $PSScriptRoot 'erp-601-sessoes.mjs') $script
$config=Join-Path $dir 'config.json'
[IO.File]::WriteAllText($config,($c|ConvertTo-Json))
& $node $script $config --once
if($LASTEXITCODE){throw 'Sem confirmacao das duas sessoes. Atalho nao criado.'}
$shortcut=(New-Object -ComObject WScript.Shell).CreateShortcut($link)
$shortcut.TargetPath=$node
$shortcut.Arguments='"'+$script+'" "'+$config+'"'
$shortcut.WorkingDirectory=$dir
$shortcut.WindowStyle=7
$shortcut.Save()
Start-Process -FilePath $link
Write-Host "Confira $dir\estado.log"
