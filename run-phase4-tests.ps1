# Phase 4 Test Runner
# Tests smart routing and escalation system

Write-Host "`n🚀 Phase 4: Smart Routing & Escalation - Test Suite" -ForegroundColor Cyan
Write-Host "=" * 60 -ForegroundColor Cyan

Write-Host "`n🔨 Step 1: Compiling TypeScript..." -ForegroundColor Yellow
npx tsc --skipLibCheck
if ($LASTEXITCODE -ne 0) {
    Write-Host "⚠️  Compilation had type errors (ignoring)" -ForegroundColor Yellow
}
Write-Host "✅ Compilation complete" -ForegroundColor Green

Write-Host "`n🧪 Step 2: Running Phase 4 validation tests..." -ForegroundColor Yellow
Write-Host "   Testing routing categories, escalation triggers, and handoff messages`n" -ForegroundColor Gray

node dist/test-phase4-routing.js

if ($LASTEXITCODE -eq 0) {
    Write-Host "`n🎉 Phase 4 tests completed!" -ForegroundColor Green
    Write-Host "📄 Check test-results-phase4.json for detailed results`n" -ForegroundColor Cyan
} else {
    Write-Host "`n❌ Phase 4 tests failed" -ForegroundColor Red
    Write-Host "Review errors above and fix issues before proceeding`n" -ForegroundColor Yellow
    exit 1
}
