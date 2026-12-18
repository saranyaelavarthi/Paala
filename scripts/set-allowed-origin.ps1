# Redeploys the stack so the API only allows the given site (CORS), and turns the 17:00 schedule ON.
# Example:  .\scripts\set-allowed-origin.ps1 -Url https://main.d1234abcd.amplifyapp.com
param([Parameter(Mandatory = $true)][string]$Url)
$ErrorActionPreference = "Stop"
$Url = $Url.TrimEnd("/")
if ($Url -notmatch "^https://[^/\s]+$") { throw "Url must look like https://host (no path)." }
Set-Location (Split-Path -Parent $PSScriptRoot)

Write-Host "This script will:"
Write-Host "  1. sam build"
Write-Host "  2. sam deploy with AllowedOrigin=$Url and ScheduleState=ENABLED (region ap-south-1, stack paala);"
Write-Host "     it shows the changes and waits for you to type y"
Write-Host "  3. aws cloudformation describe-stack-resource and aws scheduler get-schedule (read only) to print the schedule State"
Write-Host "After this the daily 17:00 check runs for real."
$answer = Read-Host "Type yes to continue"
if ($answer -ne "yes") { Write-Host "Stopped. Nothing was run."; exit 1 }

sam build
if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }
sam deploy --confirm-changeset --parameter-overrides "AllowedOrigin=$Url" "ScheduleState=ENABLED"
if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }

# Read the daily schedule's state. This only reads; it never changes the schedule.
$Region = "ap-south-1"
$arn = aws cloudformation describe-stack-resource --stack-name paala --region $Region `
  --logical-resource-id FrostCheckFunctionDaily1700 `
  --query "StackResourceDetail.PhysicalResourceId" --output text
if ($LASTEXITCODE -ne 0 -or -not $arn -or $arn -eq "None") {
  Write-Host "Could not find the daily schedule. Check it in the EventBridge Scheduler console."
  exit 1
}
# The id is an ARN ending in schedule/<group>/<name>.
$parts = ($arn -split "schedule/")[-1] -split "/"
if ($parts.Count -eq 2) { $group = $parts[0]; $name = $parts[1] } else { $group = "default"; $name = $parts[0] }
$state = aws scheduler get-schedule --name $name --group-name $group --region $Region --query "State" --output text
if ($LASTEXITCODE -ne 0) {
  Write-Host "Could not read the schedule state. Check it in the EventBridge Scheduler console."
  exit 1
}
Write-Host "Schedule $name State: $state"
if ($state -eq "DISABLED") {
  Write-Host "The schedule is still DISABLED. Enable it in the EventBridge Scheduler console."
}
