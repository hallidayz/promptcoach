$here = Split-Path -Parent $MyInvocation.MyCommand.Path
Set-Location $here
if (-not (Test-Path ".env")) {
  Write-Host ""
  Write-Host "No .env in this folder. Copy env.example to .env and set BEDROCK_API_KEY (see README-TEAM.md)." -ForegroundColor Yellow
  exit 1
}
$env:NODE_ENV = "production"
if (-not $env:PORT) { $env:PORT = "3000" }
Write-Host "Starting Prompt Coach at http://localhost:$($env:PORT) ..."
node run.cjs
