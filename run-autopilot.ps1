param(
  [string]$Queue = "docs/AUTOPILOT2.md",
  [int]$MaxRuns = 60,
  [int]$WaitMinutes = 15,
  [string]$Model = "",
  [switch]$DryRun
)

$ErrorActionPreference = "Continue"
New-Item -ItemType Directory -Force ".autopilot" | Out-Null
$LogFile = ".autopilot/loop.log"

$resume = "Continue. Read $Queue and docs/AUTOPILOT_LOG.md, check git status, and resume at the first [ ] item. Do not redo [x] items. Do not end your turn until every item is [x] or [~] or you are cut off by a usage limit. Break items into sub-steps, keep each foreground command under 4 minutes, commit after every sub-step, and log to docs/AUTOPILOT_LOG.md. Do not ask me questions."

$CodexArgs = @("exec", "--sandbox", "workspace-write", "-c", "approval_policy=on-request")
if ($Model -ne "") { $CodexArgs += @("-m", $Model) }

$anyPattern  = '^\s*\\*###\s+\\*\['
$openPattern = '^\s*\\*###\s+\\*\[ \\*\]'

function Get-Fingerprint {
  $h = (git rev-parse HEAD)
  $s = (git status --porcelain | Out-String)
  $q = (Get-FileHash $Queue).Hash
  $l = ""
  if (Test-Path "docs/AUTOPILOT_LOG.md") {
    $l = (Get-FileHash "docs/AUTOPILOT_LOG.md").Hash
  }
  return "$h|$s|$q|$l"
}

$total = @(Select-String -Path $Queue -Pattern $anyPattern).Count
if ($total -eq 0) {
  Write-Host "ERROR: no task headings found in $Queue. Fix the file first."
  exit 2
}

$open = @(Select-String -Path $Queue -Pattern $openPattern).Count
Write-Host "Queue: $total items, $open open. Branch: $(git branch --show-current)"

if ($DryRun) {
  Write-Host "DryRun. Would run: codex $($CodexArgs -join ' ') <prompt>"
  exit 0
}

$stalls = 0
for ($i = 1; $i -le $MaxRuns; $i++) {
  $open = @(Select-String -Path $Queue -Pattern $openPattern).Count
  if ($open -eq 0) {
    Write-Host "All items are [x] or [~]. Done."
    break
  }

  $before = Get-Fingerprint
  Write-Host "Run $i - open items: $open"
  $sw = [Diagnostics.Stopwatch]::StartNew()

  & codex @CodexArgs $resume 2>&1 | Tee-Object -FilePath $LogFile -Append
  $code = $LASTEXITCODE

  if ($i -eq 1 -and $code -ne 0 -and $sw.Elapsed.TotalSeconds -lt 30) {
    Write-Host "Codex failed immediately (exit $code). Check flags and $LogFile."
    break
  }

  if ($code -ne 0) {
    Write-Host "Exit $code. Waiting $WaitMinutes minutes."
    Start-Sleep -Seconds ($WaitMinutes * 60)
  }

  $after = Get-Fingerprint
  if ($before -eq $after) { $stalls++ } else { $stalls = 0 }

  if ($stalls -ge 3) {
    Write-Host "No progress in 3 runs. Stopping."
    break
  }
}

Select-String -Path $Queue -Pattern $anyPattern | ForEach-Object { $_.Line }