# Manual (zip) Amplify deploy of the frontend, region ap-south-1.
# Steps: read the API URL from the stack, build the site, create the app and branch if missing,
# upload the zip, start the deployment, print the app URL.
# Run from anywhere:  .\scripts\amplify-deploy.ps1
$ErrorActionPreference = "Stop"
$Region = "ap-south-1"
$AppName = "paala"
$Branch = "main"
$Stack = "paala"
$Root = Split-Path -Parent $PSScriptRoot

Write-Host "This script will:"
Write-Host "  1. aws cloudformation describe-stacks (read the ApiUrl output of stack '$Stack')"
Write-Host "  2. npm ci and npm run build in frontend/ with VITE_API_URL set to that URL"
Write-Host "  3. aws amplify list-apps; create-app '$AppName' if it is missing (creates a resource)"
Write-Host "  4. aws amplify get-branch; create-branch '$Branch' if it is missing (creates a resource)"
Write-Host "  5. zip frontend/dist, aws amplify create-deployment, upload the zip, aws amplify start-deployment"
Write-Host "  6. print the app URL"
$answer = Read-Host "Type yes to continue"
if ($answer -ne "yes") { Write-Host "Stopped. Nothing was run."; exit 1 }

$api = aws cloudformation describe-stacks --stack-name $Stack --region $Region `
  --query "Stacks[0].Outputs[?OutputKey=='ApiUrl'].OutputValue" --output text
if (-not $api -or $api -eq "None") { throw "Could not read ApiUrl from stack $Stack" }
Write-Host "API URL: $api"

Push-Location (Join-Path $Root "frontend")
try {
  $env:VITE_API_URL = $api
  Remove-Item Env:VITE_MOCK -ErrorAction SilentlyContinue
  npm ci
  if ($LASTEXITCODE -ne 0) { throw "npm ci failed" }
  npm run build
  if ($LASTEXITCODE -ne 0) { throw "npm run build failed" }
} finally { Pop-Location }

$appId = aws amplify list-apps --region $Region --query "apps[?name=='$AppName'].appId | [0]" --output text
if (-not $appId -or $appId -eq "None") {
  $appId = aws amplify create-app --name $AppName --region $Region --query "app.appId" --output text
  Write-Host "Created app $appId"
}
# A missing branch makes aws print an error. On Windows PowerShell 5.1 that would stop the script,
# so relax the error mode only around this one check.
$ErrorActionPreference = "Continue"
aws amplify get-branch --app-id $appId --branch-name $Branch --region $Region 2>$null | Out-Null
$branchExit = $LASTEXITCODE
$ErrorActionPreference = "Stop"
if ($branchExit -ne 0) {
  aws amplify create-branch --app-id $appId --branch-name $Branch --region $Region | Out-Null
  Write-Host "Created branch $Branch"
}

$zip = Join-Path $env:TEMP "paala-dist.zip"
if (Test-Path $zip) { Remove-Item $zip }
# Zip with Python so entry names use forward slashes and have no leading "./".
$zipScript = Join-Path $env:TEMP "paala-zip.py"
@'
import os, sys, zipfile
src, out = sys.argv[1], sys.argv[2]
with zipfile.ZipFile(out, "w", zipfile.ZIP_DEFLATED) as z:
    for folder, _, files in os.walk(src):
        for name in sorted(files):
            full = os.path.join(folder, name)
            z.write(full, os.path.relpath(full, src).replace(os.sep, "/"))
with zipfile.ZipFile(out) as z:
    for entry in z.namelist():
        print(entry)
'@ | Set-Content -Path $zipScript -Encoding ASCII
Write-Host "Files in the zip (check that assets/ files are inside):"
python $zipScript (Join-Path $Root "frontend\dist") $zip
if ($LASTEXITCODE -ne 0) { throw "zip step failed" }
Remove-Item $zipScript

$dep = aws amplify create-deployment --app-id $appId --branch-name $Branch --region $Region | ConvertFrom-Json
Invoke-RestMethod -Method Put -Uri $dep.zipUploadUrl -InFile $zip -ContentType "application/zip" | Out-Null
aws amplify start-deployment --app-id $appId --branch-name $Branch --job-id $dep.jobId --region $Region | Out-Null
Remove-Item $zip

$domain = aws amplify get-app --app-id $appId --region $Region --query "app.defaultDomain" --output text
Write-Host "Deployment started. App URL: https://$Branch.$domain"
Write-Host "Next: .\scripts\set-allowed-origin.ps1 -Url https://$Branch.$domain"
