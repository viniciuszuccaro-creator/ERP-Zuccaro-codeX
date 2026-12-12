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
# Somente a primeira execucao recebe o desafio. O atalho usa --watch simples.
$nonce = [Guid]::NewGuid().ToString('N')
$tempDir = & $nodePath -p "require('node:os').tmpdir()"
if ($LASTEXITCODE -ne 0 -or !$tempDir) { throw 'Temporario indisponivel.' }
$ready = Join-Path $tempDir ("erp-601-" + $nonce + ".ready")
$proc = Start-Process -FilePath $nodePath -ArgumentList ($shortcut.Arguments + ' ' + $nonce) -WorkingDirectory $PSScriptRoot -WindowStyle Minimized -PassThru
try {
    $deadline = [DateTime]::UtcNow.AddSeconds(120)
    while ([DateTime]::UtcNow -lt $deadline) {
        if ($proc.WaitForExit(250)) { throw 'Monitor encerrou antes da primeira consulta.' }
        if (!(Test-Path -LiteralPath $ready)) { continue }
        if ((Get-Content -LiteralPath $ready -Raw) -ne [string]$proc.Id) { continue }
        if ($proc.HasExited -or (Test-Path -LiteralPath $link)) { throw 'Confira a instancia e o atalho existente.' }
        $shortcut.Save()
        Write-Output "Primeira consulta concluida, PID $($proc.Id). Confira o recibo na PR 601."
        return
    }
    throw 'Sem prova de vida. Atalho nao gravado.'
} catch {
    if (!$proc.HasExited) { $proc.Kill(); $proc.WaitForExit() }
    throw
} finally {
    Remove-Item -LiteralPath $ready -Force -ErrorAction SilentlyContinue
}
