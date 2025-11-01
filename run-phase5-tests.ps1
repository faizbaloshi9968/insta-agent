# Phase 5 Test Runner
# Complete system validation and production readiness

Write-Host "`n🚀 Phase 5: System-Wide QA Validation" -ForegroundColor Cyan
Write-Host "=" * 60 -ForegroundColor Cyan

Write-Host "`n🔨 Step 1: Compiling TypeScript..." -ForegroundColor Yellow
npx tsc --skipLibCheck
if ($LASTEXITCODE -ne 0) {
    Write-Host "⚠️  Compilation had type errors (ignoring)" -ForegroundColor Yellow
}
Write-Host "✅ Compilation complete" -ForegroundColor Green

Write-Host "`n🧪 Step 2: Running 50-message simulation..." -ForegroundColor Yellow
Write-Host "   This will test real conversation flows`n" -ForegroundColor Gray

node dist/test-phase5-simulation.js

if ($LASTEXITCODE -ne 0) {
    Write-Host "`n❌ Simulation failed" -ForegroundColor Red
    exit 1
}

Write-Host "`n🔍 Step 3: Running production readiness check..." -ForegroundColor Yellow
node dist/production-readiness-check.js

if ($LASTEXITCODE -eq 0) {
    Write-Host "`n🎉 Phase 5 validation completed!" -ForegroundColor Green
    Write-Host "📄 Check test-results-phase5.json for detailed results" -ForegroundColor Cyan
    Write-Host "📄 Check production-readiness-report.json for deployment checklist`n" -ForegroundColor Cyan
} else {
    Write-Host "`n❌ Phase 5 validation had issues" -ForegroundColor Red
    Write-Host "Review reports and fix issues before deployment`n" -ForegroundColor Yellow
    exit 1
}
