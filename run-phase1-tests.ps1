# Phase 1 Test Runner
# Runs comprehensive validation tests for literal interpretation fix

Write-Host "`n🚀 Phase 1: Literal Interpretation Fix - Test Suite" -ForegroundColor Cyan
Write-Host "=" * 60 -ForegroundColor Cyan

Write-Host "`n📦 Step 1: Checking dependencies..." -ForegroundColor Yellow
if (-not (Test-Path "node_modules/@xenova/transformers")) {
    Write-Host "⚠️  Installing NLP dependencies..." -ForegroundColor Red
    npm install @xenova/transformers natural compromise compromise-sentences
}
Write-Host "✅ Dependencies OK" -ForegroundColor Green

Write-Host "`n🔨 Step 2: Compiling TypeScript..." -ForegroundColor Yellow
npx tsc
if ($LASTEXITCODE -ne 0) {
    Write-Host "❌ TypeScript compilation failed" -ForegroundColor Red
    exit 1
}
Write-Host "✅ Compilation OK" -ForegroundColor Green

Write-Host "`n🧪 Step 3: Running Phase 1 validation tests..." -ForegroundColor Yellow
Write-Host "   (This may take 1-2 minutes on first run due to model download)`n" -ForegroundColor Gray

node dist/test-phase1-nlp.js

if ($LASTEXITCODE -eq 0) {
    Write-Host "`n🎉 Phase 1 tests completed!" -ForegroundColor Green
    Write-Host "📄 Check test-results-phase1.json for detailed results`n" -ForegroundColor Cyan
} else {
    Write-Host "`n❌ Phase 1 tests failed" -ForegroundColor Red
    Write-Host "Review errors above and fix issues before proceeding to Phase 2`n" -ForegroundColor Yellow
    exit 1
}
