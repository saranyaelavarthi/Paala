# Redeploys the stack so the API only allows the given site (CORS), and turns the 17:00 schedule ON.
# Example:  .\scripts\set-allowed-origin.ps1 -Url https://main.d1234abcd.amplifyapp.com
param([Parameter(Mandatory = $true)][string]$Url)
$ErrorActionPreference = "Stop"
$Url = $Url.TrimEnd("/")
if ($Url -notmatch "^https://[^/\s]+$") { throw "Url must look like https://host (no path)." }
Set-Location (Split-Path -Parent $PSScriptRoot)

Write-Host "This script will:"
Write-Host "  1. sam build"
Write-Host "  2. sam deploy with AllowedOrigin=$Url and ScheduleState=ENABLED (region ap-south-1, stack paala)"
Write-Host "After this the daily 17:00 check runs for real."
$answer = Read-Host "Type yes to continue"
if ($answer -ne "yes") { Write-Host "Stopped. Nothing was run."; exit 1 }

sam build
if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }
sam deploy --parameter-overrides "AllowedOrigin=$Url" "ScheduleState=ENABLED"
