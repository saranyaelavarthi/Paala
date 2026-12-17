# Turns the daily 17:00 check ON. Redeploys the stack with ScheduleState=ENABLED.
# Run from the repo root. If you use a real site URL for CORS, pass it: .\scripts\paala-on.ps1 -AllowedOrigin https://your-site
param([string]$AllowedOrigin = "*")
Set-Location (Split-Path -Parent $PSScriptRoot)
Write-Host "Turning Paala ON (daily check enabled) in ap-south-1..."
sam build
if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }
sam deploy --parameter-overrides "AllowedOrigin=$AllowedOrigin" "ScheduleState=ENABLED"
