# Turns the daily 17:00 check OFF. Redeploys the stack with ScheduleState=DISABLED.
# Nothing is deleted. Your data stays. Run from the repo root.
Set-Location (Split-Path -Parent $PSScriptRoot)
Write-Host "Turning Paala OFF (daily check disabled) in ap-south-1..."
sam build
if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }
sam deploy --parameter-overrides "AllowedOrigin=*" "ScheduleState=DISABLED"
