# Quick Start Script for Instagram Bot
# Run with: ./start-bot.ps1

Write-Host "`n🤖 MOBPC Intelligent Instagram Bot Starter" -ForegroundColor Cyan
Write-Host "=" * 60 -ForegroundColor Cyan

# Check if .env exists
if (-not (Test-Path ".env")) {
    Write-Host "`n❌ Error: .env file not found!" -ForegroundColor Red
    Write-Host "   Create .env file with your credentials" -ForegroundColor Yellow
    exit 1
}

Write-Host "`n✅ Environment file found" -ForegroundColor Green

# Check if node_modules exists
if (-not (Test-Path "node_modules")) {
    Write-Host "`n📦 Installing dependencies..." -ForegroundColor Yellow
    npm install
    if ($LASTEXITCODE -ne 0) {
        Write-Host "`n❌ Failed to install dependencies" -ForegroundColor Red
        exit 1
    }
    Write-Host "✅ Dependencies installed" -ForegroundColor Green
}

# Check if dist folder exists
if (-not (Test-Path "dist")) {
    Write-Host "`n🔨 Building TypeScript..." -ForegroundColor Yellow
    npx tsc --skipLibCheck
    if ($LASTEXITCODE -ne 0) {
        Write-Host "⚠️  TypeScript compilation had errors (ignoring)" -ForegroundColor Yellow
    }
    Write-Host "✅ TypeScript built" -ForegroundColor Green
} else {
    Write-Host "`n✅ TypeScript already built (dist/ exists)" -ForegroundColor Green
}

# Read credentials from .env
Write-Host "`n🔐 Loading credentials from .env..." -ForegroundColor Yellow
$envContent = Get-Content .env
$username = ($envContent | Select-String "IG_USERNAME=").ToString().Split('=')[1]

if ($username) {
    Write-Host "   Instagram Username: $username" -ForegroundColor Gray
    Write-Host "✅ Credentials loaded" -ForegroundColor Green
} else {
    Write-Host "⚠️  Could not read IG_USERNAME from .env" -ForegroundColor Yellow
}

# Start the bot
Write-Host "`n🚀 Starting Instagram Bot..." -ForegroundColor Cyan
Write-Host "   Powered by Phases 1-5 Intelligence System" -ForegroundColor Gray
Write-Host "   Press Ctrl+C to stop`n" -ForegroundColor Yellow

node start-instagram-bot.js
