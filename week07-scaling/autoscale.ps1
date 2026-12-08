param([int]$Seconds=240)
$ErrorActionPreference='Stop'
Set-Location $PSScriptRoot
$minimum=2; $maximum=4; $desired=2; $lastChange=Get-Date; $lowSince=$null; $end=(Get-Date).AddSeconds($Seconds)
docker compose up -d --scale app=$minimum
while((Get-Date) -lt $end){
  $ids=@(docker compose ps -q app)
  $rows=@(docker stats --no-stream --format '{{json .}}' @ids | ForEach-Object { $_ | ConvertFrom-Json })
  $cpu=($rows | ForEach-Object {[double]($_.CPUPerc.TrimEnd('%'))} | Measure-Object -Average).Average
  $now=Get-Date; $decision='hold'
  if($cpu -gt 20 -and $desired -lt $maximum -and ($now-$lastChange).TotalSeconds -ge 15){$desired++;$decision='scale-up';$lowSince=$null}
  elseif($cpu -lt 8){if($null -eq $lowSince){$lowSince=$now};if(($now-$lowSince).TotalSeconds -ge 30 -and $desired -gt $minimum){$desired--;$decision='scale-down';$lowSince=$now}}
  else{$lowSince=$null}
  if($decision -ne 'hold'){docker compose up -d --no-recreate --scale app=$desired app; $lastChange=$now}
  New-Item -ItemType Directory -Force -Path "$PSScriptRoot/evidence" | Out-Null
  @{time=$now.ToString('o');averageDockerCpuPercent=[math]::Round($cpu,1);replicas=$ids.Count;desired=$desired;decision=$decision}|ConvertTo-Json -Compress | Tee-Object -FilePath "$PSScriptRoot/evidence/scaling.jsonl" -Append
  Start-Sleep -Seconds 3
}
