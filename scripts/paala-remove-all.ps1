# WARNING: removes the whole Paala stack from AWS (ap-south-1).
# This deletes the tables (all fields and alerts), the voice-note bucket and every function.
# It cannot be undone. Run from the repo root.
Write-Host "WARNING: this DELETES the Paala stack and all its data in ap-south-1." -ForegroundColor Red
Write-Host "It cannot be undone. sam will ask you to confirm."
sam delete --stack-name paala --region ap-south-1
