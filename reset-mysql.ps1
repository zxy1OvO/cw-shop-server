$ErrorActionPreference = 'Continue'
$log         = 'C:\mysql-reset-log.txt'
$mysqld      = 'C:\Program Files\MySQL\MySQL Server 8.0\bin\mysqld.exe'
$defaultsFile = 'C:\ProgramData\MySQL\MySQL Server 8.0\my.ini'
$initFile    = 'C:\mysql-init.txt'

function Log($m) { Add-Content -Path $log -Value $m -Encoding utf8 }

try {
  Log "START $(Get-Date)"

  # 1. 写入初始化 SQL 文件
  "ALTER USER 'root'@'localhost' IDENTIFIED BY '123456';" | Out-File -FilePath $initFile -Encoding ascii
  Log "init file written: $initFile"

  # 2. 停止 MySQL80 服务
  Stop-Service -Name MySQL80 -Force -ErrorAction Stop
  Log "service stopped"
  Start-Sleep -Seconds 2

  # 3. 以 --defaults-file + --init-file 启动 mysqld（后台）
  $p = Start-Process -FilePath $mysqld -ArgumentList @(
    "--defaults-file=`"$defaultsFile`"",
    "--init-file=$initFile",
    "--console"
  ) -PassThru -WindowStyle Hidden -RedirectStandardOutput 'C:\mysqld-out.log' -RedirectStandardError 'C:\mysqld-err.log'
  Log "mysqld started pid=$($p.Id)"

  # 4. 等待 mysqld 就绪并处理完 init 文件
  $ready = $false
  for ($i = 0; $i -lt 60; $i++) {
    Start-Sleep -Seconds 1
    if (Test-Path 'C:\mysqld-err.log') {
      $c = Get-Content 'C:\mysqld-err.log' -Raw -ErrorAction SilentlyContinue
      if ($c -match 'ready for connections') { $ready = $true; break }
    }
  }
  Log "ready=$ready"
  Start-Sleep -Seconds 2

  # 5. 停止手动启动的 mysqld
  Stop-Process -Id $p.Id -Force -ErrorAction SilentlyContinue
  Log "mysqld stopped"
  Start-Sleep -Seconds 2

  # 6. 重启 MySQL80 服务
  Start-Service -Name MySQL80 -ErrorAction Stop
  Log "service started"

  Log "COMPLETE $(Get-Date)"
}
catch {
  Log "ERROR: $($_.Exception.Message)"
}